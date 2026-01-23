# Senior Software Engineer - Comprehensive Architectural Review
## Flu Creators Platform

**Review Date:** 2026-01-09
**Reviewer:** Senior Software Engineer (Claude)
**Scope:** Complete codebase analysis - Database, API, Frontend, Security, Performance
**Production Readiness:** ⚠️ **NOT READY** - Critical issues must be fixed first

---

## EXECUTIVE SUMMARY

The Flu Creators platform demonstrates **solid architectural foundations** with well-designed database schemas, comprehensive fraud detection, and good separation of concerns. However, the codebase contains **5 CRITICAL security vulnerabilities** and **5 HIGH-PRIORITY data integrity issues** that must be resolved before production deployment.

### Key Findings:
- ✅ **Strong Database Design** - Proper foreign keys, indexes, RLS policies
- ✅ **Good Business Logic** - Fraud detection, tiered creators, CPM-based earnings
- ❌ **Missing Admin Authorization** - Any user can access admin endpoints
- ❌ **Dual Earning Tracking** - Risk of wallet/ledger desync
- ❌ **No Withdrawal Lockdown** - Users can withdraw during fraud investigation
- ❌ **Performance Issues** - N+1 queries, missing pagination
- ⚠️ **Hardcoded Business Logic** - Fees, tiers not configurable

**Estimated Fix Time:** 2-3 weeks
**Severity:** 5 Critical, 5 High, 15+ Medium

---

## 1. DATABASE ARCHITECTURE ✅ (EXCELLENT)

### Complete Schema Overview

Your database architecture is **well-designed** with proper normalization, foreign key constraints, and cascade delete behaviors. All tables have appropriate indexes for query optimization.

```
profiles (11 columns, 2 indexes)
├─ Primary auth entity
├─ FK: auth.users (id) ON DELETE CASCADE
└─ Tracks: wallet, earnings, tier, role

campaigns (9 columns, 2 indexes)
├─ Brand campaigns with budget pool
├─ FK: profiles (brand_id) ON DELETE CASCADE
└─ Tracks: remaining funds, CPM rate, status

submissions (13 columns, 4 indexes)
├─ Creator video submissions
├─ FK: profiles (creator_id), campaigns (campaign_id)
└─ Tracks: views, earnings, fraud score, locked funds

fraud_alerts (11 columns, 3 indexes)
├─ Fraud detection alerts
├─ FK: submissions, campaigns, auth.users
└─ Tracks: severity, resolution, metadata

transactions (14 columns, 3 indexes)
├─ Financial ledger
├─ FK: profiles (user_id)
└─ Tracks: Paystack integration, fees, status

view_history (7 columns, 1 composite index)
├─ Historical view tracking
├─ FK: submissions
└─ Tracks: views, likes, comments, shares over time

view_tracking_history (5 columns, 2 indexes)
├─ Earnings calculation history
├─ FK: submissions
└─ Tracks: view deltas and earnings

platform_wallet (5 columns)
├─ Singleton table for platform revenue
└─ Tracks: total fees, payouts, balance
```

### Foreign Key Integrity: ✅ ALL CORRECT

Every relationship has proper ON DELETE CASCADE or appropriate handling:
- submissions → profiles (creator_id) ✓
- submissions → campaigns (campaign_id) ✓
- campaigns → profiles (brand_id) ✓
- transactions → profiles (user_id) ✓
- fraud_alerts → submissions, campaigns ✓

### Index Coverage: ✅ EXCELLENT

All critical query paths have indexes:
- Profile lookups: username, role
- Campaign queries: status, brand_id
- Submission queries: creator_id, campaign_id, is_flagged, fraud_score
- Transaction queries: user_id, status, paystack_reference
- Fraud alerts: is_resolved, severity

### Materialized Views: ✅ GOOD DESIGN

Two performance-optimized views created:
- `creator_live_stats` - Real-time creator metrics
- `brand_analytics` - Aggregated brand performance

**⚠️ Issue:** Views are never refreshed (see Performance section)

---

## 2. CRITICAL SECURITY VULNERABILITIES 🔴

### **CRITICAL #1: Missing Admin Role Verification**

**Severity:** 🔴 CRITICAL
**Files Affected:**
- `app/api/admin/fraud-alerts/route.ts` (lines 12-18)
- `app/api/admin/flagged-submissions/route.ts` (lines 12-18)

**Issue:**
```typescript
// Current code only checks authentication:
if (authError || !user) {
  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
}
// NO CHECK FOR ADMIN ROLE!
```

**Impact:**
- Any authenticated user can access admin endpoints
- Can resolve fraud alerts without authority
- Can unflag fraudulent submissions
- Can manipulate enforcement decisions

**Fix Required:**
```typescript
// Add after authentication check:
const { data: profile } = await supabase
  .from('profiles')
  .select('role')
  .eq('id', user.id)
  .single()

if (profile?.role !== 'admin') {
  return NextResponse.json(
    { error: 'Forbidden - Admin access required' },
    { status: 403 }
  )
}
```

**Also Fix RLS Policies:**
```sql
-- Current RLS allows all users (WRONG):
CREATE POLICY "Admins can view all alerts"
  ON fraud_alerts FOR SELECT
  USING (true); -- ❌ NO ADMIN CHECK

-- Fix to:
CREATE POLICY "Admins can view all alerts"
  ON fraud_alerts FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );
```

**Files to Update:**
1. `app/api/admin/fraud-alerts/route.ts`
2. `app/api/admin/flagged-submissions/route.ts`
3. `app/api/admin/resolve-alert/route.ts`
4. `supabase/migrations/003_fraud_detection.sql` (RLS policies)

---

### **CRITICAL #2: No Withdrawal Lockdown During Investigation**

**Severity:** 🔴 CRITICAL
**File:** `app/api/withdraw/route.ts` (lines 61-76)

