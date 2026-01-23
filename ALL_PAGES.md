# All Available Pages - Flu Creators

## 🏠 Public Pages

### Landing Page
- **URL**: `/` or `http://localhost:3000`
- **Purpose**: Home page with "Get Started" buttons
- **Who**: Anyone (not logged in)

### Login/Authentication
- **URL**: `/auth/login`
- **Purpose**: Phone number authentication with SMS OTP
- **Who**: Anyone (not logged in)
- **Features**:
  - Phone input with country selector
  - SMS verification code
  - Automatic redirect to dashboard after login

---

## 🎬 Creator Pages

### 1. Creator Dashboard
- **URL**: `/dashboard`
- **Who**: Logged-in creators
- **Features**:
  - Wallet balance with withdraw button
  - Total views generated
  - Active submissions count
  - Available campaigns (first 4)
  - My submissions list
  - Quick actions navigation

### 2. Browse All Campaigns
- **URL**: `/campaigns`
- **Who**: Logged-in creators
- **Features**:
  - All active campaigns
  - Campaign details (CPM, pool, brand)
  - "Submit Video" buttons
  - Search/filter options

### 3. Campaign Details
- **URL**: `/campaigns/[id]`
- **Who**: Logged-in creators
- **Features**:
  - Full campaign brief
  - Campaign goal and CPM rate
  - Required hashtags
  - Start/end dates
  - Asset library (logos, hooks)
  - Video submission form

### 4. Withdraw Funds
- **URL**: `/wallet/withdraw`
- **Who**: Logged-in creators
- **Features**:
  - 4-step withdrawal wizard
  - Amount entry with fee calculation
  - Bank selection and verification
  - Confirmation screen
  - Success with transaction reference

### 5. Transaction History
- **URL**: `/wallet/transactions`
- **Who**: Logged-in creators
- **Features**:
  - Summary cards (earned, withdrawn, total transactions)
  - Filter tabs (All/Withdrawals/Earnings)
  - Detailed transaction list
  - Status badges
  - Paystack references

---

## 🚀 Brand Pages

### 1. Create Campaign Wizard
- **URL**: `/brands/create-campaign`
- **Who**: Logged-in users (brands or creators)
- **Features**:
  - Step 1: Goal Selection (Viral Spark, Product Review, Sales Driver)
  - Step 2: Campaign Brief (title, description, hashtags, dates)
  - Step 3: Budgeting (slider, 15% fee calculation, estimated reach)
  - Step 4: Asset Library (drag-and-drop logos/videos)
  - Checkout Summary (Paystack preview)
  - Success page with campaign details

### 2. Campaign Success
- **URL**: `/brands/create-campaign/success?id=[campaignId]`
- **Who**: Brands after creating campaign
- **Features**:
  - Campaign created confirmation
  - Campaign details summary
  - Share campaign link
  - View campaign button

---

## 🛡️ Admin Pages

### Fraud Detection Dashboard
- **URL**: `/admin/fraud-detection`
- **Who**: Admins only
- **Features**:
  - Summary cards (total flagged, critical alerts, active reviews)
  - Recent fraud alerts list
  - Alert type badges
  - Submission details
  - View submission button

---

## 🗺️ Navigation Flow

### For New Users:
```
1. / (Landing) → 2. /auth/login → 3. /dashboard
```

### For Creators:
```
/dashboard
├── /campaigns (browse all)
│   └── /campaigns/[id] (view details & submit)
├── /wallet/withdraw (withdraw funds)
└── /wallet/transactions (view history)
```

### For Brands:
```
/dashboard
└── /brands/create-campaign (create new campaign)
    └── /brands/create-campaign/success (confirmation)
```

### For Admins:
```
/dashboard
└── /admin/fraud-detection (monitor fraud)
```

---

## 🔗 Quick Access Links

