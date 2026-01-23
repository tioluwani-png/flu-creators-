# 🚀 Quick Start Guide

## ⚡ 3-Step Setup

### 1️⃣ Apply Database Migration

**Option A: Using Supabase Dashboard (Recommended)**
1. Open your Supabase project: https://supabase.com/dashboard
2. Go to **SQL Editor**
3. Click **New Query**
4. Copy and paste the entire contents of: `supabase/migrations/005_add_user_roles.sql`
5. Click **Run**
6. You should see: ✅ Success

**Option B: Using Supabase CLI**
```bash
supabase migration up
```

### 2️⃣ Start Development Server

```bash
npm run dev
```

Server will start at: http://localhost:3000

### 3️⃣ Test the Split Journey

Open your browser and follow this flow:

**Test Flow:**
```
1. Go to http://localhost:3000/auth/login
2. Enter phone: +234XXXXXXXXXX
3. Complete verification
4. You'll see ROLE SELECTION page
5. Choose either Creator or Brand
6. You'll be redirected to your dashboard!
```

---

## 🎯 What You'll See

### If You Choose CREATOR:
- Redirected to: `/dashboard`
- See: Naira Pulse wallet card
- See: Progress rings (Views, Pending, Tier)
- See: Quest Cards with CPM badges
- Dark theme with neon green accents

### If You Choose BRAND:
- Redirected to: `/brands/dashboard`
- See: Analytics War Room
- See: Total Reach, Avg CPM, Safety Score
- See: Active campaigns list
- Option to create new campaigns

---

## 🧪 Quick Tests

### Test 1: Role Selection Works
```
✓ New users see role selection page
✓ Selecting Creator → lands on /dashboard
✓ Selecting Brand → lands on /brands/dashboard
```

### Test 2: Middleware Protection
```
✓ Creator accessing /brands/dashboard → redirects to /dashboard
✓ Brand accessing /dashboard → redirects to /brands/dashboard
```

### Test 3: Cyber-Luxe Design
```
✓ All pages have dark background (#0A0A0A)
✓ Neon green (#00FF88) used for money
✓ Purple (#8B5CF6) used for tiers
✓ Glass morphism effects visible
✓ Animated floating orbs in background
```

---

## 🔍 Verify Database Changes

Open Supabase Dashboard → SQL Editor → Run these queries:

**Check if role column exists:**
```sql
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'profiles'
AND column_name = 'role';
```

Expected: `role | user_role`

**Check platform wallet:**
```sql
SELECT * FROM platform_wallet;
```

Expected: One row with balance: 0

**Check your user's role:**
```sql
SELECT id, email, role FROM profiles;
```

Expected: Your user with role = 'creator' or 'brand'

---

## 📂 Files You Can View

### New Pages:
- `app/onboarding/role-select/page.tsx` - Role selection UI
- `app/brands/dashboard/page.tsx` - Brand Analytics War Room
- `middleware.ts` - Role-based routing logic

### New Database:
- `supabase/migrations/005_add_user_roles.sql` - Schema changes

### Documentation:
- `SETUP_SPLIT_JOURNEY.md` - Full setup guide
- `USER_JOURNEY_MAP.md` - Visual flow diagrams
- `QUICK_START.md` - This file!

---

## 🎨 URL Map

| User Type | Dashboard URL | Campaigns URL | Create Campaign |
|-----------|---------------|---------------|-----------------|
| Creator | `/dashboard` | `/campaigns` | ❌ Not allowed |
| Brand | `/brands/dashboard` | `/brands/campaigns` | `/brands/create-campaign` |

---

## 🐛 Common Issues

### Issue: "Middleware not working"
**Fix:** Clear cookies, restart dev server
```bash
# Stop server (Ctrl+C)
# Clear browser cookies for localhost:3000
npm run dev
```

### Issue: "Role selection not showing"
**Fix:** Sign out and sign in again
```
1. Go to /auth/login
2. Clear browser storage (F12 → Application → Clear site data)
3. Sign in with phone again
```

### Issue: "Database error on role selection"
**Fix:** Check if migration ran successfully
```sql
-- Run in Supabase SQL Editor
SELECT EXISTS (
  SELECT 1 FROM information_schema.tables
  WHERE table_name = 'platform_wallet'
);
```
Should return: `true`

---

## ✅ Success Checklist

After setup, you should be able to:

- [ ] See role selection page after login
- [ ] Choose Creator and land on `/dashboard`
- [ ] See Naira Pulse wallet with breathing animation
- [ ] See Quest Cards with neon progress bars
- [ ] Choose Brand and land on `/brands/dashboard`
- [ ] See Analytics War Room with metrics
- [ ] See "Create Campaign" button
- [ ] Get redirected when accessing wrong role's pages
- [ ] See Cyber-Luxe design (dark + neon) everywhere

---

## 🎉 You're Ready!

The split journey is now live! Here's what happens next:

**For Creators:**
1. Browse quests on Quest Board
2. Submit content links
3. Earn Naira per 1000 views
4. Withdraw to bank account

**For Brands:**
1. View analytics dashboard
2. Create new campaigns
3. Set budget and CPM
4. Track performance in real-time

---

## 📞 Need Help?

1. Check browser console for errors (F12)
2. Review `SETUP_SPLIT_JOURNEY.md` for detailed info
3. Check `USER_JOURNEY_MAP.md` for visual flows
4. Verify database with SQL queries above

**All middleware routing is logged in the console!**

---

Made with the Cyber-Luxe design system 🎨✨
