# Brand Dashboard - Quick Setup Guide

## 🚀 3-Step Setup

### Step 1: Ensure Database Migrations Are Run

**Required Migrations:**
1. `001_create_tables.sql` - Creates profiles, campaigns, submissions tables
2. `005_add_user_roles.sql` - Adds role column and brand_analytics view
3. `006_add_submission_tracking.sql` - Adds view tracking (optional for full features)

**Run in Supabase Dashboard:**
1. Go to: https://supabase.com/dashboard/project/YOUR_PROJECT/sql
2. Click **New Query**
3. Copy contents of each migration file
4. Paste and click **Run**

### Step 2: Create Test Data

Run this SQL to create test campaigns and submissions:

```sql
-- 1. Create a test brand user (or use your existing user)
-- Get your user ID from the profiles table
SELECT id, role FROM profiles WHERE id = auth.uid();

-- 2. Update your role to 'brand' if needed
UPDATE profiles
SET role = 'brand'
WHERE id = auth.uid();

-- 3. Create test campaigns
INSERT INTO campaigns (
  id,
  brand_id,
  brand_name,
  total_pool,
  remaining_pool,
  cpm_rate,
  status
) VALUES
(
  gen_random_uuid(),
  auth.uid(),
  'Summer Product Launch',
  100000,
  75000,
  20,
  'active'
),
(
  gen_random_uuid(),
  auth.uid(),
  'Brand Awareness Drive',
  50000,
  30000,
  18,
  'active'
);

-- 4. Get campaign IDs
SELECT id, brand_name FROM campaigns WHERE brand_id = auth.uid();

-- 5. Create test submissions (replace 'CAMPAIGN_ID' with actual IDs from step 4)
-- First, you need a creator user. For testing, we'll create one
DO $$
DECLARE
  v_creator_id UUID;
  v_campaign_id_1 UUID;
  v_campaign_id_2 UUID;
BEGIN
  -- Get campaign IDs
  SELECT id INTO v_campaign_id_1
  FROM campaigns
  WHERE brand_id = auth.uid()
  ORDER BY created_at DESC
  LIMIT 1;

  SELECT id INTO v_campaign_id_2
  FROM campaigns
  WHERE brand_id = auth.uid()
  ORDER BY created_at DESC
  OFFSET 1
  LIMIT 1;

  -- Create a test creator profile
  INSERT INTO auth.users (id, email)
  VALUES (gen_random_uuid(), 'testcreator@example.com')
  RETURNING id INTO v_creator_id;

  INSERT INTO profiles (id, username, role)
  VALUES (v_creator_id, 'test_creator', 'creator');

  -- Create test submissions
  INSERT INTO submissions (
    id,
    creator_id,
    campaign_id,
    video_url,
    status,
    views_count,
    total_earned
  ) VALUES
  (
    gen_random_uuid(),
    v_creator_id,
    v_campaign_id_1,
    'https://tiktok.com/@user/video/123',
    'active',
    5000,
    100
  ),
  (
    gen_random_uuid(),
    v_creator_id,
    v_campaign_id_2,
    'https://tiktok.com/@user/video/456',
    'active',
    12000,
    240
  );
END $$;
```

**Simpler Alternative (Manual):**

```sql
-- Just insert campaigns for your user
INSERT INTO campaigns (brand_id, brand_name, total_pool, remaining_pool, cpm_rate, status)
VALUES
  (auth.uid(), 'Test Campaign 1', 100000, 75000, 20, 'active'),
  (auth.uid(), 'Test Campaign 2', 50000, 30000, 18, 'active');
```

### Step 3: Test the Dashboard

1. **Login as Brand User**:
   ```
   http://localhost:3000/auth/login
   ```
   - Use your brand account
   - Verify OTP

2. **Select Brand Role** (if prompted):
   - Choose "Brand - The Strategist"
   - Click Continue

3. **View Dashboard**:
   - Should redirect to: `http://localhost:3000/brands/dashboard`
   - Check console for logs:
     ```
     [Brand Dashboard] Loading data for user: ...
     [Brand Dashboard] User role: brand
     [Brand Dashboard] Loaded campaigns: 2
     [Brand Dashboard] Analytics: {...}
     ```

4. **Verify Metrics**:
   - Total Reach should show sum of views
   - Budget Remaining should show sum of remaining_pool
   - Campaign cards should display

---

## 📊 Expected Results

### With Test Data Above:

**Hero Metrics:**
- **Total Reach**: 17,000 views (5,000 + 12,000)
- **Budget Remaining**: ₦105,000 (75,000 + 30,000)
- **Total Spent**: ₦45,000 ((100,000 - 75,000) + (50,000 - 30,000))
- **Avg CPM**: ₦2,647.06 ((45,000 / 17,000) × 1000)

**Secondary Metrics:**
- Active Campaigns: 2
- Total Spent: ₦45,000
- Active Submissions: 2
- Avg Views/Post: 8,500

**Campaign Cards:**
- Summer Product Launch
  - Budget: ₦100,000
  - Pool Utilization: 25%
  - Remaining: ₦75,000
- Brand Awareness Drive
  - Budget: ₦50,000
  - Pool Utilization: 40%
  - Remaining: ₦30,000

---

## 🧪 Testing Scenarios

### Test 1: New Brand (No Campaigns)

**Setup:**
```sql
-- Delete all campaigns for your user
DELETE FROM campaigns WHERE brand_id = auth.uid();
```

**Expected:**
- Total Reach: 0
- Budget Remaining: ₦0
- Avg CPM: ₦0.00
- Empty state card: "Ready to Launch Your First Campaign?"
- "Create Campaign" button visible