**Issue:**
```typescript
// Only checks if submissions are flagged:
const { data: flaggedSubmissions } = await adminClient
  .from('submissions')
  .select('id')
  .eq('creator_id', user.id)
  .eq('is_flagged', true)
  .limit(1)

if (flaggedSubmissions && flaggedSubmissions.length > 0) {
  return NextResponse.json(
    { error: 'Withdrawal blocked due to flagged submissions' },
    { status: 403 }
  )
}

// PROBLEM: User can still withdraw if alert exists but submission not flagged yet
```

**Impact:**
- Users can withdraw funds while under fraud investigation
- Fraud proceeds leave platform before resolution
- No way to lock withdrawals pending manual review

**Fix Required:**
```sql
-- Add column to profiles:
ALTER TABLE profiles
ADD COLUMN is_withdrawal_blocked BOOLEAN DEFAULT FALSE;

-- Add to withdraw logic:
CREATE OR REPLACE FUNCTION process_withdrawal(...)
RETURNS ... AS $$
DECLARE
  v_blocked BOOLEAN;
BEGIN
  -- Check if withdrawals are blocked
  SELECT is_withdrawal_blocked INTO v_blocked
  FROM profiles
  WHERE id = p_user_id;

  IF v_blocked THEN
    RAISE EXCEPTION 'Withdrawals temporarily blocked pending review';
  END IF;

  -- Rest of withdrawal logic...
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

**Admin Tool to Block/Unblock:**
```typescript
// POST /api/admin/block-withdrawal
await supabase
  .from('profiles')
  .update({ is_withdrawal_blocked: true })
  .eq('id', userId)
```

---

### **CRITICAL #3: Verification Worker Default Secret**

**Severity:** 🔴 CRITICAL
**File:** `app/api/verification/run/route.ts` (line 12)

**Issue:**
```typescript
const workerSecret = process.env.VERIFICATION_WORKER_SECRET || 'dev-secret'

if (request.headers.get('authorization') !== `Bearer ${workerSecret}`) {
  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
}
```

**Impact:**
- Defaults to 'dev-secret' if environment variable not set
- Can be exploited in production if env var forgotten
- Attacker can run verification worker at will

**Fix Required:**
```typescript
// Add startup validation (in app startup or middleware):
if (!process.env.VERIFICATION_WORKER_SECRET) {
  throw new Error('CRITICAL: VERIFICATION_WORKER_SECRET must be set in environment variables')
}

// Remove default fallback:
const workerSecret = process.env.VERIFICATION_WORKER_SECRET

if (!workerSecret || request.headers.get('authorization') !== `Bearer ${workerSecret}`) {
  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
}
```

---

### **CRITICAL #4: Dual Earning Tracking (Data Integrity)**

**Severity:** 🔴 CRITICAL
**Files:**
- `supabase/migrations/001_create_tables.sql` - `submissions.total_earned`
- `supabase/migrations/006_add_submission_tracking.sql` - `profiles.total_earned`
- `lib/services/view-tracker.ts` - Updates both

**Issue:**
```sql
-- Two sources of truth for earnings:
submissions.total_earned  -- Per-submission earnings
profiles.total_earned     -- Total creator earnings

-- Update function tries to sync both:
UPDATE submissions SET total_earned = ... WHERE id = p_submission_id;
UPDATE profiles SET total_earned = total_earned + ... WHERE id = v_creator_id;

-- RISK: If one fails, data becomes inconsistent
```

**Impact:**
- Wallet balance may not reflect actual earnings
- Ledger reconciliation becomes impossible
- Legal/financial audit failures

**Fix Option 1: Remove Duplicate (RECOMMENDED)**
```sql
-- Remove profiles.total_earned entirely:
ALTER TABLE profiles DROP COLUMN total_earned;

-- Calculate on-demand from submissions:
SELECT SUM(total_earned) as total_earned
FROM submissions
WHERE creator_id = p_creator_id;

-- Or use materialized view (already exists):
SELECT total_earnings FROM creator_live_stats
WHERE creator_id = p_creator_id;
```

**Fix Option 2: Sync with Trigger**
```sql
-- Create trigger to auto-sync:
CREATE TRIGGER sync_creator_total_earned
AFTER UPDATE ON submissions
FOR EACH ROW
WHEN (NEW.total_earned <> OLD.total_earned)
EXECUTE FUNCTION recalculate_creator_earnings();

CREATE FUNCTION recalculate_creator_earnings()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE profiles
  SET total_earned = (
    SELECT COALESCE(SUM(total_earned), 0)
    FROM submissions
    WHERE creator_id = NEW.creator_id
  )
  WHERE id = NEW.creator_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
```

---

### **CRITICAL #5: No Automatic Locked Funds Enforcement**

**Severity:** 🔴 CRITICAL
**File:** `supabase/migrations/001_create_tables.sql` (line 40)

**Issue:**
```sql
-- Schema allows 0 locked funds:
CREATE TABLE submissions (
  ...
  locked_funds DECIMAL(10, 2) DEFAULT 0.00,
  ...
);

-- No trigger to automatically lock funds when submission created
-- No validation that campaign has enough remaining_pool
```

**Impact:**
- Campaign pool can be depleted without creator commitment
- Submissions accepted even if campaign has insufficient funds
- Budget visibility inaccurate

**Fix Required:**
```sql
-- Add trigger to auto-lock funds:
CREATE TRIGGER auto_lock_funds_on_submission
AFTER INSERT ON submissions
FOR EACH ROW
EXECUTE FUNCTION lock_submission_funds();

CREATE OR REPLACE FUNCTION lock_submission_funds()
RETURNS TRIGGER AS $$
DECLARE
  v_campaign_cpm DECIMAL;
  v_estimated_views BIGINT := 10000; -- Default estimate
  v_locked_amount DECIMAL;
  v_remaining_pool DECIMAL;
