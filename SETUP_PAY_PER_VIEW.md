# Pay-per-View Automation - Quick Setup Guide

## 🚀 3-Step Setup

### Step 1: Run Database Migration

**Option A: Supabase Dashboard (Recommended)**
1. Go to: https://supabase.com/dashboard/project/YOUR_PROJECT/sql
2. Click **New Query**
3. Copy contents of: `supabase/migrations/006_add_submission_tracking.sql`
4. Paste and click **Run**
5. Should see: ✅ Success. No rows returned

**Option B: Supabase CLI**
```bash
supabase db push
```

### Step 2: Verify Migration

Run these queries in SQL Editor to verify:

```sql
-- Check if new columns exist
SELECT column_name
FROM information_schema.columns
WHERE table_name = 'campaign_submissions'
AND column_name IN ('submission_link', 'current_views', 'total_earned');

-- Should return 3 rows

-- Check if new table exists
SELECT * FROM view_tracking_history LIMIT 1;

-- Check if materialized view exists
SELECT * FROM creator_live_stats LIMIT 1;

-- Test the function
SELECT * FROM update_creator_earnings(
  'test-submission-id',
  1500,
  20
);
```

### Step 3: Test on Dashboard

1. **Start dev server** (if not running):
   ```bash
   npm run dev
   ```

2. **Login as Creator**:
   - Go to: http://localhost:3000/auth/login
   - Login with creator account
   - Select "Creator" role if new user

3. **Check Dashboard**:
   - Should see "Live Views" counter
   - Should see "Real-time Earnings" counter
   - Numbers should animate/tick up every 3 seconds
   - Check browser console for logs:
     ```
     [Dashboard] Starting view tracking...
     [View Tracker] Tracking all submissions for creator: ...
     [View Tracker] Simulated scraping: {...}
     [View Tracker] Earnings updated: {...}
     [Dashboard] ✓ View tracking complete: {...}
     ```

---

## 🎯 What You'll See

### Before (Without Active Submissions):
```
┌───────────────────────┐  ┌───────────────────────┐
│ Live Views   🟢 LIVE  │  │ Real-time Earnings    │
│                       │  │       ⟳ COUNTING      │
│ 0                     │  │ ₦0.00                 │
│ Total views across    │  │ Automatically credited│
│ all campaigns         │  │ to your wallet        │
└───────────────────────┘  └───────────────────────┘
```

### After (With Active Submissions):
```
┌───────────────────────┐  ┌───────────────────────┐
│ Live Views   🟢 LIVE  │  │ Real-time Earnings    │
│                   +5  │  │       ⟳ COUNTING      │
│ 12.5K                 │  │ ₦234.50       +₦0.10  │
│ Total views across    │  │ Automatically credited│
│ all campaigns         │  │ to your wallet        │
└───────────────────────┘  └───────────────────────┘
   ↑ Ticking up              ↑ Ticking up
   Every 3 seconds           Every 3 seconds
```

---

## 🧪 Testing the System

### Test 1: Create Mock Submission

Run this in Supabase SQL Editor:

```sql
-- Insert a test campaign
INSERT INTO campaigns (
  id,
  brand_id,
  brand_name,
  total_pool,
  remaining_pool,
  cpm_rate,
  status
) VALUES (
  'test-campaign-id',
  'YOUR_USER_ID',  -- Replace with your user ID
  'Test Campaign',
  10000,
  10000,
  20,
  'active'
);

-- Insert a test submission
INSERT INTO campaign_submissions (
  id,
  creator_id,
  campaign_id,
  status,
  submission_link,
  current_views,
  platform
) VALUES (
  'test-submission-id',
  'YOUR_USER_ID',  -- Replace with your user ID
  'test-campaign-id',
  'approved',
  'https://www.tiktok.com/@user/video/123456789',
  1000,
  'tiktok'
);
```

### Test 2: Simulate View Growth

```sql
-- Manually trigger view growth
SELECT * FROM simulate_view_growth('test-submission-id');

-- Check updated views
SELECT current_views, total_earned
FROM campaign_submissions
WHERE id = 'test-submission-id';

-- Should show increased views
```

### Test 3: Update Earnings

```sql
-- Update earnings based on new views
SELECT * FROM update_creator_earnings(
  'test-submission-id',
  1500,  -- New view count (up from 1000)
  20     -- CPM rate
);

-- Should return:
-- views_gained: 500
-- earnings_gained: ₦10.00
-- total_earned: ₦10.00

-- Check creator's total earnings
SELECT total_earned
FROM profiles
WHERE id = 'YOUR_USER_ID';
```

### Test 4: View Tracking History

```sql
-- Check tracking history
SELECT
  views_count,
  earned_amount,
  tracked_at
FROM view_tracking_history
WHERE submission_id = 'test-submission-id'
ORDER BY tracked_at DESC;

-- Should show history of view updates
```

---

## 🔍 Troubleshooting

### Issue: "Function does not exist"
**Solution:** Migration didn't run properly. Re-run Step 1.

### Issue: "Column does not exist"
**Solution:** Check if columns were added:
```sql
\d campaign_submissions
```

### Issue: "No views updating on dashboard"
**Solution:**
1. Check if you have any approved submissions with links
2. Check browser console for errors
3. Verify `trackCreatorSubmissions()` is being called

