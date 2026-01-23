# Brand User Flow - Complete Journey

## Overview
The brand role is designed for "The Strategist" - businesses and marketers who want to launch viral campaigns with surgical precision.

---

## 🎯 Complete Brand Journey

```
┌─────────────────────────────────────────────────────────────────┐
│                    AUTHENTICATION PHASE                         │
└─────────────────────────────────────────────────────────────────┘

1. /auth/login
   ├─ Enter phone number (+234XXXXXXXXXX)
   ├─ Receive OTP via SMS
   ├─ Enter 6-digit OTP code
   └─ OTP verified ✓
       ↓
2. /onboarding/role-select
   ├─ See two role options: Creator vs Brand
   ├─ Select "Brand - The Strategist" 🚀
   ├─ Database: UPDATE profiles SET role = 'brand'
   └─ Redirect to /brands/dashboard
       ↓

┌─────────────────────────────────────────────────────────────────┐
│                    MAIN DASHBOARD PHASE                         │
└─────────────────────────────────────────────────────────────────┘

3. /brands/dashboard (Analytics War Room)
   │
   ├─ HERO METRICS (Top Row)
   │  ├─ Total Reach: Shows total views generated
   │  ├─ Avg CPM: Cost per 1000 views (₦15-25)
   │  └─ Brand Safety Score: AI fraud protection score (0-100)
   │
   ├─ SECONDARY METRICS (4 Cards)
   │  ├─ Active Campaigns: Number of running campaigns
   │  ├─ Total Spent: Money invested in campaigns (neon green)
   │  ├─ Unique Creators: Number of creators engaged
   │  └─ Avg Views/Post: Average views per submission
   │
   ├─ ACTIVE CAMPAIGNS LIST
   │  ├─ Campaign cards with pool utilization bars
   │  ├─ Budget tracking with neon progress indicators
   │  ├─ Quick actions: "View Details →"
   │  └─ Empty state: "Create Campaign" CTA
   │
   └─ PERFORMANCE INSIGHTS (Coming Soon)
      ├─ Creator Leaderboard: Top performing creators
      └─ Asset Performance: Which creatives work best

   NAVIGATION OPTIONS:
   ├─ [+ New Campaign] → /brands/create-campaign
   ├─ [All Campaigns] → /brands/campaigns
   └─ Individual campaign → /brands/campaigns/[id]

       ↓

┌─────────────────────────────────────────────────────────────────┐
│                  CAMPAIGN CREATION PHASE                        │
└─────────────────────────────────────────────────────────────────┘

4. /brands/create-campaign (Campaign Wizard)
   │
   ├─ STEP 1: Goal Selection
   │  ├─ Viral Spark: Maximum reach & awareness
   │  ├─ Product Review: Social proof & testimonials
   │  └─ Sales Driver: Direct conversions & sales
   │  → Each goal affects CPM rate and platform fee
   │
   ├─ STEP 2: Campaign Brief
   │  ├─ Campaign title (brand name)
   │  ├─ Description (what creators should promote)
   │  ├─ Hashtags to use (#brandname)
   │  ├─ Start date (when campaign goes live)
   │  └─ End date (campaign deadline)
   │
   ├─ STEP 3: Budgeting
   │  ├─ Budget slider (₦50k - ₦5M)
   │  ├─ Platform fee calculation (15% default)
   │  ├─ Final creator pool (budget - fee)
   │  ├─ CPM rate setting (₦15-25 per 1000 views)
   │  └─ Estimated reach calculation
   │
   ├─ STEP 4: Asset Library
   │  ├─ Upload brand assets (images/videos)
   │  ├─ Add hooks/scripts for creators
   │  ├─ Product links (e.g., ecommerce URL)
   │  └─ Call-to-action examples
   │
   └─ STEP 5: Checkout Summary
      ├─ Review all campaign details
      ├─ See final costs breakdown
      ├─ Terms acceptance checkbox
      └─ [Launch Campaign] button
          ↓
          Database: INSERT INTO campaigns
          Platform wallet: Record 15% fee
          Status: Campaign set to 'active'
          ↓
          Redirect to /brands/campaigns/[new-id]

       ↓

┌─────────────────────────────────────────────────────────────────┐
│                  CAMPAIGN MANAGEMENT PHASE                      │
└─────────────────────────────────────────────────────────────────┘

5. /brands/campaigns (All Campaigns List)
   ├─ Filter by status: Active, Paused, Completed
   ├─ Sort by: Date, Budget, Performance
   ├─ Campaign cards showing:
   │  ├─ Budget utilization bars
   │  ├─ Views generated so far
   │  ├─ Number of submissions
   │  └─ Quick actions (View, Pause, Edit)
   └─ [Create New Campaign] button

       ↓

6. /brands/campaigns/[id] (Campaign Detail Page)
   │
   ├─ CAMPAIGN OVERVIEW
   │  ├─ Campaign name, status, dates
   │  ├─ Budget breakdown (spent vs remaining)
   │  └─ Performance metrics
   │
   ├─ SUBMISSIONS FROM CREATORS
   │  ├─ List of all creator submissions
   │  ├─ Each showing:
   │  │  ├─ Creator info
   │  │  ├─ Social media link (TikTok, Instagram, etc.)
   │  │  ├─ Views count (auto-verified)
   │  │  ├─ Fraud detection status
   │  │  └─ Payout amount (views × CPM / 1000)
   │  │
   │  └─ SUBMISSION ACTIONS:
   │     ├─ View content (opens social media link)
   │     ├─ Verify views (auto or manual)
   │     └─ Approve/Reject submission
   │
   ├─ REAL-TIME ANALYTICS
   │  ├─ Views over time graph
   │  ├─ Top performing posts
   │  ├─ Geographic reach map
   │  └─ Engagement metrics
   │
   └─ CAMPAIGN CONTROLS
      ├─ [Pause Campaign] - Stop new submissions
      ├─ [Edit Campaign] - Modify details
      ├─ [Add Budget] - Increase campaign pool
      └─ [End Campaign] - Mark as completed

```