BEGIN
  -- Get campaign CPM and remaining pool
  SELECT cpm_rate, remaining_pool
  INTO v_campaign_cpm, v_remaining_pool
  FROM campaigns
  WHERE id = NEW.campaign_id;

  -- Calculate locked funds
  v_locked_amount := (v_estimated_views::DECIMAL / 1000.0) * v_campaign_cpm;

  -- Check if campaign has enough funds
  IF v_remaining_pool < v_locked_amount THEN
    RAISE EXCEPTION 'Campaign has insufficient funds (₦% available, ₦% required)',
      v_remaining_pool, v_locked_amount;
  END IF;

  -- Update submission with locked funds
  UPDATE submissions
  SET locked_funds = v_locked_amount
  WHERE id = NEW.id;

  -- Decrement campaign pool
  UPDATE campaigns
  SET remaining_pool = remaining_pool - v_locked_amount
  WHERE id = NEW.campaign_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

---

## 3. HIGH PRIORITY ISSUES 🟠

### **HIGH #1: Hardcoded Withdrawal Fee Tiers**

**Severity:** 🟠 HIGH
**File:** `lib/services/paystack.ts` (lines 304-308)

**Issue:**
```typescript
export function calculateWithdrawalFee(amount: number): number {
  if (amount <= 5000) return 25
  if (amount <= 50000) return 50
  return 100
}
```

**Impact:**
- Fee structure cannot be changed without code deployment
- No A/B testing of fee models
- No regional fee customization

**Fix:**
```sql
-- Create fee tiers table:
CREATE TABLE withdrawal_fee_tiers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  min_amount DECIMAL(12, 2) NOT NULL,
  max_amount DECIMAL(12, 2),
  fee_amount DECIMAL(12, 2) NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO withdrawal_fee_tiers (min_amount, max_amount, fee_amount) VALUES
  (0, 5000, 25),
  (5001, 50000, 50),
  (50001, NULL, 100);

-- Update function:
export async function calculateWithdrawalFee(amount: number): Promise<number> {
  const { data: tier } = await supabase
    .from('withdrawal_fee_tiers')
    .select('fee_amount')
    .lte('min_amount', amount)
    .or(`max_amount.gte.${amount},max_amount.is.null`)
    .eq('is_active', true)
    .single()

  return tier?.fee_amount || 100 // Fallback to highest tier
}
```

---

### **HIGH #2: No Campaign Auto-Completion**

**Severity:** 🟠 HIGH
**Impact:** Campaigns stay "active" even when fully depleted

**Fix:**
```sql
-- Add trigger to auto-complete campaigns:
CREATE TRIGGER auto_complete_campaign
AFTER UPDATE ON campaigns
FOR EACH ROW
WHEN (NEW.remaining_pool <= 0 AND OLD.status = 'active')
EXECUTE FUNCTION mark_campaign_complete();

CREATE OR REPLACE FUNCTION mark_campaign_complete()
RETURNS TRIGGER AS $$
BEGIN
  NEW.status := 'completed';
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
```

---

### **HIGH #3: N+1 Query Problems**

**Severity:** 🟠 HIGH
**Files:**
- `app/api/admin/fraud-alerts/route.ts` (lines 71-85) - 3 COUNT queries
- `app/api/admin/flagged-submissions/route.ts` (lines 52-61) - 2 COUNT queries
- `app/dashboard/page.tsx` (line 76) - Nested joins

**Issue:**
```typescript
// Current: 3 separate queries
const { count: totalUnresolved } = await supabase
  .from('fraud_alerts')
  .select('*', { count: 'exact', head: true })
  .eq('is_resolved', false)

const { count: criticalCount } = await supabase
  .from('fraud_alerts')
  .select('*', { count: 'exact', head: true })
  .eq('is_resolved', false)
  .eq('severity', 'critical')

const { count: highCount } = await supabase
  .from('fraud_alerts')
  .select('*', { count: 'exact', head: true })
  .eq('is_resolved', false)
  .eq('severity', 'high')
```

**Impact:**
- 3 full table scans instead of 1
- Admin dashboard will timeout at scale (10k+ alerts)

**Fix:**
```sql
-- Create database function:
CREATE OR REPLACE FUNCTION get_fraud_alert_summary()
RETURNS TABLE(
  total_unresolved BIGINT,
  critical_count BIGINT,
  high_count BIGINT,
  medium_count BIGINT,
  low_count BIGINT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    COUNT(*)::BIGINT as total_unresolved,
    COUNT(*) FILTER (WHERE severity = 'critical')::BIGINT as critical_count,
    COUNT(*) FILTER (WHERE severity = 'high')::BIGINT as high_count,
    COUNT(*) FILTER (WHERE severity = 'medium')::BIGINT as medium_count,
    COUNT(*) FILTER (WHERE severity = 'low')::BIGINT as low_count
  FROM fraud_alerts
  WHERE is_resolved = false;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Use in code:
const { data: summary } = await supabase.rpc('get_fraud_alert_summary')
// Returns all counts in one query
```

---

### **HIGH #4: Materialized Views Never Refreshed**

**Severity:** 🟠 HIGH
**Files:**
- `supabase/migrations/005_add_user_roles.sql` - `brand_analytics`
- `supabase/migrations/006_add_submission_tracking.sql` - `creator_live_stats`

**Issue:**
```sql
-- Views created but never refreshed:
CREATE MATERIALIZED VIEW creator_live_stats AS ...
CREATE MATERIALIZED VIEW brand_analytics AS ...

-- Refresh functions exist but are never called:
CREATE FUNCTION refresh_creator_stats() ...
CREATE FUNCTION refresh_brand_analytics() ...
```

**Impact:**
- Live stats become increasingly stale over time
- Brand dashboard shows outdated metrics
- Creator earnings display incorrectly

