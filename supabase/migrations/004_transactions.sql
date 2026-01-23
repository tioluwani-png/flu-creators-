-- Create transactions table for withdrawal history
CREATE TABLE IF NOT EXISTS transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('withdrawal', 'earning', 'refund', 'adjustment')),
  amount DECIMAL(10, 2) NOT NULL CHECK (amount > 0),
  fee DECIMAL(10, 2) DEFAULT 0.00 NOT NULL,
  net_amount DECIMAL(10, 2) NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'processing', 'success', 'failed', 'reversed')),

  -- Withdrawal specific fields
  bank_name TEXT,
  account_number TEXT,
  account_name TEXT,
  bank_code TEXT,

  -- Paystack fields
  paystack_recipient_code TEXT,
  paystack_transfer_code TEXT,
  paystack_reference TEXT,
  paystack_response JSONB,

  -- Metadata
  description TEXT,
  metadata JSONB DEFAULT '{}',
  failure_reason TEXT,

  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  completed_at TIMESTAMPTZ
);

-- Create indexes
CREATE INDEX idx_transactions_user_id ON transactions(user_id, created_at DESC);
CREATE INDEX idx_transactions_status ON transactions(status, created_at DESC);
CREATE INDEX idx_transactions_type ON transactions(type, created_at DESC);
CREATE INDEX idx_transactions_paystack_ref ON transactions(paystack_reference) WHERE paystack_reference IS NOT NULL;

-- Enable RLS
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view own transactions"
  ON transactions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "System can insert transactions"
  ON transactions FOR INSERT
  WITH CHECK (true);

CREATE POLICY "System can update transactions"
  ON transactions FOR UPDATE
  USING (true);

-- Create trigger for updated_at
CREATE TRIGGER update_transactions_updated_at
  BEFORE UPDATE ON transactions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Function to calculate withdrawal fee
CREATE OR REPLACE FUNCTION calculate_withdrawal_fee(
  p_amount DECIMAL(10, 2)
)
RETURNS DECIMAL(10, 2)
LANGUAGE plpgsql
IMMUTABLE
AS $$
BEGIN
  -- Fee structure:
  -- ₦0 - ₦5,000: ₦25
  -- ₦5,001 - ₦50,000: ₦50
  -- ₦50,001+: ₦100

  IF p_amount <= 5000 THEN
    RETURN 25.00;
  ELSIF p_amount <= 50000 THEN
    RETURN 50.00;
  ELSE
    RETURN 100.00;
  END IF;
END;
$$;

