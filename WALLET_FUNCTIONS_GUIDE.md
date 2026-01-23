# Wallet Functions Guide

Complete reference for the secure wallet system in Flu Creators.

## Overview

The wallet system manages fund flow from brand campaigns to creator wallets through a secure locking and releasing mechanism.

## Fund Flow Diagram

```
Campaign Pool (total_pool)
      ↓
Campaign Remaining (remaining_pool)
      ↓
Locked Funds (submissions.locked_funds)
      ↓
Released to Wallet (profiles.wallet_balance)
      ↓
Withdrawal (to bank account)
```

## Core Functions

### 1. lock_campaign_funds()

Locks estimated earnings from campaign pool when a video is submitted.

**Signature:**
```sql
lock_campaign_funds(
  p_campaign_id UUID,
  p_submission_id UUID,
  p_amount DECIMAL(10, 2)
) RETURNS BOOLEAN
```

**Parameters:**
- `p_campaign_id`: ID of the campaign
- `p_submission_id`: ID of the submission
- `p_amount`: Amount to lock (calculated as: estimated_views / 1000 * cpm_rate)

**Returns:** `TRUE` on success, raises exception on failure

**Example Usage:**
```sql
-- Lock funds for 5000 estimated views at ₦15 CPM
-- Amount = (5000 / 1000) * 15 = ₦75
SELECT lock_campaign_funds(
  'campaign-uuid-here',
  'submission-uuid-here',
  75.00
);
```

**What It Does:**
1. Locks the row for the campaign (prevents race conditions)
2. Checks if campaign has sufficient funds
3. Deducts amount from `campaigns.remaining_pool`
4. Sets `submissions.locked_funds` to the amount
5. Commits atomically or rolls back on error

**Error Cases:**
- Campaign not found
- Insufficient funds in campaign pool
- Database constraint violations

**From Application Code:**
```typescript
const { error } = await supabase.rpc('lock_campaign_funds', {
  p_campaign_id: campaignId,
  p_submission_id: submissionId,
  p_amount: potentialEarnings
})
```

---

### 2. release_funds_to_creator()

Releases locked funds to creator's wallet as views are verified.

**Signature:**
```sql
release_funds_to_creator(
  p_submission_id UUID,
  p_views_added BIGINT
) RETURNS TABLE(
  success BOOLEAN,
  amount_released DECIMAL(10, 2)
)
```

**Parameters:**
- `p_submission_id`: ID of the submission
- `p_views_added`: Number of new verified views

**Returns:** Table with success status and amount released

**Example Usage:**
```sql
-- Release funds for 1000 new verified views
SELECT * FROM release_funds_to_creator(
  'submission-uuid-here',
  1000
);

-- Result:
-- success | amount_released
-- true    | 15.50
```

**What It Does:**
1. Locks submission row
2. Gets campaign CPM rate
3. Calculates earnings: `(views_added / 1000) * cpm_rate`
4. Ensures amount doesn't exceed locked funds
5. Updates submission:
   - Increments `views_count`
   - Increments `total_earned`
   - Decrements `locked_funds`
6. Updates creator profile:
   - Increments `wallet_balance`
   - Increments `total_views_generated`
7. Returns amount released

**Calculation Example:**
```
CPM Rate: ₦15.50
Views Added: 2500
Locked Funds: ₦100.00

Earnings = (2500 / 1000) * 15.50 = ₦38.75

If ₦38.75 <= ₦100.00:
  Release ₦38.75
Else:
  Release ₦100.00 (max available)
```

**Error Cases:**
- Submission not found
- Campaign not found
- Database errors

**From Application Code:**
```typescript
const { data, error } = await supabase.rpc('release_funds_to_creator', {
  p_submission_id: submissionId,
  p_views_added: newViews
})

if (data && data[0]) {
  console.log(`Released ₦${data[0].amount_released}`)
}
```

---

### 3. calculate_potential_earnings()

Calculates potential earnings for a submission based on estimated views.

**Signature:**
```sql
calculate_potential_earnings(
  p_campaign_id UUID,
  p_estimated_views BIGINT
) RETURNS DECIMAL(10, 2)
```

**Parameters:**
- `p_campaign_id`: ID of the campaign
- `p_estimated_views`: Estimated number of views

**Returns:** Calculated earnings amount

**Example Usage:**
```sql
-- Calculate earnings for 10,000 views
SELECT calculate_potential_earnings(
  'campaign-uuid-here',
  10000
);

-- Result: 155.00 (if CPM is ₦15.50)
```