**Fix:**
```typescript
// Option 1: Create refresh cron job
// POST /api/cron/refresh-materialized-views
export async function POST(request: Request) {
  const authHeader = request.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = createServerClient()

  await supabase.rpc('refresh_creator_stats')
  await supabase.rpc('refresh_brand_analytics')

  return NextResponse.json({ success: true })
}

// Schedule: Every 5 minutes via Vercel Cron or external scheduler
```

```typescript
// Option 2: Refresh on-demand when querying
const { data: stats } = await supabase
  .from('creator_live_stats')
  .select('*')
  .eq('creator_id', creatorId)
  .single()

if (!stats || isStale(stats.last_sync)) {
  await supabase.rpc('refresh_creator_stats')
  // Re-query after refresh
}
```

---

### **HIGH #5: Missing Pagination on Admin Endpoints**

**Severity:** 🟠 HIGH
**Files:**
- `app/api/admin/fraud-alerts/route.ts`
- `app/api/admin/flagged-submissions/route.ts`

**Issue:**
```typescript
// Current: Loads ALL records with hard limit
.limit(parseInt(searchParams.get('limit') || '100'))

// No offset support, no cursor-based pagination
```

**Impact:**
- Endpoint crashes with millions of records
- No way to navigate through pages
- Memory exhaustion on large datasets

**Fix:**
```typescript
// Add offset parameter:
const limit = parseInt(searchParams.get('limit') || '50')
const offset = parseInt(searchParams.get('offset') || '0')

const query = supabase
  .from('fraud_alerts')
  .select('*', { count: 'exact' })
  .eq('is_resolved', false)
  .order('created_at', { ascending: false })
  .range(offset, offset + limit - 1)

const { data, count } = await query

return NextResponse.json({
  data,
  pagination: {
    total: count,
    limit,
    offset,
    hasMore: offset + limit < count,
    nextOffset: offset + limit
  }
})
```

---

## 4. MEDIUM PRIORITY ISSUES 🟡

### **MEDIUM #1: Tier Progression Targets Mismatch**

**Severity:** 🟡 MEDIUM
**Files:**
- `app/dashboard/page.tsx` (lines 220-224) - Shows one set of thresholds
- `supabase/migrations/002_wallet_functions.sql` (lines 70-75) - Different thresholds in database

**Issue:**
```typescript
// Dashboard shows:
bronze: 0, silver: 50k, gold: 200k, platinum: 500k, diamond: 1M

// Migration 002 function uses:
bronze: 0, silver: 100k, gold: 1M, platinum: 5M, diamond: 10M
```

**Impact:**
- Users see incorrect tier targets
- Confusion when tier doesn't update as expected

**Fix:**
Extract tier thresholds to shared constants file:
```typescript
// lib/constants/tiers.ts
export const TIER_THRESHOLDS = {
  bronze: { min: 0, name: 'Bronze', color: '#CD7F32' },
  silver: { min: 100000, name: 'Silver', color: '#C0C0C0' },
  gold: { min: 1000000, name: 'Gold', color: '#FFD700' },
  platinum: { min: 5000000, name: 'Platinum', color: '#E5E4E2' },
  diamond: { min: 10000000, name: 'Diamond', color: '#B9F2FF' }
}

// Update migration 002 function to use these values
// Update dashboard to reference same constants
```

---

### **MEDIUM #2: Division by Zero Risk**

**Severity:** 🟡 MEDIUM
**Files:**
- `supabase/migrations/002_wallet_functions.sql` (line 87)
- `app/brands/dashboard/page.tsx` (line 135)

**Issue:**
```sql
-- In release_funds_to_creator():
v_amount_to_release := (p_views_added::DECIMAL / 1000.0) * v_cpm_rate;
-- If v_cpm_rate is NULL or 0, calculation fails silently
```

**Fix:**
```sql
IF v_cpm_rate IS NULL OR v_cpm_rate <= 0 THEN
  RAISE EXCEPTION 'Invalid CPM rate for campaign %', p_campaign_id;
END IF;

v_amount_to_release := (p_views_added::DECIMAL / 1000.0) * v_cpm_rate;
```

---

### **MEDIUM #3: No Management Fee Audit Trail**

**Severity:** 🟡 MEDIUM
**File:** `app/api/campaigns/create/route.ts`

**Issue:**
```typescript
// 15% fee taken but not recorded:
const managementFee = totalBudget * MANAGEMENT_FEE_PERCENTAGE
const finalPool = totalBudget - managementFee

// No transaction record for the fee
```

**Fix:**
```typescript
// After campaign creation, record fee:
await supabase.from('transactions').insert({
  user_id: user.id,
  type: 'management_fee',
  amount: totalBudget,
  fee: managementFee,
  net_amount: finalPool,
  status: 'success',
  description: `Campaign creation fee for ${title}`
})

// Update platform wallet:
await supabase.rpc('record_platform_fee', {
  campaign_budget: totalBudget,
  fee_percentage: MANAGEMENT_FEE_PERCENTAGE
})
```

---

### **MEDIUM #4-15:** Additional Issues

4. **CPM Rate Validation Missing** - No check that submitted CPM matches goal
5. **No Input Validation** - JSON fields (assets_json, metadata) not validated
6. **Inconsistent Error Messages** - Some detailed, some generic
7. **No Rate Limiting** - API endpoints can be spammed
8. **CRON Secret Weak** - Plain string comparison, no signing
9. **No Circuit Breaker** - Paystack API failures cascade
10. **Code Duplication** - Account verification logic repeated
11. **Missing Error Boundaries** - No try-catch wrapping critical operations
12. **Logging Inconsistency** - Some files detailed, others none
13. **Type Safety Issues** - Multiple `as any` casts
14. **No Connection Pooling** - New connection per API call
15. **Missing Timeout Handling** - External API calls can hang indefinitely

---

## 5. DATA FLOW DIAGRAMS

### Complete User Journey: Creator Path

