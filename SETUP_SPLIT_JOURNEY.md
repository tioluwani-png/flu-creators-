# Setup Guide: Brand vs Creator Split Journey

## 🎯 What Was Implemented

The platform now has **two distinct user journeys**:
- **Creators** ("The Hustler") - Earn money from views
- **Brands** ("The Strategist") - Launch viral campaigns

## 📋 Steps to Test the Implementation

### Step 1: Run Database Migration

Apply the new migration to add user roles:

```bash
# If using Supabase CLI
supabase migration up

# Or apply the SQL directly in Supabase Dashboard
# Go to SQL Editor and run the contents of:
# supabase/migrations/005_add_user_roles.sql
```

**What this does:**
- Adds `role` column to `profiles` table (enum: 'creator' | 'brand')
- Creates `platform_wallet` table for 15% fee collection
- Creates `brand_analytics` materialized view for performance
- Adds RLS policies for role-based access

### Step 2: Start Development Server

```bash
npm run dev
```

### Step 3: Test the User Journey

#### 🆕 **New User Flow:**

1. **Sign Up / Login**
   - Go to: `http://localhost:3000/auth/login`
   - Enter phone number
   - Complete verification

2. **Role Selection** (NEW!)
   - You'll be redirected to: `/onboarding/role-select`
   - Choose between:
     - 🎬 **Creator** - "The Hustler"
     - 🚀 **Brand** - "The Strategist"
   - Click "Continue as [Role]"

3. **Automatic Redirect:**
   - **If you chose Creator** → `/dashboard` (Quest Feed)
   - **If you chose Brand** → `/brands/dashboard` (Analytics War Room)

#### 👤 **Creator Dashboard** (`/dashboard`)
Features:
- ✅ Naira Pulse wallet card with breathing animation
- ✅ Progress rings (Views, Pending, Tier Progress)
- ✅ Quest Cards with CPM badges
- ✅ Neon progress bars
- ✅ Daily activity feed

#### 🏢 **Brand Dashboard** (`/brands/dashboard`)
Features:
- ✅ **Total Reach Meter** - Views generated across campaigns
- ✅ **Avg CPM** - Cost per 1000 views
- ✅ **Brand Safety Score** - Fraud protection (94.2/100)
- ✅ Active campaigns list with pool utilization
- ✅ Quick "Create Campaign" CTA
- ✅ Creator Leaderboard (placeholder)
- ✅ Asset Performance (placeholder)

### Step 4: Test Role-Based Routing

The middleware automatically handles routing:

**Creator trying to access brand pages:**
```
/brands/dashboard → Redirects to → /dashboard
/brands/campaigns → Redirects to → /dashboard
```

**Brand trying to access creator pages:**
```
/dashboard → Redirects to → /brands/dashboard
/campaigns → Redirects to → /brands/dashboard
```

### Step 5: Test Creating a Campaign (Brand Users)

1. Login as a **Brand** user
2. Go to `/brands/dashboard`
3. Click "+ New Campaign"
4. You'll see the Cyber-Luxe campaign wizard:
   - Step 1: Goal Selection (transformed with glass morphism)
   - Step 2: Campaign Brief
   - Step 3: Budgeting (with 15% platform fee calculation)
   - Step 4: Asset Library
   - Step 5: Checkout

## 🗂️ File Structure

### New Files Created:

```
app/
├── onboarding/
│   └── role-select/
│       └── page.tsx              # Role selection page
├── brands/
│   └── dashboard/
│       └── page.tsx              # Brand Analytics War Room
└── middleware.ts                 # Role-based routing

supabase/
└── migrations/
    └── 005_add_user_roles.sql   # Database schema updates
```

### Modified Files:

```
app/
├── auth/login/page.tsx           # Cyber-Luxe login (already done)
├── dashboard/page.tsx            # Creator dashboard (already done)
├── campaigns/page.tsx            # Quest Board (already done)
├── wallet/withdraw/page.tsx      # Withdrawal wizard (already done)
└── brands/create-campaign/
    └── page.tsx                  # Campaign wizard wrapper

components/
└── campaign-wizard/
    └── GoalSelection.tsx         # Transformed with Cyber-Luxe design
```

## 🎨 Design System Applied

All pages now use the **Cyber-Luxe** design:
- Midnight Glass (#0A0A0A) background
- Electric Naira Green (#00FF88) for money/success
- Creator Purple (#8B5CF6) for tiers/quests
- Glass morphism with backdrop blur
- Neon text effects
- Animated floating backgrounds
- Custom CSS classes (btn-primary, glass, neon-green, etc.)

## 🔒 Security & Permissions

### Database RLS Policies:
- Creators can only see active campaigns
- Brands can only see their own campaigns
- Platform wallet is secured with SECURITY DEFINER functions

### Middleware Protection:
- Automatic role verification on every route
- Server-side checks prevent unauthorized access
- Type-safe role enums throughout

## 💰 Platform Fee Collection

When a brand creates a campaign:

1. **Budget Input**: Brand enters ₦100,000
2. **Platform Fee**: 15% = ₦15,000
3. **Creator Pool**: 85% = ₦85,000
4. **Database Updates**:
   ```sql
   -- Campaign pool = ₦85,000
   -- Platform wallet += ₦15,000
   ```

The `record_platform_fee()` function handles this atomically.

## 🧪 Testing Checklist

- [ ] Create a new account → See role selection page
- [ ] Select "Creator" → Land on `/dashboard`
- [ ] Select "Brand" → Land on `/brands/dashboard`
- [ ] Try accessing `/brands/dashboard` as Creator → Should redirect
- [ ] Try accessing `/dashboard` as Brand → Should redirect
- [ ] Create campaign as Brand → See Cyber-Luxe wizard
- [ ] View Quest Board as Creator → See transformed campaigns
- [ ] Test withdrawal flow → See glass morphism design

## 🐛 Troubleshooting

### Issue: Middleware not redirecting
**Solution**: Clear browser cookies and restart dev server

### Issue: Migration fails
**Solution**: Check if Supabase connection is active. Run migrations in order.

### Issue: Role not set after selection
**Solution**: Check browser console for errors. Verify Supabase RLS policies.

### Issue: Can't see brand dashboard
**Solution**: Ensure you selected "Brand" during onboarding. Check `profiles.role` in database.

## 📊 Database Queries for Testing

Check user roles:
```sql
SELECT id, email, role FROM profiles;
```

Check platform wallet:
```sql
SELECT * FROM platform_wallet;
```

View brand analytics:
```sql
SELECT * FROM brand_analytics;
```

Manually set a user's role:
```sql
UPDATE profiles
SET role = 'brand'
WHERE id = 'user-uuid-here';
```

## 🚀 Next Steps

To complete the implementation:
1. ✅ Run the database migration
2. ✅ Test role selection flow
3. ✅ Verify both dashboards work
4. ⏳ Transform remaining campaign wizard components
5. ⏳ Add creator leaderboard data
6. ⏳ Implement asset performance tracking
7. ⏳ Add daily earnings graph for creators

## 📝 Environment Variables

Make sure you have:
```env
NEXT_PUBLIC_SUPABASE_URL=your-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-key
```

## 🎉 Success Indicators

You'll know it's working when:
- ✅ New users see role selection page
- ✅ Creators see quest feed with neon designs
- ✅ Brands see analytics war room
- ✅ Middleware prevents cross-role access
- ✅ All pages use Cyber-Luxe design system

---

**Need Help?** Check the browser console for detailed error messages. All routing decisions are logged in the middleware.