**Formula:**
```
earnings = (estimated_views / 1000.0) * cpm_rate
```

**Use Cases:**
- Show earnings estimate on submission form
- Validate before locking funds
- Display potential earnings to creators

**From Application Code:**
```typescript
const { data } = await supabase.rpc('calculate_potential_earnings', {
  p_campaign_id: campaignId,
  p_estimated_views: 5000
})

console.log(`Potential earnings: ₦${data}`)
```

---

### 4. withdraw_from_wallet()

Processes withdrawal from creator's wallet to bank account.

**Signature:**
```sql
withdraw_from_wallet(
  p_user_id UUID,
  p_amount DECIMAL(10, 2)
) RETURNS BOOLEAN
```

**Parameters:**
- `p_user_id`: Creator's user ID
- `p_amount`: Amount to withdraw

**Returns:** `TRUE` on success, raises exception on failure

**Example Usage:**
```sql
-- Withdraw ₦500 from wallet
SELECT withdraw_from_wallet(
  'user-uuid-here',
  500.00
);
```

**What It Does:**
1. Validates amount is positive
2. Locks user profile row
3. Checks sufficient balance
4. Deducts amount from `wallet_balance`
5. Returns success

**Note:** This function only handles the wallet deduction. You need to implement the actual bank transfer via payment gateway (Flutterwave/Paystack).

**Integration Example:**
```typescript
// 1. Deduct from wallet
const { error: walletError } = await supabase.rpc('withdraw_from_wallet', {
  p_user_id: userId,
  p_amount: withdrawAmount
})

if (walletError) {
  return { error: 'Insufficient balance' }
}

// 2. Process bank transfer
const transferResult = await flutterwave.transfer({
  account_bank: userBankCode,
  account_number: userAccountNumber,
  amount: withdrawAmount,
  currency: 'NGN',
  reference: `WD_${Date.now()}`
})

// 3. If transfer fails, refund to wallet
if (!transferResult.success) {
  await supabase.rpc('credit_wallet', {
    p_user_id: userId,
    p_amount: withdrawAmount
  })
}
```

---

## Automatic Triggers

### update_creator_tier()

Automatically updates creator tier based on total views.

**Trigger:** Fires on UPDATE of `total_views_generated` in profiles table

**Tier Thresholds:**
```sql
views >= 10,000,000  → Diamond
views >= 5,000,000   → Platinum
views >= 1,000,000   → Gold
views >= 100,000     → Silver
views < 100,000      → Bronze
```

**Example:**
```sql
-- When release_funds_to_creator() updates total_views_generated,
-- the tier is automatically recalculated

-- Before: total_views = 90,000, tier = bronze
-- After adding 15,000 views:
-- New: total_views = 105,000, tier = silver (auto-updated!)
```

---

## Complete Workflow Example

### Scenario: Creator submits video and earns money

```sql
-- 1. Creator submits video
INSERT INTO submissions (creator_id, campaign_id, video_url, status)
VALUES ('creator-id', 'campaign-id', 'https://youtube.com/...', 'pending')
RETURNING id;

-- 2. Lock estimated funds (5000 views at ₦15 CPM = ₦75)
SELECT lock_campaign_funds(
  'campaign-id',
  'submission-id',
  75.00
);

-- Check campaign pool
SELECT remaining_pool FROM campaigns WHERE id = 'campaign-id';
-- Before: ₦1000, After: ₦925 (₦75 locked)

-- 3. Brand approves submission
UPDATE submissions
SET status = 'active'
WHERE id = 'submission-id';

-- 4. After 24 hours, video gets 1500 actual views
-- Cron job runs or manual verification:
SELECT * FROM release_funds_to_creator(
  'submission-id',
  1500  -- actual views
);

-- Earnings: (1500 / 1000) * 15 = ₦22.50

-- 5. Check results
SELECT
  views_count,        -- 1500
  total_earned,       -- 22.50
  locked_funds        -- 52.50 (75 - 22.50)
FROM submissions
WHERE id = 'submission-id';

SELECT
  wallet_balance,     -- increased by 22.50
  total_views_generated  -- increased by 1500
FROM profiles
WHERE id = 'creator-id';

-- 6. Video continues to get views over time
-- After another 24 hours, 2000 more views:
SELECT * FROM release_funds_to_creator(
  'submission-id',
  2000
);

-- Additional earnings: (2000 / 1000) * 15 = ₦30.00

-- 7. Final state
SELECT
  views_count,        -- 3500 total
  total_earned,       -- 52.50 total
  locked_funds        -- 22.50 remaining
FROM submissions
WHERE id = 'submission-id';

-- 8. Creator withdraws earnings
SELECT withdraw_from_wallet(
  'creator-id',
  50.00
);

-- New wallet balance: previous + 52.50 - 50.00
```