```
┌─────────────────────────────────────────────────────────────┐
│ CREATOR JOURNEY: Signup → Earnings → Withdrawal            │
└─────────────────────────────────────────────────────────────┘

┌──────────────┐
│ 1. Signup    │  Phone Auth (Supabase)
│ via Phone    │  ↓ Trigger: handle_new_user()
└──────┬───────┘  ↓ Auto-create profile in profiles table
       │          ↓ Default: role = NULL
       ↓
┌──────────────┐
│ 2. Role      │  Middleware redirects to /onboarding/role-select
│ Selection    │  User clicks "Creator - The Hustler"
└──────┬───────┘  updateUserRole('creator') in role-checker.ts
       │          Updates: profiles.role = 'creator'
       ↓
┌──────────────┐
│ 3. Browse    │  GET /campaigns?status=active
│ Campaigns    │  Displays: brand_name, cpm_rate, total_pool
└──────┬───────┘  User finds matching campaign
       │
       ↓
┌──────────────────────────────────────┐
│ 4. Submit Video                      │
│  POST /api/campaigns/submit          │
│  ↓ Validates: campaign active        │
│  ↓ Creates: submission record        │
│  ↓ Sets: status = 'pending'          │
│  ↓ Calculates: locked_funds estimate │
│  ↓ Decrements: campaign.remaining_pool│
└──────────────┬───────────────────────┘
               │
               ↓
┌──────────────────────────────────────┐
│ 5. Brand Approves Submission         │
│  /brands/campaigns/[id]/review       │
│  ↓ Brand clicks "Approve"            │
│  ↓ Updates: submission.status='active'│
└──────────────┬───────────────────────┘
               │
               ↓
┌──────────────────────────────────────┐
│ 6. CRON: Verify Views                │
│  POST /api/cron/verify-views         │
│  ↓ For each active submission:       │
│  ↓   Scrape views from social media  │
│  ↓   Calculate: (views/1000) * CPM   │
│  ↓   Call: release_funds_to_creator()│
│  ↓   Updates: submission.views_count │
│  ↓   Updates: submission.total_earned│
│  ↓   Updates: profiles.wallet_balance│
│  ↓   Creates: view_history record    │
│  ↓   Checks: fraud detection         │
└──────────────┬───────────────────────┘
               │
               ↓
┌──────────────────────────────────────┐
│ 7. Withdraw to Bank                  │
│  POST /api/withdraw                  │
│  ↓ Checks: is_flagged submissions    │
│  ↓ Checks: minimum balance (₦1000)   │
│  ↓ Calculates: withdrawal fee        │
│  ↓ Calls: process_withdrawal()       │
│  ↓   Debits: profiles.wallet_balance │
│  ↓   Creates: transaction record     │
│  ↓   Creates: Paystack recipient     │
│  ↓   Initiates: Paystack transfer    │
│  ↓   Status: 'processing'            │
└──────────────┬───────────────────────┘
               │
               ↓
┌──────────────────────────────────────┐
│ 8. Paystack Webhook                  │
│  POST /api/webhooks/paystack         │
│  ↓ Verifies: webhook signature       │
│  ↓ If successful:                    │
│  ↓   update_transaction_status()     │
│  ↓   Status: 'success'               │
│  ↓ If failed:                        │
│  ↓   Refund to wallet_balance        │
│  ↓   Status: 'failed'                │
└──────────────────────────────────────┘
```

### Complete User Journey: Brand Path

```
┌─────────────────────────────────────────────────────────────┐
│ BRAND JOURNEY: Signup → Campaign → Approval → Tracking     │
└─────────────────────────────────────────────────────────────┘

┌──────────────┐
│ 1. Signup    │  Same as creator (phone auth)
│ via Phone    │  Auto-create profile
└──────┬───────┘
       ↓
┌──────────────┐
│ 2. Role      │  User clicks "Brand - The Strategist"
│ Selection    │  updateUserRole('brand')
└──────┬───────┘  Updates: profiles.role = 'brand'
       │
       ↓
┌──────────────────────────────────────┐
│ 3. Create Campaign Wizard            │
│  /brands/create-campaign             │
│  Step 1: Goal (viral-spark, product-review, sales-driver)
│  Step 2: Budget (₦50k-₦5M) + Auto-calculate CPM
│  Step 3: Assets (hashtags, guidelines, media)
│  ↓                                    │
│  POST /api/campaigns/create          │
│  ↓ Calculates: 15% management fee    │
│  ↓ Creates: campaign record          │
│  ↓   brand_id = user.id              │
│  ↓   total_pool = budget - fee       │
│  ↓   remaining_pool = total_pool     │
│  ↓   status = 'active'               │
│  ↓ Calls: record_platform_fee()      │
└──────────────┬───────────────────────┘
               │
               ↓
┌──────────────────────────────────────┐
│ 4. Creators Submit Videos            │
│  Submissions created with:           │
│    status = 'pending'                │
│    locked_funds = (est_views/1000)*CPM│
│  Campaign.remaining_pool decrements  │
└──────────────┬───────────────────────┘
               │
               ↓
┌──────────────────────────────────────┐
│ 5. Brand Reviews Submissions         │
│  /brands/campaigns/[id]/review       │
│  ↓ Displays: pending submissions     │
│  ↓ Shows: creator tier, total_views  │
│  ↓ Approve: status → 'active'        │
│  ↓ Decline: status → 'rejected'      │
│  ↓           refund locked_funds     │
└──────────────┬───────────────────────┘
               │
               ↓
┌──────────────────────────────────────┐
│ 6. View Dashboard                    │
│  /brands/dashboard                   │
│  ↓ Fetches: campaigns (brand_id=user)│
│  ↓ Fetches: submissions for campaigns│
│  ↓ Calculates:                       │
│  ↓   Total Reach = SUM(views_count)  │
│  ↓   Budget Remaining = SUM(remaining_pool)
│  ↓   Avg CPM = (spent/reach)*1000    │
│  ↓ Displays: campaign cards          │
│  ↓           pool utilization bars   │
└──────────────────────────────────────┘
```

