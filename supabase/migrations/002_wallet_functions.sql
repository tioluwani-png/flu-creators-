-- Function to lock funds when a video is submitted
CREATE OR REPLACE FUNCTION lock_campaign_funds(
  p_campaign_id UUID,
  p_submission_id UUID,
  p_amount DECIMAL(10, 2)
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_remaining_pool DECIMAL(10, 2);
BEGIN
  -- Start transaction (implicit in function)

  -- Get current remaining pool with row lock
  SELECT remaining_pool INTO v_remaining_pool
  FROM campaigns
  WHERE id = p_campaign_id
  FOR UPDATE;

  -- Check if campaign has sufficient funds
  IF v_remaining_pool IS NULL THEN
    RAISE EXCEPTION 'Campaign not found';
  END IF;

  IF v_remaining_pool < p_amount THEN
    RAISE EXCEPTION 'Insufficient funds in campaign pool';
  END IF;

  -- Deduct from campaign pool
  UPDATE campaigns
  SET remaining_pool = remaining_pool - p_amount
  WHERE id = p_campaign_id;

  -- Lock funds in submission
  UPDATE submissions
  SET locked_funds = p_amount
  WHERE id = p_submission_id;

  RETURN TRUE;

EXCEPTION
  WHEN OTHERS THEN
    RAISE EXCEPTION 'Failed to lock funds: %', SQLERRM;
    RETURN FALSE;
END;
$$;

-- Function to release funds to creator as views are verified
CREATE OR REPLACE FUNCTION release_funds_to_creator(
  p_submission_id UUID,
  p_views_added BIGINT
)
RETURNS TABLE(success BOOLEAN, amount_released DECIMAL(10, 2))
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_creator_id UUID;
  v_campaign_id UUID;
  v_cpm_rate DECIMAL(10, 4);
  v_locked_funds DECIMAL(10, 2);
  v_current_earned DECIMAL(10, 2);
  v_amount_to_release DECIMAL(10, 2);
  v_new_total_earned DECIMAL(10, 2);
BEGIN
  -- Get submission details with row lock
  SELECT creator_id, campaign_id, locked_funds, total_earned
  INTO v_creator_id, v_campaign_id, v_locked_funds, v_current_earned
  FROM submissions
  WHERE id = p_submission_id
  FOR UPDATE;

  IF v_creator_id IS NULL THEN
    RAISE EXCEPTION 'Submission not found';
  END IF;

  -- Get campaign CPM rate
  SELECT cpm_rate INTO v_cpm_rate
  FROM campaigns
  WHERE id = v_campaign_id;

  -- Calculate amount to release (CPM = cost per 1000 views)
  v_amount_to_release := (p_views_added::DECIMAL / 1000.0) * v_cpm_rate;

  -- Ensure we don't release more than locked funds
  IF v_amount_to_release > v_locked_funds THEN
    v_amount_to_release := v_locked_funds;
  END IF;

  v_new_total_earned := v_current_earned + v_amount_to_release;

  -- Update submission
  UPDATE submissions
  SET
    views_count = views_count + p_views_added,
    total_earned = v_new_total_earned,
    locked_funds = locked_funds - v_amount_to_release
  WHERE id = p_submission_id;

  -- Transfer to creator wallet
  UPDATE profiles
  SET
    wallet_balance = wallet_balance + v_amount_to_release,
    total_views_generated = total_views_generated + p_views_added
  WHERE id = v_creator_id;

  -- Return success and amount
  RETURN QUERY SELECT TRUE, v_amount_to_release;

EXCEPTION
  WHEN OTHERS THEN
    RAISE EXCEPTION 'Failed to release funds: %', SQLERRM;
    RETURN QUERY SELECT FALSE, 0.00::DECIMAL(10, 2);
END;
$$;

-- Function to calculate potential earnings for a submission
CREATE OR REPLACE FUNCTION calculate_potential_earnings(
  p_campaign_id UUID,
  p_estimated_views BIGINT
)
RETURNS DECIMAL(10, 2)
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  v_cpm_rate DECIMAL(10, 4);
  v_potential_earnings DECIMAL(10, 2);
BEGIN
  SELECT cpm_rate INTO v_cpm_rate
  FROM campaigns
  WHERE id = p_campaign_id;

  IF v_cpm_rate IS NULL THEN
    RETURN 0.00;
  END IF;

  v_potential_earnings := (p_estimated_views::DECIMAL / 1000.0) * v_cpm_rate;

  RETURN v_potential_earnings;
END;
$$;

-- Function to safely withdraw funds from wallet
CREATE OR REPLACE FUNCTION withdraw_from_wallet(
  p_user_id UUID,
  p_amount DECIMAL(10, 2)
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_current_balance DECIMAL(10, 2);
BEGIN
  -- Validate amount
  IF p_amount <= 0 THEN
    RAISE EXCEPTION 'Withdrawal amount must be positive';
  END IF;

  -- Get current balance with row lock
  SELECT wallet_balance INTO v_current_balance
  FROM profiles
  WHERE id = p_user_id
  FOR UPDATE;

  IF v_current_balance IS NULL THEN
    RAISE EXCEPTION 'User profile not found';
  END IF;

  IF v_current_balance < p_amount THEN
    RAISE EXCEPTION 'Insufficient wallet balance';
  END IF;

  -- Deduct from wallet
  UPDATE profiles
  SET wallet_balance = wallet_balance - p_amount
  WHERE id = p_user_id;

  RETURN TRUE;

EXCEPTION
  WHEN OTHERS THEN
    RAISE EXCEPTION 'Withdrawal failed: %', SQLERRM;
    RETURN FALSE;
END;
$$;

-- Function to update tier level based on total views
CREATE OR REPLACE FUNCTION update_creator_tier()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_new_tier TEXT;
BEGIN
  -- Determine tier based on total views
  IF NEW.total_views_generated >= 10000000 THEN
    v_new_tier := 'diamond';
  ELSIF NEW.total_views_generated >= 5000000 THEN
    v_new_tier := 'platinum';
  ELSIF NEW.total_views_generated >= 1000000 THEN
    v_new_tier := 'gold';
  ELSIF NEW.total_views_generated >= 100000 THEN
    v_new_tier := 'silver';
  ELSE
    v_new_tier := 'bronze';
  END IF;

  -- Update tier if changed
  IF NEW.tier_level != v_new_tier THEN
    NEW.tier_level := v_new_tier;
  END IF;

  RETURN NEW;
END;
$$;

-- Create trigger to auto-update tier
CREATE TRIGGER update_creator_tier_trigger
  BEFORE UPDATE OF total_views_generated ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_creator_tier();

-- Grant execute permissions on functions
GRANT EXECUTE ON FUNCTION lock_campaign_funds TO authenticated;
GRANT EXECUTE ON FUNCTION release_funds_to_creator TO authenticated;
GRANT EXECUTE ON FUNCTION calculate_potential_earnings TO authenticated;
GRANT EXECUTE ON FUNCTION withdraw_from_wallet TO authenticated;