### Issue: "Numbers not animating"
**Solution:**
1. Check if `LiveViewsCounter` component is rendering
2. Verify `isLive` prop is `true`
3. Check browser console for React errors

### Issue: "Campaign pool not decreasing"
**Solution:**
1. Check `update_creator_earnings` function logic
2. Verify campaign has sufficient remaining_pool
3. Check database logs for errors

---

## 📊 Database Queries to Monitor

### Check All Active Submissions:
```sql
SELECT
  cs.id,
  cs.submission_link,
  cs.current_views,
  cs.total_earned,
  cs.last_synced_at,
  c.brand_name,
  c.cpm_rate
FROM campaign_submissions cs
JOIN campaigns c ON c.id = cs.campaign_id
WHERE cs.status = 'approved'
AND cs.submission_link IS NOT NULL
ORDER BY cs.last_synced_at DESC;
```

### Check Creator Stats:
```sql
SELECT * FROM creator_live_stats
WHERE creator_id = 'YOUR_USER_ID';
```

### Check Tracking History:
```sql
SELECT
  vth.tracked_at,
  vth.views_count,
  vth.earned_amount,
  cs.submission_link
FROM view_tracking_history vth
JOIN campaign_submissions cs ON cs.id = vth.submission_id
WHERE cs.creator_id = 'YOUR_USER_ID'
ORDER BY vth.tracked_at DESC
LIMIT 10;
```

### Check Campaign Pool Status:
```sql
SELECT
  brand_name,
  total_pool,
  remaining_pool,
  (total_pool - remaining_pool) as spent,
  ROUND(((total_pool - remaining_pool) / total_pool) * 100, 2) as utilization_percent
FROM campaigns
WHERE status = 'active'
ORDER BY created_at DESC;
```

---

## 🎨 Customizing the Animation

### Adjust Tick Frequency:

In `components/dashboard/LiveViewsCounter.tsx`:

```typescript
// Current: Every 3 seconds
const interval = setInterval(() => {
  // ...
}, 3000)

// Change to every 5 seconds:
}, 5000)

// Or every 1 second for faster demo:
}, 1000)
```

### Adjust Growth Rate:

In `lib/services/view-tracker.ts`:

```typescript
// Current: 1-10% growth
const minGrowth = Math.max(10, Math.floor(currentViews * 0.01))
const maxGrowth = Math.max(50, Math.floor(currentViews * 0.10))

// Change to 5-15% for faster demo:
const minGrowth = Math.max(10, Math.floor(currentViews * 0.05))
const maxGrowth = Math.max(100, Math.floor(currentViews * 0.15))
```

### Adjust Counter Animation Speed:

```typescript
// In LiveViewsCounter.tsx
initial={{ scale: 1.1, color: '#00FF88' }}
animate={{ scale: 1, color: '#FFFFFF' }}
transition={{ duration: 0.3 }}  // Change to 0.5 for slower, 0.1 for faster
```

---

## 🚀 Production Deployment

### Before Going Live:

1. **Replace Simulation with Real APIs:**
   ```typescript
   // In view-tracker.ts
   // Replace simulateViewScraping() with:
   export async function fetchRealViews(link: string) {
     if (link.includes('tiktok')) {
       return await fetchTikTokViews(link)
     }
     // ... etc
   }
   ```

2. **Add Rate Limiting:**
   - Limit tracking to once per hour per submission
   - Add cooldown period

3. **Set Up Cron Job:**
   ```typescript
   // Instead of on-dashboard-load
   // Use a scheduled worker that runs every 5 minutes
   ```

4. **Enable Monitoring:**
   - Log all tracking events
   - Set up alerts for anomalies
   - Track API usage

5. **Add Error Handling:**
   - Retry failed scrapes
   - Handle API rate limits
   - Fallback mechanisms

---

## ✅ Verification Checklist

After setup, verify:

- [ ] Migration ran successfully
- [ ] New columns exist in campaign_submissions
- [ ] view_tracking_history table exists
- [ ] creator_live_stats view exists
- [ ] update_creator_earnings function works
- [ ] simulate_view_growth function works
- [ ] LiveViewsCounter renders on dashboard
- [ ] View count updates on page load
- [ ] Earnings calculate correctly
- [ ] Numbers animate smoothly
- [ ] Increment indicators float up
- [ ] Console logs show tracking activity
- [ ] Database updates persist
- [ ] Campaign pool decreases
- [ ] Creator total_earned increases

---

## 📞 Need Help?

### Common Console Logs:

**Success:**
```
[Dashboard] Starting view tracking...
[View Tracker] Tracking all submissions for creator: abc-123
[View Tracker] Simulated scraping: { submissionId: 'xyz', oldViews: 1000, newViews: 1045, growth: 45 }
[View Tracker] Earnings updated: { viewsGained: 45, earningsGained: 0.9, totalEarned: 0.9 }
[Dashboard] ✓ View tracking complete: { totalViews: 1045, totalEarnings: 0.9, ... }
```

**Error:**
```
[View Tracker] ✗ Error updating earnings: function update_creator_earnings does not exist
→ Solution: Re-run migration
```

```
[View Tracker] ✗ Error tracking submission: column "submission_link" does not exist
→ Solution: Check if migration ran successfully
```

---

**Status**: 🟢 Ready to Test
**Next Steps**: Run migration → Test dashboard → Verify tracking