### Fraud Detection Flow

```
┌─────────────────────────────────────────────────────────────┐
│ FRAUD DETECTION: Real-time View Verification              │
└─────────────────────────────────────────────────────────────┘

┌──────────────────────────────────────┐
│ Trigger: CRON Job (Every 15 mins)   │
│  POST /api/cron/verify-views         │
│  ↓ Fetches: active submissions       │
│  ↓ For each submission:              │
│  ↓   POST /api/verification/run      │
└──────────────┬───────────────────────┘
               │
               ↓
┌──────────────────────────────────────┐
│ Verification Worker                  │
│  ↓ Calls: check_submission_velocity()│
│  ↓   Looks at view_history           │
│  ↓   Checks: views added in 15 mins  │
│  ↓   If > 10% growth → VELOCITY alert│
│  ↓                                   │
│  ↓ Calls: check_engagement_ratio()   │
│  ↓   Calculates: likes/views ratio   │
│  ↓   If < 0.5% → ENGAGEMENT alert    │
│  ↓                                   │
│  ↓ Calls: detect_view_fraud()        │
│  ↓   Combined fraud score (0-100)    │
│  ↓   Formula:                        │
│  ↓     velocity_score * 40 +         │
│  ↓     engagement_score * 30 +       │
│  ↓     repeat_pattern_score * 30     │
└──────────────┬───────────────────────┘
               │
         ┌─────┴─────┐
         │           │
    Score >= 60  Score < 60
         │           │
         ↓           ↓
    ┌────────┐  ┌─────────┐
    │ FLAG   │  │ PASS    │
    └───┬────┘  └─────────┘
        │
        ↓
┌──────────────────────────────────────┐
│ Create Fraud Alert                   │
│  INSERT INTO fraud_alerts:           │
│    submission_id                     │
│    alert_type (velocity/engagement)  │
│    severity (based on score):        │
│      90-100: critical                │
│      70-89:  high                    │
│      60-69:  medium                  │
│    metadata (details of violation)   │
│  ↓                                   │
│  UPDATE submissions:                 │
│    is_flagged = TRUE                 │
│    fraud_score = calculated_score    │
│  ↓                                   │
│  Pause payout for this submission    │
└──────────────┬───────────────────────┘
               │
               ↓
┌──────────────────────────────────────┐
│ Admin Resolution                     │
│  GET /api/admin/fraud-alerts         │
│  ↓ Admin reviews alert details       │
│  ↓ Clicks "Resolve" or "Refund"      │
│  ↓                                   │
│  POST /api/admin/resolve-alert       │
│  ↓ If legitimate:                    │
│  ↓   is_flagged = FALSE              │
│  ↓   Resume payout                   │
│  ↓ If fraud confirmed:               │
│  ↓   status = 'rejected'             │
│  ↓   Refund locked_funds to campaign │
│  ↓   Block creator withdrawals       │
└──────────────────────────────────────┘
```

---

## 6. ACTIONABLE RECOMMENDATIONS

### Immediate Actions (This Week)

**Priority 1: Security** 🔴
1. Add admin role verification to all `/api/admin/*` endpoints
2. Update RLS policies to check admin role
3. Add `is_withdrawal_blocked` column to profiles
4. Remove default fallback for VERIFICATION_WORKER_SECRET
5. Add startup validation for required environment variables

**Priority 2: Data Integrity** 🔴
6. Remove `profiles.total_earned` OR add sync trigger
7. Create auto-lock trigger for submission funds
8. Create auto-complete trigger for depleted campaigns

**Files to Update:**
```
app/api/admin/fraud-alerts/route.ts
app/api/admin/flagged-submissions/route.ts
app/api/admin/resolve-alert/route.ts
app/api/verification/run/route.ts
app/api/withdraw/route.ts
supabase/migrations/003_fraud_detection.sql (RLS)
supabase/migrations/008_critical_fixes.sql (NEW)
```

---

### Short Term (Next 2 Weeks)

**Priority 3: Performance** 🟠
9. Replace N+1 queries with database aggregation functions
10. Add pagination to all admin endpoints
11. Schedule materialized view refreshes (every 5-10 minutes)
12. Add connection pooling

**Priority 4: Business Logic** 🟡
13. Move withdrawal fee tiers to database
14. Create management fee audit trail
15. Add CPM rate validation
16. Fix tier threshold mismatch
17. Add division by zero checks

**Files to Update:**
```
app/api/admin/fraud-alerts/route.ts
app/api/admin/flagged-submissions/route.ts
app/api/cron/refresh-views/route.ts (NEW)
app/api/campaigns/create/route.ts
lib/services/paystack.ts
lib/constants/tiers.ts (NEW)
supabase/migrations/008_critical_fixes.sql
supabase/migrations/009_performance_improvements.sql (NEW)
```

---

### Medium Term (Next Month)

**Priority 5: Code Quality** 🟡
18. Add input validation (Zod schemas)
19. Implement consistent error handling
20. Add rate limiting (Upstash or similar)
21. Add circuit breaker for Paystack
22. Centralize logging (Winston/Pino)
23. Eliminate code duplication
24. Add error boundaries
25. Improve type safety (remove `as any`)

**Priority 6: Monitoring** 🟢
26. Add observability (Sentry, DataDog)
27. Set up performance monitoring
28. Create admin analytics dashboard
29. Add webhook retry mechanism
30. Implement audit logging

---

## 7. MIGRATION PLAN

### Migration 008: Critical Security & Data Integrity Fixes