### Test 2: Brand with Multiple Campaigns

**Setup:** Use the test data from Step 2

**Expected:**
- All metrics display correctly
- Campaign cards show with progress bars
- "Review Creators" and "View Details" buttons work

### Test 3: Creator Cannot Access

**Setup:**
```sql
-- Update your role to creator
UPDATE profiles SET role = 'creator' WHERE id = auth.uid();
```

**Expected:**
1. Navigate to `/brands/dashboard`
2. See loading spinner briefly
3. Automatically redirect to `/dashboard` (creator dashboard)
4. Console log: `[Brand Dashboard] User is not a brand, redirecting...`

**Cleanup:**
```sql
-- Change back to brand
UPDATE profiles SET role = 'brand' WHERE id = auth.uid();
```

### Test 4: Unauthenticated Access

**Setup:** Logout

**Expected:**
1. Navigate to `/brands/dashboard`
2. Automatically redirect to `/auth/login`
3. Console log: `[Brand Dashboard] Not authenticated`

---

## 🔍 Verification SQL Queries

### Check Your Role:
```sql
SELECT id, username, role FROM profiles WHERE id = auth.uid();
```

### Check Your Campaigns:
```sql
SELECT
  id,
  brand_name,
  total_pool,
  remaining_pool,
  (total_pool - remaining_pool) as spent,
  status
FROM campaigns
WHERE brand_id = auth.uid()
ORDER BY created_at DESC;
```

### Check Submissions for Your Campaigns:
```sql
SELECT
  s.id,
  s.views_count,
  s.total_earned,
  s.status,
  c.brand_name as campaign_name
FROM submissions s
JOIN campaigns c ON c.id = s.campaign_id
WHERE c.brand_id = auth.uid()
ORDER BY s.created_at DESC;
```

### Calculate Total Reach Manually:
```sql
SELECT
  COUNT(DISTINCT s.id) as total_submissions,
  SUM(s.views_count) as total_reach,
  SUM(c.remaining_pool) as budget_remaining,
  SUM(c.total_pool - c.remaining_pool) as total_spent
FROM campaigns c
LEFT JOIN submissions s ON s.campaign_id = c.id AND s.status = 'active'
WHERE c.brand_id = auth.uid()
AND c.status = 'active';
```

### Check Brand Analytics View:
```sql
-- This uses the materialized view from migration 005
SELECT * FROM brand_analytics WHERE brand_id = auth.uid();
```

---

## 🐛 Troubleshooting

### Issue: "Failed to load campaigns"

**Possible Causes:**
1. Campaigns table doesn't exist
2. brand_id column doesn't exist on campaigns
3. RLS policies blocking access

**Solution:**
```sql
-- Check if campaigns table exists
SELECT * FROM campaigns LIMIT 1;

-- Check table structure
\d campaigns

-- Check if brand_id column exists
SELECT column_name
FROM information_schema.columns
WHERE table_name = 'campaigns';

-- If brand_id doesn't exist, add it
ALTER TABLE campaigns ADD COLUMN brand_id UUID REFERENCES profiles(id);

-- Update existing campaigns (for testing)
UPDATE campaigns SET brand_id = auth.uid();
```

### Issue: "User is not a brand, redirecting"

**Solution:**
```sql
-- Check your role
SELECT role FROM profiles WHERE id = auth.uid();

-- Update to brand
UPDATE profiles SET role = 'brand' WHERE id = auth.uid();
```

### Issue: Total Reach is 0 but I have campaigns

**Possible Causes:**
1. No submissions for your campaigns
2. Submissions have status='pending' or 'rejected'
3. Submissions views_count is 0

**Solution:**
```sql
-- Check submissions
SELECT s.*, c.brand_name
FROM submissions s
JOIN campaigns c ON c.id = s.campaign_id
WHERE c.brand_id = auth.uid();

-- Update submission status to active
UPDATE submissions
SET status = 'active'
WHERE campaign_id IN (
  SELECT id FROM campaigns WHERE brand_id = auth.uid()
);

-- Add test views
UPDATE submissions
SET views_count = 5000
WHERE campaign_id IN (
  SELECT id FROM campaigns WHERE brand_id = auth.uid()
)
LIMIT 1;
```

### Issue: Page keeps loading

**Check Console:**
- Look for error messages
- Check network tab for failed requests
- Verify Supabase connection

**Solution:**
```javascript
// Check if .env.local has correct values
NEXT_PUBLIC_SUPABASE_URL=your-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-key
```

---

## 📝 Quick Test Checklist

After setup, verify:

- [ ] Can login as brand user
- [ ] Dashboard loads without errors
- [ ] Total Reach displays (not 0 if you have submissions)
- [ ] Budget Remaining displays
- [ ] Campaign cards show
- [ ] Progress bars render
- [ ] Numbers format correctly (commas, decimals)
- [ ] "Create Campaign" button works
- [ ] "Review Creators" button works
- [ ] Console shows proper logs
- [ ] No error messages in console
- [ ] Creator users redirected
- [ ] Unauthenticated users redirected

---

## 🎯 Next Steps

After verifying the dashboard works:

1. **Create Real Campaigns**: Use `/brands/create-campaign` wizard
2. **Approve Creators**: Use `/brands/campaigns/[id]/review`
3. **Monitor Performance**: Check metrics regularly
4. **Integrate Real APIs**: Replace mock data with actual view tracking

---

**Status**: 🟢 Ready to Test
**Dependencies**: Migrations 001, 005, role-checker.ts
**Next**: Test with real campaigns and submissions
