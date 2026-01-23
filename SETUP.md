# Quick Setup Guide - Flu Creators

Get your Flu Creators application up and running in under 15 minutes.

## Step 1: Install Node.js (if not installed)

Download and install Node.js 18+ from [nodejs.org](https://nodejs.org)

Verify installation:
```bash
node --version
npm --version
```

## Step 2: Install Dependencies

```bash
npm install
```

This will install all required packages including:
- Next.js 14
- Supabase client libraries
- React Phone Number Input
- Tailwind CSS

## Step 3: Set Up Supabase

### 3.1 Create Supabase Project

1. Go to [supabase.com](https://supabase.com)
2. Click "Start your project"
3. Create a new organization (if needed)
4. Create a new project:
   - Project name: `flu-creators`
   - Database password: (save this securely)
   - Region: Choose closest to Nigeria (e.g., Frankfurt or Singapore)
5. Wait 2-3 minutes for project setup

### 3.2 Get API Keys

1. In Supabase dashboard, go to **Settings > API**
2. Copy these values:
   - Project URL: `https://xxxxx.supabase.co`
   - `anon public` key
   - `service_role` key (keep this secret!)

### 3.3 Create Environment File

Copy the example file:
```bash
copy .env.local.example .env.local
```

Or manually create `.env.local` with:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here
NEXT_PUBLIC_APP_URL=http://localhost:3000
CRON_SECRET=your-random-secret-for-cron
```

### 3.4 Run Database Migrations

1. In Supabase dashboard, go to **SQL Editor**
2. Click **New Query**
3. Open `supabase/migrations/001_create_tables.sql`
4. Copy and paste the entire content
5. Click **Run** (bottom right)
6. Wait for success message
7. Repeat for `supabase/migrations/002_wallet_functions.sql`

Verify tables were created:
- Go to **Table Editor**
- You should see: `profiles`, `campaigns`, `submissions`

### 3.5 (Optional) Add Test Data

1. In SQL Editor, create new query
2. Copy content from `supabase/seed.sql`
3. Run the query
4. This adds 5 sample campaigns

## Step 4: Configure Phone Authentication

### 4.1 Enable Phone Auth in Supabase

1. Go to **Authentication > Providers**
2. Enable **Phone** provider
3. Save settings

### 4.2 Set Up Twilio (for WhatsApp)

**Important**: Twilio is required for phone/WhatsApp authentication.

1. Create account at [twilio.com](https://www.twilio.com/try-twilio)
2. Verify your phone number
3. Get a Twilio phone number with WhatsApp enabled:
   - Go to **Phone Numbers > Manage > Buy a number**
   - Filter by "WhatsApp" capability
   - Purchase number

4. Get API credentials:
   - Go to **Console Dashboard**
   - Copy: Account SID and Auth Token

5. Configure in Supabase:
   - Go back to **Authentication > Providers > Phone**
   - Select "Twilio" as provider
   - Enter:
     - Account SID
     - Auth Token
     - Twilio phone number
   - For WhatsApp: Enter WhatsApp-enabled number
   - Save

### 4.3 Test Phone Auth

Test with your own phone number first (free in Twilio trial mode).

## Step 5: Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

You should see the Flu Creators landing page!

## Step 6: Test the Application

### 6.1 Sign Up

1. Click "Get Started"
2. Enter phone number (format: +234XXXXXXXXXX for Nigeria)
3. Click "Send Verification Code"
4. Check WhatsApp for OTP code
5. Enter code and verify

You're now logged in!

### 6.2 View Dashboard

After signup, you should see:
- Your profile with wallet balance (₦0.00)
- Available campaigns (5 test campaigns if you ran seed.sql)
- Empty submissions list

### 6.3 Submit a Video

1. Click on any campaign
2. Enter a video URL (use any YouTube URL for testing)
3. Adjust estimated views
4. Click "Submit Video"

The system will:
- Create submission with "pending" status
- Lock estimated funds from campaign pool
- Redirect to dashboard

### 6.4 Verify Database

Check in Supabase:

1. Go to **Table Editor > submissions**
2. You should see your submission
3. Note the `locked_funds` value
4. Check **Table Editor > campaigns**
5. The `remaining_pool` should be reduced

## Step 7: Test Wallet Functions

### 7.1 Manually Release Funds

In Supabase SQL Editor:

```sql
-- Get your submission ID
SELECT id, video_url, views_count, total_earned
FROM submissions
WHERE status = 'pending'
LIMIT 1;

-- Approve the submission
UPDATE submissions
SET status = 'active'
WHERE id = 'your-submission-id';

-- Simulate 1000 views
SELECT * FROM release_funds_to_creator(
  'your-submission-id',
  1000
);

-- Check your wallet
SELECT wallet_balance, total_views_generated
FROM profiles
WHERE id = auth.uid();
```

Refresh your dashboard - you should see:
- Increased wallet balance
- Updated view count
- Money added based on CPM rate

## Common Issues

### Issue: "Failed to send verification code"

**Solution**:
- Verify Twilio credentials are correct
- Check Twilio account has sufficient balance
- For WhatsApp: Ensure sender number is WhatsApp-enabled
- Try SMS instead (change `channel: 'sms'` in auth-helpers.ts)

### Issue: "Insufficient funds in campaign pool"

**Solution**:
- Campaign doesn't have enough remaining funds
- Try a campaign with higher `remaining_pool`
- Or lower your estimated views

### Issue: Tables not showing in Supabase

**Solution**:
- Make sure migrations ran successfully
- Check for SQL errors in query results
- Try running migrations again
- Contact Supabase support if persists

### Issue: RLS policies blocking access

**Solution**:
- Ensure you're logged in (check dashboard auth status)
- Verify RLS policies exist: `SELECT * FROM pg_policies;`
- Check user ID matches profile ID

### Issue: Module not found errors

**Solution**:
```bash
rm -rf node_modules package-lock.json
npm install
```

## Next Steps

### 1. Customize Branding
- Update colors in [tailwind.config.ts](tailwind.config.ts)
- Replace "Flu Creators" with your brand name
- Add logo images

### 2. Add YouTube Integration
- Get YouTube API key from [Google Console](https://console.cloud.google.com)
- Add to `.env.local`: `YOUTUBE_API_KEY=your-key`
- Test view tracking with real videos

### 3. Set Up Payment Gateway
- For Nigerian market: Flutterwave or Paystack
- Create withdrawal functionality
- Add KYC verification

### 4. Deploy to Production
- Follow [DEPLOYMENT.md](DEPLOYMENT.md)
- Deploy to Vercel
- Set up custom domain
- Configure production Supabase

### 5. Add Features
- Email notifications
- Push notifications
- Admin dashboard
- Analytics dashboard
- Mobile app (React Native)

## Development Tips

### Hot Reload
- Code changes auto-reload
- Database schema changes require page refresh
- Auth changes require logout/login

### Debugging
- Check browser console for errors
- Check Supabase logs: **Logs > Query Logs**
- Use `console.log()` liberally
- Enable verbose logging

### Database Changes
- Always use migrations (create new .sql files)
- Test locally before production
- Backup before major changes

### Testing
- Test with multiple users
- Test edge cases (0 views, max pool)
- Test error scenarios
- Test on mobile devices

## Useful Commands

```bash
# Development
npm run dev                 # Start dev server
npm run build              # Build for production
npm run start              # Start production server
npm run lint               # Run ESLint

# Supabase (if CLI installed)
supabase start            # Start local Supabase
supabase db reset         # Reset local database
supabase db push          # Push migrations
supabase gen types typescript # Generate types

# Vercel
vercel                    # Deploy to preview
vercel --prod            # Deploy to production
vercel logs              # View deployment logs
```

## Project Structure

```
flu-creators/
├── app/                    # Next.js app directory
│   ├── api/               # API routes
│   ├── auth/              # Auth pages
│   ├── campaigns/         # Campaign pages
│   ├── dashboard/         # Dashboard page
│   └── page.tsx           # Home page
├── lib/                   # Utilities
│   ├── auth/              # Auth helpers
│   ├── services/          # Business logic
│   └── supabase/          # Supabase client
├── supabase/              # Database
│   ├── migrations/        # SQL migrations
│   └── seed.sql          # Test data
├── .env.local            # Environment variables
└── README.md             # Documentation
```

## Support Resources

- **Documentation**: [README.md](README.md)
- **Deployment**: [DEPLOYMENT.md](DEPLOYMENT.md)
- **Supabase Docs**: https://supabase.com/docs
- **Next.js Docs**: https://nextjs.org/docs
- **Twilio Docs**: https://www.twilio.com/docs

## Need Help?

If you're stuck:
1. Check this guide again
2. Review error messages carefully
3. Check Supabase logs
4. Search the issue online
5. Check GitHub issues (if available)

---

Happy coding! 🚀 Build something amazing for Nigerian creators!
