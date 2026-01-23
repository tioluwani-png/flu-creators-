# User Journey Map: Brand vs Creator

## 🎭 Complete User Flow Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                    NEW USER ARRIVES                          │
│                 /auth/login (Phone Auth)                     │
└─────────────────────┬───────────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────────┐
│              ROLE SELECTION PAGE                             │
│           /onboarding/role-select                            │
│                                                               │
│  ┌──────────────────┐          ┌──────────────────┐         │
│  │  🎬 Creator      │          │  🚀 Brand        │         │
│  │  "The Hustler"   │          │  "The Strategist"│         │
│  │                  │          │                  │         │
│  │  • Earn ₦15-25   │          │  • Analytics     │         │
│  │  • Instant pay   │          │  • AI fraud      │         │
│  │  • Tier unlocks  │          │  • Verified views│         │
│  │  • Zero costs    │          │  • ₦50k-₦5M      │         │
│  └────────┬─────────┘          └────────┬─────────┘         │
│           │                             │                    │
└───────────┼─────────────────────────────┼────────────────────┘
            │                             │
            │                             │
            ▼                             ▼
┌───────────────────────┐    ┌────────────────────────────────┐
│   CREATOR JOURNEY     │    │      BRAND JOURNEY             │
│   /dashboard          │    │   /brands/dashboard            │
└───────────────────────┘    └────────────────────────────────┘
```

## 👤 Creator Journey ("The Hustler")

### Dashboard: `/dashboard`
```
┌─────────────────────────────────────────────────────┐
│ 🎯 Hustle Center                    [Admin] [Logout]│
├─────────────────────────────────────────────────────┤
│                                                      │
│  ┌────────────────────────────────────────────┐    │
│  │  💰 Naira Pulse Wallet                     │    │
│  │  ₦47,250 [breathing glow animation]        │    │
│  │  [Click to hide] [Withdraw →]              │    │
│  └────────────────────────────────────────────┘    │
│                                                      │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐          │
│  │ Views    │  │ Pending  │  │ Tier     │          │
│  │ 12.5K    │  │ ₦5,680   │  │ Silver   │          │
│  │ [Ring]   │  │ [Ring]   │  │ [Ring]   │          │
│  └──────────┘  └──────────┘  └──────────┘          │
│                                                      │
│  🎮 Active Quests                                   │
│  ┌────────────────────────────────────────────┐    │
│  │ [₦15/1K CPM]                               │    │
│  │ Nike Sports Campaign                        │    │
│  │ ██████░░░░ 60% pool claimed                │    │
│  │ [Accept Quest →]                           │    │
│  └────────────────────────────────────────────┘    │
│                                                      │
└─────────────────────────────────────────────────────┘
```

### Quest Discovery: `/campaigns`
```
┌─────────────────────────────────────────────────────┐
│ 🎯 Quest Board                    [← Back]          │
├─────────────────────────────────────────────────────┤
│ Available Quests                                     │
│ 12 active campaigns ready for creators              │
│                                                      │
│ [Quest Card 1] [Quest Card 2] [Quest Card 3]        │
│ [Quest Card 4] [Quest Card 5] [Quest Card 6]        │
└─────────────────────────────────────────────────────┘
```

### Withdrawal: `/wallet/withdraw`
```
Step 1: Amount → Step 2: Bank → Step 3: Confirm → Step 4: Success
  [Glass]        [Glass]          [Glass]           [Confetti]