### Public:
- [Home](http://localhost:3000/)
- [Login](http://localhost:3000/auth/login)

### Creators (must be logged in):
- [Dashboard](http://localhost:3000/dashboard)
- [Browse Campaigns](http://localhost:3000/campaigns)
- [Withdraw](http://localhost:3000/wallet/withdraw)
- [Transactions](http://localhost:3000/wallet/transactions)

### Brands (must be logged in):
- [Create Campaign](http://localhost:3000/brands/create-campaign)

### Admin (must be logged in as admin):
- [Fraud Detection](http://localhost:3000/admin/fraud-detection)

---

## 📱 Top Navigation Menu

On `/dashboard` page, you'll see:

```
┌─────────────────────────────────────────────────────────────┐
│ Flu Creators  Dashboard  Campaigns  Withdraw  Transactions  │
│                                                               │
│           💰 Withdraw    + Campaign    Sign Out              │
└─────────────────────────────────────────────────────────────┘
```

### Menu Items:
- **Flu Creators** (Logo): Go to `/dashboard`
- **Dashboard**: Go to `/dashboard`
- **Campaigns**: Go to `/campaigns`
- **Withdraw**: Go to `/wallet/withdraw`
- **Transactions**: Go to `/wallet/transactions`
- **💰 Withdraw** (button): Go to `/wallet/withdraw`
- **+ Campaign** (button): Go to `/brands/create-campaign`
- **Sign Out**: Log out and redirect to `/`

---

## 🎯 Most Important Pages for Creators

1. **[/dashboard](/dashboard)** - Your main hub
2. **[/campaigns](/campaigns)** - Find work
3. **[/wallet/withdraw](/wallet/withdraw)** - Get paid
4. **[/wallet/transactions](/wallet/transactions)** - Track money

That's it! Everything else is secondary.

---

## 🚀 Getting Started Checklist

After authentication, you should:

- [x] Visit `/dashboard` to see your profile
- [ ] Browse `/campaigns` to find campaigns
- [ ] Submit a video via `/campaigns/[id]`
- [ ] Wait for approval and views
- [ ] Check `/wallet/transactions` to see earnings
- [ ] Use `/wallet/withdraw` to cash out

---

## 📊 Page Hierarchy

```
/
├── auth/
│   └── login
├── dashboard (Creator home)
├── campaigns/
│   ├── index (All campaigns)
│   └── [id] (Campaign details)
├── wallet/
│   ├── withdraw (Withdrawal wizard)
│   └── transactions (Transaction history)
├── brands/
│   └── create-campaign/
│       ├── index (Wizard)
│       └── success (Confirmation)
└── admin/
    └── fraud-detection (Admin dashboard)
```

---

## 🎬 Want to Test Everything?

### 1. Test Authentication:
```bash
http://localhost:3000/auth/login
```
Enter your phone, get OTP, verify.

### 2. Test Creator Flow:
```bash
http://localhost:3000/dashboard
→ Click "Browse Campaigns"
→ Click "Submit Video" on a campaign
```

### 3. Test Withdrawal:
```bash
http://localhost:3000/wallet/withdraw
→ Enter amount
→ Select bank
→ Verify account
→ Confirm
```

### 4. Test Brand Flow:
```bash
http://localhost:3000/brands/create-campaign
→ Select goal
→ Fill campaign details
→ Set budget
→ Upload assets
→ Create campaign
```

---

## 📖 Documentation

- **Setup Guide**: [README.md](README.md)
- **Creator Guide**: [CREATOR_GUIDE.md](CREATOR_GUIDE.md)
- **Campaign Wizard**: [CAMPAIGN_WIZARD_GUIDE.md](CAMPAIGN_WIZARD_GUIDE.md)
- **Fraud Detection**: [FRAUD_DETECTION_GUIDE.md](FRAUD_DETECTION_GUIDE.md)
- **Paystack Withdrawals**: [PAYSTACK_WITHDRAWALS_GUIDE.md](PAYSTACK_WITHDRAWALS_GUIDE.md)
- **Twilio Setup**: [TWILIO_SETUP_STEPS.md](TWILIO_SETUP_STEPS.md)

---

**You're all set!** 🎉 Start at [/dashboard](http://localhost:3000/dashboard) and explore! 🚀