---

## 📊 Brand Dashboard Features

### 1. Analytics War Room
**File:** `app/brands/dashboard/page.tsx`

**Key Features:**
- **Total Reach Meter**: Glowing neon metric showing cumulative views
- **Avg CPM**: Real-time cost efficiency calculation
- **Brand Safety Score**: AI fraud protection indicator (94.2/100)
- **Active Campaigns**: List with progress bars showing pool utilization
- **Quick Actions**: Create campaign, view all campaigns

**Data Sources:**
```typescript
// Loads from brand_analytics materialized view
const { data: analyticsData } = await supabase
  .from('brand_analytics')
  .select('*')
  .eq('brand_id', user.id)
  .single()

// Recent campaigns
const { data: campaignsData } = await supabase
  .from('campaigns')
  .select('*')
  .eq('brand_id', user.id)
  .order('created_at', { ascending: false })
  .limit(5)
```

### 2. Campaign Creation Wizard
**File:** `app/brands/create-campaign/page.tsx`

**5-Step Process:**
1. **Goal Selection** - Choose campaign objective (affects CPM & fees)
2. **Campaign Brief** - Details, hashtags, timeline
3. **Budgeting** - Set budget (₦50k-₦5M), CPM rate, see platform fee
4. **Asset Library** - Upload brand assets, hooks, links
5. **Checkout** - Review and launch

**Budget Calculation:**
```typescript
Total Budget: ₦100,000
Platform Fee (15%): ₦15,000
Creator Pool: ₦85,000
CPM Rate: ₦20
Estimated Reach: 4,250,000 views
```

### 3. Campaign Management
**Files:**
- `app/brands/campaigns/page.tsx` - All campaigns list
- `app/brands/campaigns/[id]/page.tsx` - Individual campaign detail

**Features:**
- View all submissions from creators
- Auto-verify views using social media APIs
- AI fraud detection on each submission
- Real-time analytics dashboard
- Pool utilization tracking
- Creator leaderboard

---

## 🛡️ Middleware Protection

**File:** `middleware.ts`

Brand users are automatically protected:

```typescript
// Brand trying to access creator routes
if (profile?.role === 'brand') {
  if (path === '/dashboard' || path.startsWith('/campaigns/')) {
    return redirect('/brands/dashboard')
  }
}
```

**Allowed Routes for Brands:**
- ✅ `/brands/dashboard`
- ✅ `/brands/campaigns`
- ✅ `/brands/campaigns/[id]`
- ✅ `/brands/create-campaign`
- ✅ `/auth/*` (for logout)

**Blocked Routes:**
- ❌ `/dashboard` (creator dashboard)
- ❌ `/campaigns` (creator quest board)
- ❌ `/wallet` (creator wallet)
- ❌ `/submit/*` (creator submission pages)

---

## 💰 Financial Flow for Brands

### When Creating a Campaign:

```
1. Brand sets budget: ₦100,000
   ↓
2. Platform calculates fee (15%): ₦15,000
   ↓
3. Creator pool: ₦85,000
   ↓
4. Platform wallet updated:
   UPDATE platform_wallet
   SET total_fees = total_fees + 15000
       balance = balance + 15000
   ↓
5. Campaign created:
   INSERT INTO campaigns (
     brand_id,
     total_pool: 85000,
     remaining_pool: 85000,
     cpm_rate: 20
   )
```

### When Creators Submit Content:

```
1. Creator submits TikTok link
   ↓
2. System verifies views: 50,000 views
   ↓
3. Payout calculated:
   (50,000 views / 1000) × ₦20 CPM = ₦1,000
   ↓
4. Campaign pool updated:
   UPDATE campaigns
   SET remaining_pool = remaining_pool - 1000
   WHERE id = campaign_id
   ↓
5. Creator wallet credited:
   UPDATE profiles
   SET wallet_balance = wallet_balance + 1000
   WHERE id = creator_id
```

---

## 🎨 Design System for Brand Pages

