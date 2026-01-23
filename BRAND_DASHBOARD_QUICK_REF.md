# Brand Dashboard - Quick Reference

## 🚀 One-Minute Setup

```sql
-- 1. Run migration
-- Copy: migrations/007_add_brand_id_to_campaigns.sql
-- Paste in Supabase SQL Editor → Run

-- 2. Set your role to brand
UPDATE profiles SET role = 'brand' WHERE id = auth.uid();

-- 3. Create test campaign
INSERT INTO campaigns (brand_id, brand_name, total_pool, remaining_pool, cpm_rate, status)
VALUES (auth.uid(), 'Test Campaign', 100000, 75000, 20, 'active');

-- 4. Done! Visit /brands/dashboard
```

---

## 📊 Key Metrics

| Metric | Formula | Example |
|--------|---------|---------|
| **Total Reach** | `SUM(submissions.views_count)` | 125,000 views |
| **Budget Remaining** | `SUM(campaigns.remaining_pool)` | ₦450,000 |
| **Avg CPM** | `(Total Spent / Total Reach) × 1000` | ₦22.40 |

---

## 🔧 Quick Troubleshooting

### Dashboard won't load?
```sql
-- Check your role
SELECT role FROM profiles WHERE id = auth.uid();

-- Should return: 'brand'
```

### No campaigns showing?
```sql
-- Check brand_id column exists
SELECT brand_id FROM campaigns LIMIT 1;

-- If error, run migration 007
```

### Total Reach is 0?
```sql
-- Check submissions
SELECT COUNT(*) FROM submissions
WHERE campaign_id IN (
  SELECT id FROM campaigns WHERE brand_id = auth.uid()
) AND status = 'active';

-- If 0, create test submissions
```

---

## 📁 Key Files

| File | Purpose |
|------|---------|
| `app/brands/dashboard/page.tsx` | Main dashboard component |
| `migrations/007_add_brand_id_to_campaigns.sql` | **Must run!** |
| `lib/auth/role-checker.ts` | Role verification |
| `BRAND_DASHBOARD.md` | Full documentation |
| `BRAND_DASHBOARD_SETUP.md` | Setup guide |

---

## 🎯 Testing Checklist

- [ ] Can login as brand user
- [ ] Dashboard loads (no errors)
- [ ] Total Reach displays
- [ ] Budget Remaining displays
- [ ] Campaign cards show
- [ ] Creator users redirected
- [ ] Console logs show proper flow

---

## 🔗 Quick Links

**Navigate to:**
- Dashboard: `/brands/dashboard`
- Create Campaign: `/brands/create-campaign`
- Review Creators: `/brands/campaigns/[id]/review`

**Related Docs:**
- Full Docs: `BRAND_DASHBOARD.md`
- Setup Guide: `BRAND_DASHBOARD_SETUP.md`
- Summary: `BRAND_DASHBOARD_SUMMARY.md`

---

## 💡 Quick Commands

```sql
-- Get my user ID
SELECT id FROM profiles WHERE id = auth.uid();

-- See my campaigns
SELECT * FROM campaigns WHERE brand_id = auth.uid();

-- See my total reach
SELECT SUM(s.views_count) as total_reach
FROM campaigns c
JOIN submissions s ON s.campaign_id = c.id
WHERE c.brand_id = auth.uid() AND s.status = 'active';

-- See my budget remaining
SELECT SUM(remaining_pool) as budget_remaining
FROM campaigns
WHERE brand_id = auth.uid() AND status = 'active';
```

---

**Need more help?** See `BRAND_DASHBOARD_SETUP.md` for detailed troubleshooting.