```sql
-- Migration: 008_critical_security_data_fixes.sql
-- Description: Fixes critical security vulnerabilities and data integrity issues
-- Dependencies: Requires migrations 001-007 to be applied first

BEGIN;

-- ============================================================================
-- PART 1: SECURITY FIXES
-- ============================================================================

-- Add withdrawal block column to profiles
ALTER TABLE profiles
ADD COLUMN IF NOT EXISTS is_withdrawal_blocked BOOLEAN DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_profiles_withdrawal_blocked
ON profiles(is_withdrawal_blocked)
WHERE is_withdrawal_blocked = TRUE;

COMMENT ON COLUMN profiles.is_withdrawal_blocked IS
  'Temporarily blocks withdrawals during fraud investigation';

-- Update RLS policies to check admin role
-- Drop existing permissive policies
DROP POLICY IF EXISTS "Admins can view all alerts" ON fraud_alerts;
DROP POLICY IF EXISTS "Admins can update alerts" ON fraud_alerts;
DROP POLICY IF EXISTS "Admins can insert alerts" ON fraud_alerts;

-- Create strict admin-only policies
CREATE POLICY "Admins can view all alerts"
  ON fraud_alerts FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Admins can update alerts"
  ON fraud_alerts FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Admins can insert alerts"
  ON fraud_alerts FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- ============================================================================
-- PART 2: DATA INTEGRITY FIXES
-- ============================================================================

-- Remove duplicate total_earned from profiles (source of truth is submissions)
-- CAREFUL: This will break code that reads profiles.total_earned
-- Update all code to aggregate from submissions first, then run this
-- ALTER TABLE profiles DROP COLUMN IF EXISTS total_earned;

-- OR: Add trigger to sync it automatically
CREATE OR REPLACE FUNCTION sync_creator_total_earned()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE profiles
  SET total_earned = (
    SELECT COALESCE(SUM(total_earned), 0)
    FROM submissions
    WHERE creator_id = NEW.creator_id
  )
  WHERE id = NEW.creator_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trigger_sync_creator_total_earned ON submissions;
CREATE TRIGGER trigger_sync_creator_total_earned
AFTER UPDATE OF total_earned ON submissions
FOR EACH ROW
EXECUTE FUNCTION sync_creator_total_earned();

-- Auto-lock funds when submission is created
CREATE OR REPLACE FUNCTION auto_lock_submission_funds()
RETURNS TRIGGER AS $$
DECLARE
  v_campaign_cpm DECIMAL;
  v_remaining_pool DECIMAL;
  v_estimated_views BIGINT := 10000; -- Default view estimate
  v_locked_amount DECIMAL;
BEGIN
  -- Get campaign details
  SELECT cpm_rate, remaining_pool
  INTO v_campaign_cpm, v_remaining_pool
  FROM campaigns
  WHERE id = NEW.campaign_id
  FOR UPDATE; -- Lock row to prevent race conditions

  -- Calculate locked funds based on estimated views
  v_locked_amount := (v_estimated_views::DECIMAL / 1000.0) * v_campaign_cpm;

  -- Check if campaign has enough remaining pool
  IF v_remaining_pool < v_locked_amount THEN
    RAISE EXCEPTION 'Campaign has insufficient funds (Available: ₦%, Required: ₦%)',
      v_remaining_pool, v_locked_amount;
  END IF;

  -- Update submission with locked funds
  NEW.locked_funds := v_locked_amount;

  -- Decrement campaign remaining pool
  UPDATE campaigns
  SET remaining_pool = remaining_pool - v_locked_amount,
      updated_at = NOW()
  WHERE id = NEW.campaign_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trigger_auto_lock_funds ON submissions;
CREATE TRIGGER trigger_auto_lock_funds
BEFORE INSERT ON submissions
FOR EACH ROW
EXECUTE FUNCTION auto_lock_submission_funds();

-- Auto-complete campaigns when pool is depleted
CREATE OR REPLACE FUNCTION auto_complete_campaign()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.remaining_pool <= 0 AND OLD.status = 'active' THEN
    NEW.status := 'completed';
    NEW.updated_at := NOW();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_auto_complete_campaign ON campaigns;
CREATE TRIGGER trigger_auto_complete_campaign
BEFORE UPDATE OF remaining_pool ON campaigns
FOR EACH ROW
EXECUTE FUNCTION auto_complete_campaign();

-- ============================================================================
-- PART 3: WITHDRAWAL SECURITY
-- ============================================================================

-- Update process_withdrawal to check withdrawal block
CREATE OR REPLACE FUNCTION process_withdrawal(
  p_user_id UUID,
  p_amount DECIMAL,
  p_fee DECIMAL,
  p_bank_code TEXT,
  p_account_number TEXT,
  p_account_name TEXT
)
RETURNS TABLE(
  transaction_id UUID,
  net_amount DECIMAL,
  status TEXT
) AS $$
DECLARE
  v_wallet_balance DECIMAL;
  v_is_blocked BOOLEAN;
  v_transaction_id UUID;
  v_net_amount DECIMAL;
BEGIN
  -- Check if withdrawals are blocked
  SELECT wallet_balance, is_withdrawal_blocked
  INTO v_wallet_balance, v_is_blocked
  FROM profiles
  WHERE id = p_user_id
  FOR UPDATE; -- Lock row

  IF v_is_blocked THEN
    RAISE EXCEPTION 'Withdrawals are temporarily blocked pending review. Please contact support.';
  END IF;

  -- Calculate net amount
  v_net_amount := p_amount - p_fee;

  -- Check sufficient balance
  IF v_wallet_balance < p_amount THEN
    RAISE EXCEPTION 'Insufficient balance (Available: ₦%, Requested: ₦%)',
      v_wallet_balance, p_amount;
  END IF;

  -- Deduct from wallet (optimistically)
  UPDATE profiles
  SET wallet_balance = wallet_balance - p_amount,
      updated_at = NOW()
  WHERE id = p_user_id;

  -- Create transaction record
  INSERT INTO transactions (
    user_id,
    type,
    amount,
    fee,
    net_amount,
    status,
    metadata
  ) VALUES (
    p_user_id,
    'withdrawal',
    p_amount,
    p_fee,
    v_net_amount,
    'pending',
    jsonb_build_object(
      'bank_code', p_bank_code,
      'account_number', p_account_number,
      'account_name', p_account_name
    )
  )
  RETURNING id INTO v_transaction_id;

  -- Return transaction details
  RETURN QUERY
  SELECT v_transaction_id, v_net_amount, 'pending'::TEXT;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- PART 4: VALIDATION FUNCTIONS
-- ============================================================================

-- Add validation to prevent zero CPM rates
ALTER TABLE campaigns
ADD CONSTRAINT check_cpm_rate_positive
CHECK (cpm_rate > 0);

-- Add validation to prevent negative balances
ALTER TABLE profiles
ADD CONSTRAINT check_wallet_balance_non_negative
CHECK (wallet_balance >= 0);

COMMIT;

COMMENT ON FUNCTION auto_lock_submission_funds IS
  'Automatically locks estimated funds when creator submits video';

COMMENT ON FUNCTION auto_complete_campaign IS
  'Automatically marks campaigns as completed when pool is depleted';

COMMENT ON FUNCTION sync_creator_total_earned IS
  'Syncs profiles.total_earned with sum from submissions table';
```