---

## Safety Features

### 1. Row Locking
Prevents concurrent modifications:
```sql
FOR UPDATE  -- Locks the row during transaction
```

### 2. Constraint Checks
```sql
CHECK (wallet_balance >= 0)
CHECK (remaining_pool >= 0)
CHECK (locked_funds >= 0)
```

### 3. Transaction Atomicity
All operations are atomic - either all succeed or all rollback.

### 4. Exception Handling
```sql
EXCEPTION
  WHEN OTHERS THEN
    RAISE EXCEPTION 'Failed: %', SQLERRM;
    RETURN FALSE;
```

---

## Testing Functions

### Test Fund Locking
```sql
-- Get campaign state
SELECT id, remaining_pool FROM campaigns WHERE status = 'active' LIMIT 1;

-- Lock funds
SELECT lock_campaign_funds('campaign-id', 'submission-id', 100.00);

-- Verify deduction
SELECT remaining_pool FROM campaigns WHERE id = 'campaign-id';
SELECT locked_funds FROM submissions WHERE id = 'submission-id';
```

### Test Fund Release
```sql
-- Release for 1000 views
SELECT * FROM release_funds_to_creator('submission-id', 1000);

-- Check creator wallet
SELECT wallet_balance, total_views_generated
FROM profiles
WHERE id = 'creator-id';

-- Check submission state
SELECT views_count, total_earned, locked_funds
FROM submissions
WHERE id = 'submission-id';
```

### Test Withdrawal
```sql
-- Get current balance
SELECT wallet_balance FROM profiles WHERE id = 'user-id';

-- Withdraw
SELECT withdraw_from_wallet('user-id', 50.00);

-- Check new balance
SELECT wallet_balance FROM profiles WHERE id = 'user-id';
```

---

## Common Patterns

### Check Available Balance
```sql
SELECT wallet_balance
FROM profiles
WHERE id = auth.uid();
```

### Get Submission Earnings
```sql
SELECT
  s.video_url,
  s.views_count,
  s.total_earned,
  s.locked_funds,
  c.brand_name,
  c.cpm_rate
FROM submissions s
JOIN campaigns c ON s.campaign_id = c.id
WHERE s.creator_id = auth.uid()
ORDER BY s.created_at DESC;
```

### Calculate Total Locked Funds
```sql
SELECT SUM(locked_funds) as total_locked
FROM submissions
WHERE creator_id = auth.uid()
AND status = 'active';
```

### Get Earnings Potential
```sql
SELECT
  c.brand_name,
  c.cpm_rate,
  c.remaining_pool,
  calculate_potential_earnings(c.id, 10000) as potential_10k_views
FROM campaigns c
WHERE c.status = 'active'
ORDER BY potential_10k_views DESC;
```

---

## Performance Tips

1. **Indexes**: Already created on frequently queried columns
2. **Batch Operations**: Process multiple view updates together
3. **Caching**: Cache campaign CPM rates
4. **Connection Pooling**: Use Supabase's built-in pooling

---

## Security Considerations

1. **Service Role Key**: Use only in server-side code
2. **RLS Policies**: Enforce data access control
3. **Input Validation**: Always validate amounts and IDs
4. **Rate Limiting**: Implement for withdrawal endpoints
5. **Audit Logging**: Consider adding transaction logs

---

## Troubleshooting

### "Insufficient funds in campaign pool"
- Campaign doesn't have enough remaining funds
- Check `campaigns.remaining_pool`
- Create new campaign or increase pool

### "Insufficient wallet balance"
- User trying to withdraw more than available
- Check `profiles.wallet_balance`
- Ensure all earnings are released

### "Submission not found"
- Invalid submission ID
- Check submission exists and belongs to user

### Locked Funds Not Releasing
- Verify cron job is running
- Check view tracking API is working
- Manually call release function for testing

---

**Remember**: All monetary values are stored as DECIMAL(10, 2) representing Nigerian Naira (₦).