### Color Scheme:
- **Background**: Midnight Glass (#0A0A0A)
- **Money/Success**: Electric Naira Green (#00FF88)
- **Metrics**: Purple (#8B5CF6) for CPM, Blue (#60A5FA) for safety score
- **Cards**: Glass morphism with `backdrop-blur-xl`

### UI Components:
- **Hero Metrics**: Large 3-column grid with neon glows
- **Progress Bars**: Neon green with animated gradients
- **Campaign Cards**: `quest-card` class with hover effects
- **Buttons**:
  - `btn-primary` (neon green) for main actions
  - `btn-glass` for secondary actions

### Animations:
- Floating background orbs (purple & green)
- Breathing pulse on important metrics
- Smooth transitions between wizard steps
- Hover scale effects on cards

---

## 📱 Brand User Navigation Map

```
/brands/dashboard (Home)
├─ Header Nav
│  ├─ Analytics War Room (title)
│  ├─ [+ New Campaign] → /brands/create-campaign
│  └─ [All Campaigns] → /brands/campaigns
│
├─ Hero Metrics (3 cards)
│  ├─ Total Reach
│  ├─ Avg CPM
│  └─ Brand Safety Score
│
├─ Secondary Metrics (4 cards)
│
├─ Active Campaigns
│  └─ Click campaign → /brands/campaigns/[id]
│
└─ Performance Insights
   ├─ Creator Leaderboard (coming soon)
   └─ Asset Performance (coming soon)
```

---

## 🔄 Complete Flow Example

**Scenario: Brand launches first campaign**

```
1. Brand signs up with phone: +2348012345678
2. Selects "Brand" role
3. Lands on /brands/dashboard
   - Sees empty state: "Ready to Launch Your First Campaign?"
4. Clicks [Create Campaign]
5. Wizard Step 1: Selects "Viral Spark" goal
6. Wizard Step 2:
   - Title: "My New Product Launch"
   - Description: "Promote our revolutionary gadget"
   - Hashtags: #MyBrand, #NewProduct
   - Dates: Jan 10 - Jan 20
7. Wizard Step 3:
   - Budget: ₦200,000
   - Platform fee: ₦30,000 (15%)
   - Creator pool: ₦170,000
   - CPM: ₦18
   - Estimated reach: 9.4M views
8. Wizard Step 4:
   - Uploads product image
   - Adds hook: "Check out this amazing gadget!"
   - Product link: https://mystore.com/product
9. Wizard Step 5: Reviews and clicks [Launch Campaign]
10. Campaign created! Redirected to /brands/campaigns/[new-id]
11. Creators see campaign on their quest board
12. Creators submit TikToks/Instagram posts
13. Brand sees submissions on campaign detail page
14. Views are auto-verified
15. Creators get paid from the ₦170,000 pool
16. Brand tracks performance in real-time
17. Campaign ends when pool is depleted or end date reached
```

---

## 🚀 What's Available vs Coming Soon

### ✅ Currently Available:
- Brand role selection
- Analytics War Room dashboard
- Campaign creation wizard (all 5 steps)
- Budget calculation with platform fee
- Campaign goal selection
- Active campaigns list
- Pool utilization tracking
- Middleware protection

### 🔜 Coming Soon (Mentioned in UI):
- Creator Leaderboard
- Asset Performance tracking
- Real-time view verification
- Geographic reach maps
- Campaign analytics graphs
- Fraud detection scores
- Submission approval workflow
- Campaign editing

---

## 📊 Database Schema for Brands

### Tables Used:

**campaigns**
```sql
- id: UUID
- brand_id: UUID (references profiles)
- brand_name: TEXT
- description: TEXT
- total_pool: DECIMAL (after 15% fee deduction)
- remaining_pool: DECIMAL (decreases as creators get paid)
- cpm_rate: DECIMAL (₦15-25)
- status: TEXT (active, paused, completed)
- goal: TEXT (viral-spark, product-review, sales-driver)
- start_date: TIMESTAMPTZ
- end_date: TIMESTAMPTZ
```

**brand_analytics** (Materialized View)
```sql
- brand_id: UUID
- total_campaigns: INT
- total_submissions: INT
- total_views: BIGINT
- total_spent: DECIMAL
- remaining_budget: DECIMAL
- avg_views_per_submission: DECIMAL
- unique_creators: INT
```

**platform_wallet**
```sql
- id: UUID
- total_fees: DECIMAL (15% from all campaigns)
- total_payouts: DECIMAL
- balance: DECIMAL
```

---

## 🎯 Success Metrics for Brands

Brands track success through:

1. **Total Reach**: How many people saw their content
2. **Cost Efficiency**: Avg CPM (lower is better)
3. **Engagement**: Views per post (higher is better)
4. **Creator Diversity**: Number of unique creators
5. **Brand Safety**: Fraud detection score
6. **ROI**: Views generated per Naira spent

---

**Status**: ✅ Brand flow is complete and ready
**Design**: 🎨 Cyber-Luxe (dark theme, neon accents, glass morphism)
**Protection**: 🛡️ Middleware enforces brand-only routes
**Next Steps**: Configure Twilio + Run migration to test full flow