---

## 8. TESTING CHECKLIST

### Security Testing
- [ ] Verify non-admin cannot access `/api/admin/*` endpoints (expect 403)
- [ ] Verify admin can access admin endpoints (expect 200)
- [ ] Test withdrawal block: Set `is_withdrawal_blocked=true`, attempt withdrawal (expect error)
- [ ] Test VERIFICATION_WORKER_SECRET: Remove from env, attempt start (expect crash)
- [ ] Test RLS policies: Try accessing fraud_alerts as non-admin (expect no rows)

### Data Integrity Testing
- [ ] Create submission → Verify locked_funds auto-calculated
- [ ] Verify campaign.remaining_pool decremented
- [ ] Approve submission → Earn views → Verify total_earned syncs to profile
- [ ] Create campaign with ₦100 remaining → Submit requiring ₦200 (expect error)
- [ ] Deplete campaign → Verify status changes to 'completed'

### Performance Testing
- [ ] Admin dashboard with 10k alerts → Verify loads in <2 seconds
- [ ] Pagination: Request offset=100, limit=50 → Verify correct records returned
- [ ] Materialized view: Refresh → Query → Verify fresh data
- [ ] N+1 fix: Check query count (should be 1, not 3)

### Business Logic Testing
- [ ] Create campaign with goal='viral-spark', CPM=15 ✓
- [ ] Create campaign with goal='viral-spark', CPM=25 (expect error)
- [ ] Withdraw ₦4000 → Verify fee=₦25
- [ ] Withdraw ₦40000 → Verify fee=₦50
- [ ] Withdraw ₦100000 → Verify fee=₦100
- [ ] Verify tier progression matches dashboard display

---

## 9. DEPLOYMENT CHECKLIST

### Pre-Deployment
- [ ] All critical migrations tested in staging
- [ ] Environment variables verified:
  - [ ] VERIFICATION_WORKER_SECRET set
  - [ ] CRON_SECRET set
  - [ ] PAYSTACK_SECRET_KEY set
  - [ ] DATABASE_URL set
- [ ] Database backups created
- [ ] Rollback plan documented

### Deployment Steps
1. [ ] Apply migration 008_critical_security_data_fixes.sql
2. [ ] Deploy code changes to API routes
3. [ ] Verify admin endpoints return 403 for non-admins
4. [ ] Verify submissions auto-lock funds
5. [ ] Verify campaigns auto-complete
6. [ ] Monitor error rates (should not increase)
7. [ ] Test one withdrawal end-to-end
8. [ ] Test one campaign creation end-to-end

### Post-Deployment Monitoring
- [ ] Check error logs for withdrawal blocks
- [ ] Verify fraud alerts being created
- [ ] Verify materialized views refreshing
- [ ] Check transaction reconciliation
- [ ] Monitor Paystack webhook success rate

---

## 10. FINAL ASSESSMENT

### Database Architecture: ✅ 9/10 (Excellent)
- Well-normalized schema
- Proper foreign keys and indexes
- Good use of constraints
- Materialized views for performance
- **Deduction:** Dual earning tracking, missing auto-triggers

### Security: ⚠️ 4/10 (Critical Issues)
- Good: RLS policies exist, phone auth, webhook verification
- **Critical:** Missing admin checks, default secrets, no withdrawal lockdown
- **After fixes:** Would be 8/10

### Performance: ⚠️ 6/10 (Needs Improvement)
- Good: Indexes present, materialized views created
- **Issues:** N+1 queries, no pagination, views not refreshed, no pooling
- **After fixes:** Would be 9/10

### Code Quality: 🟡 7/10 (Good)
- Good: Consistent patterns, TypeScript, separation of concerns
- **Issues:** Some duplication, inconsistent error handling, type safety gaps
- **After fixes:** Would be 8/10

### Business Logic: ✅ 8/10 (Strong)
- Good: Fraud detection, tiered creators, CPM calculations, Paystack integration
- **Issues:** Hardcoded values, tier mismatch, missing validations
- **After fixes:** Would be 9/10

---

## OVERALL PRODUCTION READINESS: ⚠️ NOT READY

**Current State:** 6.8/10
**After Critical Fixes:** 8.5/10 (Production Ready)
**Estimated Fix Time:** 2-3 weeks with 1 senior engineer

**Blockers:**
1. 🔴 Admin authorization bypass
2. 🔴 Withdrawal lockdown missing
3. 🔴 Default security secrets
4. 🔴 Data integrity risks
5. 🔴 No auto-fund locking

**Recommendation:**
Do NOT deploy to production until all 🔴 CRITICAL issues are resolved. The platform has excellent bones but needs security hardening and data integrity fixes before handling real money.

---

**Report Compiled By:** Senior Software Engineer (Claude)
**Date:** 2026-01-09
**Next Review:** After critical fixes applied