-- Function to process withdrawal
CREATE OR REPLACE FUNCTION process_withdrawal(
  p_user_id UUID,
  p_amount DECIMAL(10, 2),
  p_bank_name TEXT,
  p_account_number TEXT,
  p_account_name TEXT,
  p_bank_code TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_transaction_id UUID;
  v_fee DECIMAL(10, 2);
  v_net_amount DECIMAL(10, 2);
  v_wallet_balance DECIMAL(10, 2);
  v_is_flagged BOOLEAN;
BEGIN
  -- Check if user is flagged for fraud
  SELECT
    COALESCE(
      (SELECT is_flagged FROM submissions WHERE creator_id = p_user_id AND is_flagged = TRUE LIMIT 1),
      FALSE
    )
  INTO v_is_flagged;

  IF v_is_flagged THEN
    RAISE EXCEPTION 'Withdrawal blocked: Account flagged for review';
  END IF;

  -- Get wallet balance
  SELECT wallet_balance INTO v_wallet_balance
  FROM profiles
  WHERE id = p_user_id
  FOR UPDATE;

  IF v_wallet_balance IS NULL THEN
    RAISE EXCEPTION 'User profile not found';
  END IF;

  -- Calculate fee
  v_fee := calculate_withdrawal_fee(p_amount);
  v_net_amount := p_amount - v_fee;

  -- Check sufficient balance
  IF v_wallet_balance < p_amount THEN
    RAISE EXCEPTION 'Insufficient balance. Available: ₦%, Requested: ₦%', v_wallet_balance, p_amount;
  END IF;

  -- Minimum withdrawal validation
  IF v_net_amount < 100 THEN
    RAISE EXCEPTION 'Minimum withdrawal amount is ₦100 (after fees)';
  END IF;

  -- Create transaction record
  INSERT INTO transactions (
    user_id,
    type,
    amount,
    fee,
    net_amount,
    status,
    bank_name,
    account_number,
    account_name,
    bank_code,
    description
  )
  VALUES (
    p_user_id,
    'withdrawal',
    p_amount,
    v_fee,
    v_net_amount,
    'pending',
    p_bank_name,
    p_account_number,
    p_account_name,
    p_bank_code,
    'Bank withdrawal to ' || p_bank_name
  )
  RETURNING id INTO v_transaction_id;

  -- Deduct from wallet (optimistic deduction)
  UPDATE profiles
  SET wallet_balance = wallet_balance - p_amount
  WHERE id = p_user_id;

  RETURN v_transaction_id;

EXCEPTION
  WHEN OTHERS THEN
    RAISE EXCEPTION 'Withdrawal processing failed: %', SQLERRM;
END;
$$;

-- Function to update transaction status
CREATE OR REPLACE FUNCTION update_transaction_status(
  p_transaction_id UUID,
  p_status TEXT,
  p_paystack_transfer_code TEXT DEFAULT NULL,
  p_paystack_reference TEXT DEFAULT NULL,
  p_paystack_response JSONB DEFAULT NULL,
  p_failure_reason TEXT DEFAULT NULL
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_amount DECIMAL(10, 2);
  v_old_status TEXT;
BEGIN
  -- Get transaction details
  SELECT user_id, amount, status
  INTO v_user_id, v_amount, v_old_status
  FROM transactions
  WHERE id = p_transaction_id;

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Transaction not found';
  END IF;

  -- Update transaction
  UPDATE transactions
  SET
    status = p_status,
    paystack_transfer_code = COALESCE(p_paystack_transfer_code, paystack_transfer_code),
    paystack_reference = COALESCE(p_paystack_reference, paystack_reference),
    paystack_response = COALESCE(p_paystack_response, paystack_response),
    failure_reason = p_failure_reason,
    completed_at = CASE WHEN p_status IN ('success', 'failed') THEN NOW() ELSE completed_at END,
    updated_at = NOW()
  WHERE id = p_transaction_id;

  -- If withdrawal failed, refund to wallet
  IF p_status = 'failed' AND v_old_status != 'failed' THEN
    UPDATE profiles
    SET wallet_balance = wallet_balance + v_amount
    WHERE id = v_user_id;

    -- Create refund transaction record
    INSERT INTO transactions (
      user_id,
      type,
      amount,
      fee,
      net_amount,
      status,
      description,
      metadata
    )
    VALUES (
      v_user_id,
      'refund',
      v_amount,
      0,
      v_amount,
      'success',
      'Refund for failed withdrawal',
      jsonb_build_object('original_transaction_id', p_transaction_id)
    );
  END IF;

  RETURN TRUE;

EXCEPTION
  WHEN OTHERS THEN
    RAISE EXCEPTION 'Status update failed: %', SQLERRM;
    RETURN FALSE;
END;
$$;

-- Function to get user transaction history
CREATE OR REPLACE FUNCTION get_user_transactions(
  p_user_id UUID,
  p_limit INTEGER DEFAULT 50,
  p_offset INTEGER DEFAULT 0
)
RETURNS TABLE(
  id UUID,
  type TEXT,
  amount DECIMAL(10, 2),
  fee DECIMAL(10, 2),
  net_amount DECIMAL(10, 2),
  status TEXT,
  bank_name TEXT,
  account_number TEXT,
  description TEXT,
  created_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
AS $$
BEGIN
  RETURN QUERY
  SELECT
    t.id,
    t.type,
    t.amount,
    t.fee,
    t.net_amount,
    t.status,
    t.bank_name,
    t.account_number,
    t.description,
    t.created_at,
    t.completed_at
  FROM transactions t
  WHERE t.user_id = p_user_id
  ORDER BY t.created_at DESC
  LIMIT p_limit
  OFFSET p_offset;
END;
$$;

-- Grant permissions
GRANT EXECUTE ON FUNCTION calculate_withdrawal_fee TO authenticated;
GRANT EXECUTE ON FUNCTION process_withdrawal TO authenticated;
GRANT EXECUTE ON FUNCTION update_transaction_status TO authenticated;
GRANT EXECUTE ON FUNCTION get_user_transactions TO authenticated;

-- Add comments
COMMENT ON TABLE transactions IS 'Transaction history for all financial operations';
COMMENT ON COLUMN transactions.type IS 'Type of transaction: withdrawal, earning, refund, adjustment';
COMMENT ON COLUMN transactions.status IS 'Transaction status: pending, processing, success, failed, reversed';
COMMENT ON COLUMN transactions.paystack_recipient_code IS 'Paystack recipient code for transfers';
COMMENT ON COLUMN transactions.paystack_transfer_code IS 'Paystack transfer code for tracking';
COMMENT ON FUNCTION process_withdrawal IS 'Process withdrawal request with fraud checks and fee calculation';
COMMENT ON FUNCTION update_transaction_status IS 'Update transaction status and handle refunds if failed';