```

## 🏢 Brand Journey ("The Strategist")

### Analytics War Room: `/brands/dashboard`
```
┌─────────────────────────────────────────────────────────┐
│ 📊 Analytics War Room    [+ New Campaign] [All Campaigns]│
├─────────────────────────────────────────────────────────┤
│                                                          │
│ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐     │
│ │ Total Reach  │ │ Avg CPM      │ │ Safety Score │     │
│ │ 2,450,000    │ │ ₦18.50       │ │ 94.2/100     │     │
│ │ [Neon glow]  │ │ [Purple]     │ │ [Blue]       │     │
│ └──────────────┘ └──────────────┘ └──────────────┘     │
│                                                          │
│ ┌────────┐ ┌────────┐ ┌────────┐ ┌────────┐           │
│ │Active: │ │Spent:  │ │Creators│ │Avg/Post│           │
│ │   5    │ │₦250K   │ │   42   │ │ 2,450  │           │
│ └────────┘ └────────┘ └────────┘ └────────┘           │
│                                                          │
│ 🚀 Active Campaigns                                     │
│ ┌──────────────────────────────────────────────┐       │
│ │ Nike Sports Campaign           [Active]       │       │
│ │ Budget: ₦100,000                              │       │
│ │ ██████████░░ 85% utilized                    │       │
│ │ CPM: ₦15 | Remaining: ₦15,000                │       │
│ │                            [View Details →]   │       │
│ └──────────────────────────────────────────────┘       │
│                                                          │
│ ┌─────────────────┐ ┌─────────────────┐               │
│ │ Creator         │ │ Asset           │               │
│ │ Leaderboard     │ │ Performance     │               │
│ │ [Coming soon]   │ │ [Coming soon]   │               │
│ └─────────────────┘ └─────────────────┘               │
└─────────────────────────────────────────────────────────┘
```

### Campaign Creation: `/brands/create-campaign`
```
┌─────────────────────────────────────────────────────────┐
│ 🎨 Create Campaign                           [Cancel]   │
├─────────────────────────────────────────────────────────┤
│ Progress: [✓] → [2] → [3] → [4] → [5]                  │
│                                                          │
│ Step 1: Goal Selection                                  │
│ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐    │
│ │ 🎯 Viral     │ │ 📱 Product   │ │ 💰 Sales     │    │
│ │    Spark     │ │    Review    │ │    Driver    │    │
│ │ ₦15/1K CPM   │ │ ₦20/1K CPM   │ │ ₦25/1K CPM   │    │
│ └──────────────┘ └──────────────┘ └──────────────┘    │
│                                                          │
│                           [Back] [Next Step →]          │
└─────────────────────────────────────────────────────────┘
```

## 🔒 Middleware Protection

```
User Requests URL
        ↓
   ┌────────────┐
   │ Middleware │
   │  Checks    │
   └────┬───────┘
        │
        ├─── Is authenticated? ──[NO]──→ Redirect to /auth/login
        │                        [YES]
        ↓
        ├─── Has role set? ─────[NO]──→ Redirect to /onboarding/role-select
        │                        [YES]
        ↓
        ├─── Role = 'creator' AND URL starts with /brands/?
        │    [YES] → Redirect to /dashboard
        │    [NO] → Continue
        │
        ├─── Role = 'brand' AND URL = /dashboard or /campaigns/?
        │    [YES] → Redirect to /brands/dashboard
        │    [NO] → Continue
        │
        ↓
   Allow Access
```

## 💾 Database Schema

```
profiles
├── id (UUID)
├── email (TEXT)
├── phone (TEXT)
├── wallet_balance (DECIMAL)
├── total_views (INTEGER)
├── tier (TEXT)
└── role (user_role ENUM) ← NEW!
    ├── 'creator'
    └── 'brand'

platform_wallet ← NEW!
├── id (UUID)
├── total_fees (DECIMAL)      ← 15% from campaigns
├── total_payouts (DECIMAL)
└── balance (DECIMAL)

brand_analytics ← NEW! (Materialized View)
├── brand_id (UUID)
├── total_campaigns (INTEGER)
├── total_submissions (INTEGER)
├── total_views (INTEGER)
├── total_spent (DECIMAL)
├── remaining_budget (DECIMAL)
├── avg_views_per_submission (DECIMAL)
└── unique_creators (INTEGER)
```

## 🎨 Cyber-Luxe Design Elements

**Colors:**
```
Midnight Glass:  #0A0A0A (background)
Electric Naira:  #00FF88 (money/success)
Creator Purple:  #8B5CF6 (tiers/quests)
Glass Surface:   bg-white/5 with backdrop-blur-xl
```

**Components:**
```
.glass               → Glassmorphism container
.neon-green          → Electric naira green text with glow
.neon-purple         → Creator purple text with glow
.btn-primary         → Green gradient button
.btn-secondary       → Purple gradient button
.btn-glass           → Glass morphism button
.wallet-pulse        → Breathing glow animation
.naira-pulse         → Naira amount with glow
.progress-neon       → Neon green progress bar
.quest-card          → 16:9 campaign card
.cpm-badge           → Floating CPM indicator
.receipt-card        → Success screen styling
```

## 🔄 Transaction Flow

### Creator Submits Content:
```
1. Creator posts video with campaign hashtag
2. Pastes link in submission form
3. AI Watcher validates:
   ├─ Hashtags present? ✓
   ├─ View velocity normal? ✓
   └─ Bot detection passed? ✓
4. Views counted → Earnings calculated
5. Money moves: campaign_pool → creator pending_balance
6. After 24h verification → pending → wallet_balance
```

### Brand Creates Campaign:
```
1. Brand enters budget: ₦100,000
2. System calculates:
   ├─ Platform fee (15%): ₦15,000
   ├─ Creator pool (85%): ₦85,000
   └─ Estimated reach: 5,666 creators @ ₦15 CPM
3. Transaction executes:
   ├─ campaign.total_pool = ₦85,000
   ├─ campaign.remaining_pool = ₦85,000
   └─ platform_wallet.balance += ₦15,000
4. Campaign goes live on Quest Board
```

## 📱 Responsive Breakpoints

```
Mobile  (< 768px):  Single column layout
Tablet  (768-1024): Two column grid
Desktop (> 1024px): Three column grid + sidebars
```

---

This journey map shows the complete split between **Creator** and **Brand** experiences with all the Cyber-Luxe design elements applied! 🚀
