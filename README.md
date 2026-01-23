# Flu Creators

A full-stack Next.js application for connecting content creators with brands. Creators earn money based on verified views, with secure wallet management and automatic fund locking/releasing.

## Features

- **WhatsApp/Phone Authentication** - Optimized for Nigerian market with Supabase Auth
- **Secure Wallet System** - Automatic fund locking when videos are submitted and releasing as views are verified
- **Campaign Management** - Brands can create campaigns with CPM-based pricing
- **Creator Dashboard** - Track earnings, views, and submissions in real-time
- **Tier System** - Bronze to Diamond tiers based on total views generated
- **Real-time View Tracking** - Earnings updated as views are verified

## Tech Stack

- **Frontend**: Next.js 14 (App Router), React, TypeScript, Tailwind CSS
- **Backend**: Supabase (PostgreSQL, Auth, Row-Level Security)
- **Authentication**: Supabase Auth with Phone/WhatsApp OTP
- **Styling**: Tailwind CSS

## Prerequisites

Before you begin, ensure you have:
- Node.js 18+ installed
- A Supabase account ([signup here](https://supabase.com))
- Basic knowledge of Next.js and React

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Set Up Supabase

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to **Project Settings > API** to get your credentials
3. Copy `.env.local.example` to `.env.local`:

```bash
cp .env.local.example .env.local
```

4. Fill in your Supabase credentials in `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=your-project-url.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

### 3. Run Database Migrations

In your Supabase dashboard:

1. Go to **SQL Editor**
2. Create a new query
3. Copy and paste the contents of `supabase/migrations/001_create_tables.sql`
4. Click **Run**
5. Repeat for `supabase/migrations/002_wallet_functions.sql`

Alternatively, if you have the Supabase CLI installed:

```bash
supabase db push
```

### 4. Configure Phone Authentication ⚠️ REQUIRED

**CRITICAL**: You'll get "unsupported phone provider" error without this setup!

Supabase requires connecting a third-party SMS provider (Twilio). This takes 10 minutes:

📘 **Quick Visual Guide**: [TWILIO_SETUP_STEPS.md](TWILIO_SETUP_STEPS.md) (Step-by-step with screenshots)

📘 **Detailed Guide**: [WHATSAPP_AUTH_SETUP.md](WHATSAPP_AUTH_SETUP.md) (All options explained)

🚨 **Getting the error now?**: [FIX_UNSUPPORTED_PROVIDER.md](FIX_UNSUPPORTED_PROVIDER.md) (Immediate fix)

**Quick Setup (10 minutes):**
1. Sign up for [Twilio](https://www.twilio.com/try-twilio) - Get $15 free credit
2. Copy Account SID + Auth Token from Twilio Console
3. In Supabase: **Authentication → Providers → Phone** (toggle ON)
4. Select **Twilio Verify** and paste credentials
5. Click **Save** and test!

**For Nigerian Market:**
- Start with SMS for testing (works immediately)
- WhatsApp is 5-10x cheaper (₦2-5 vs ₦15-30 per message)
- Switch to WhatsApp later using the detailed guide

### 5. Run the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🚀 Using the Platform

### For Creators:

After authentication, you'll be at `/dashboard` - your creator hub!

📖 **Complete Creator Guide**: [CREATOR_GUIDE.md](CREATOR_GUIDE.md)

**Quick Start:**
1. **Dashboard** (`/dashboard`) - View wallet, stats, and submissions
2. **Browse Campaigns** (`/campaigns`) - Find campaigns to join
3. **Submit Videos** (`/campaigns/[id]`) - Submit content for approval
4. **Withdraw** (`/wallet/withdraw`) - Cash out to your bank
5. **Track History** (`/wallet/transactions`) - View all transactions

### For Brands:

**Create Campaign** (`/brands/create-campaign`) - 5-step wizard:
1. Select Goal (Viral Spark, Product Review, Sales Driver)
2. Campaign Brief (title, description, hashtags, dates)
3. Budgeting (slider with 15% fee calculation)
4. Asset Library (upload logos/videos)
5. Checkout Summary (Paystack preview)

📖 **Campaign Creation Guide**: [CAMPAIGN_WIZARD_GUIDE.md](CAMPAIGN_WIZARD_GUIDE.md)

### All Available Pages:

📄 **Complete Page List**: [ALL_PAGES.md](ALL_PAGES.md)

**Public:**
- `/` - Landing page
- `/auth/login` - Phone authentication

**Creator:**
- `/dashboard` - Main dashboard
- `/campaigns` - Browse all campaigns
- `/campaigns/[id]` - Campaign details & submit
- `/wallet/withdraw` - Withdrawal wizard
- `/wallet/transactions` - Transaction history

**Brand:**
- `/brands/create-campaign` - Create campaign wizard
- `/brands/create-campaign/success` - Confirmation page

**Admin:**
- `/admin/fraud-detection` - Fraud monitoring dashboard

---

## Database Schema

### Tables

#### `profiles`
- `id` (UUID, FK to auth.users)
- `username` (TEXT)
- `bio` (TEXT)
- `wallet_balance` (DECIMAL)
- `tier_level` (TEXT) - bronze, silver, gold, platinum, diamond
- `total_views_generated` (BIGINT)

#### `campaigns`
- `id` (UUID)
- `brand_name` (TEXT)
- `total_pool` (DECIMAL) - Total funds allocated
- `remaining_pool` (DECIMAL) - Funds still available
- `cpm_rate` (DECIMAL) - Cost per 1000 views
- `assets_json` (JSONB) - Brand assets and guidelines
- `status` (TEXT) - active, paused, completed

#### `submissions`
- `id` (UUID)
- `creator_id` (UUID, FK to profiles)
- `campaign_id` (UUID, FK to campaigns)
- `video_url` (TEXT)
- `status` (TEXT) - pending, active, rejected
- `views_count` (BIGINT)
- `total_earned` (DECIMAL)
- `locked_funds` (DECIMAL)

### Key Database Functions

#### `lock_campaign_funds(campaign_id, submission_id, amount)`
Securely locks funds from a campaign when a video is submitted.

```sql
SELECT lock_campaign_funds(
  'campaign-uuid',
  'submission-uuid',
  50.00
);
```

#### `release_funds_to_creator(submission_id, views_added)`
Releases funds to creator wallet as views are verified.

```sql
SELECT * FROM release_funds_to_creator(
  'submission-uuid',
  1000  -- number of new views
);
```

#### `calculate_potential_earnings(campaign_id, estimated_views)`
Calculates potential earnings for a submission.

```sql
SELECT calculate_potential_earnings(
  'campaign-uuid',
  5000  -- estimated views
);
```

#### `withdraw_from_wallet(user_id, amount)`
Processes withdrawal from creator wallet.

```sql
SELECT withdraw_from_wallet(
  'user-uuid',
  100.00
);
```

## Application Flow

### For Creators

1. **Sign Up** - Phone/WhatsApp verification
2. **Browse Campaigns** - View active campaigns with CPM rates
3. **Submit Video** - Upload video URL for campaign
4. **Funds Locked** - Campaign funds locked based on estimated views
5. **Earn Money** - Funds released to wallet as views are verified
6. **Tier Progression** - Unlock higher tiers (Bronze → Diamond) based on total views

### For Brands

1. Create campaign with budget and CPM rate
2. Review creator submissions
3. Approve/reject videos
4. Funds automatically managed by the system

## Wallet Logic

The wallet system ensures secure fund management:

1. **Fund Locking**: When a creator submits a video, estimated earnings are locked from the campaign pool
2. **View Verification**: As views are verified (integrated with platform APIs), funds are released
3. **Automatic Transfer**: Released funds automatically added to creator wallet
4. **Tier Updates**: Creator tier automatically updated based on total views

## Security Features

- Row-Level Security (RLS) policies on all tables
- Creators can only view/edit their own data
- Secure database functions with SECURITY DEFINER
- Transaction-safe fund locking and releasing
- Input validation and sanitization

## Deployment

### Deploy to Vercel

```bash
npm install -g vercel
vercel
```

Add environment variables in Vercel dashboard.

### Deploy Supabase

Your Supabase project is already hosted. For production:

1. Ensure all migrations are run
2. Configure production auth providers
3. Set up database backups
4. Monitor usage and scaling

## API Integration (Future)

To integrate view tracking from platforms:

1. **YouTube**: Use YouTube Data API v3
2. **TikTok**: Use TikTok for Developers API
3. **Instagram**: Use Instagram Graph API

Create a cron job or webhook to periodically fetch view counts and call `release_funds_to_creator()`.

## Tier System

| Tier | Total Views Required | Benefits |
|------|---------------------|----------|
| Bronze | 0 - 99,999 | Standard access |
| Silver | 100,000 - 999,999 | Priority support |
| Gold | 1,000,000 - 4,999,999 | Higher CPM rates |
| Platinum | 5,000,000 - 9,999,999 | Exclusive campaigns |
| Diamond | 10,000,000+ | VIP treatment |

## Troubleshooting

### Phone Auth Not Working
- Check Twilio configuration
- Verify phone provider is enabled in Supabase
- Ensure you're using correct country code format (+234...)

### Database Functions Failing
- Verify migrations ran successfully
- Check function permissions with `GRANT EXECUTE`
- Review error logs in Supabase dashboard

### RLS Policies Blocking Access
- Ensure user is authenticated
- Verify JWT token is valid
- Check policy conditions match your use case

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## License

MIT License - feel free to use this project for your own purposes.

## Support

For issues or questions:
- Check existing issues
- Review Supabase documentation
- Test with minimal reproduction case

## Next Steps

1. **Integrate Payment Gateway**: Add withdrawal functionality with Flutterwave or Paystack
2. **View Verification**: Connect to social media APIs for automatic view tracking
3. **Brand Dashboard**: Create comprehensive brand management interface
4. **Analytics**: Add detailed earnings and view analytics
5. **Notifications**: Implement push notifications for new campaigns and earnings
6. **Mobile App**: Build React Native mobile application

---

Built with ❤️ for Nigerian content creators
