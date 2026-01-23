# Deployment Guide for Flu Creators

This guide will help you deploy the Flu Creators application to production.

## Prerequisites

- Vercel account (recommended) or any Next.js hosting platform
- Supabase project (production instance)
- Twilio account with WhatsApp Business API
- YouTube API key (optional, for view verification)
- Domain name (optional)

## Step 1: Prepare Supabase for Production

### 1.1 Create Production Database

1. Log into [Supabase Dashboard](https://supabase.com)
2. Create a new project (or use your existing one)
3. Wait for provisioning to complete

### 1.2 Run Migrations

1. Go to **SQL Editor** in your Supabase dashboard
2. Run `supabase/migrations/001_create_tables.sql`
3. Run `supabase/migrations/002_wallet_functions.sql`
4. Verify tables and functions were created successfully

### 1.3 Configure Authentication

1. Go to **Authentication > Providers**
2. Enable **Phone** provider
3. Configure Twilio settings:
   - Account SID
   - Auth Token
   - Phone Number (WhatsApp enabled)
   - Message Service SID (if using)

### 1.4 Set Up Row Level Security

The migrations already include RLS policies. Verify they're active:

```sql
SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public';
```

All tables should have `rowsecurity = true`.

## Step 2: Deploy to Vercel

### 2.1 Install Vercel CLI

```bash
npm install -g vercel
```

### 2.2 Login to Vercel

```bash
vercel login
```

### 2.3 Deploy

```bash
vercel
```

Follow the prompts:
- Link to existing project or create new one
- Set project name
- Deploy

### 2.4 Configure Environment Variables

In Vercel Dashboard:

1. Go to **Project Settings > Environment Variables**
2. Add the following:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# App
NEXT_PUBLIC_APP_URL=https://your-domain.vercel.app

# Cron Job Security
CRON_SECRET=generate-a-random-secret-here

# YouTube API (Optional)
YOUTUBE_API_KEY=your-youtube-api-key

# TikTok API (Optional)
TIKTOK_API_KEY=your-tiktok-api-key
```

### 2.5 Redeploy

```bash
vercel --prod
```

## Step 3: Set Up Automated View Verification

### Option A: Vercel Cron Jobs

1. Create `vercel.json` in project root:

```json
{
  "crons": [
    {
      "path": "/api/cron/verify-views",
      "schedule": "0 */6 * * *"
    }
  ]
}
```

This runs every 6 hours.

2. Redeploy to activate cron job

### Option B: External Cron Service

Use services like:
- [Cron-job.org](https://cron-job.org)
- [EasyCron](https://www.easycron.com)
- [GitHub Actions](https://github.com/features/actions)

Configure to call:
```
POST https://your-domain.vercel.app/api/cron/verify-views
Authorization: Bearer YOUR_CRON_SECRET
```

### Option C: Supabase Edge Functions

Create a Supabase Edge Function:

```typescript
import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

serve(async (req) => {
  const response = await fetch('https://your-domain.vercel.app/api/cron/verify-views', {
    headers: {
      'Authorization': `Bearer ${Deno.env.get('CRON_SECRET')}`
    }
  })

  const data = await response.json()
  return new Response(JSON.stringify(data), {
    headers: { 'Content-Type': 'application/json' }
  })
})
```

Schedule with `pg_cron` or Supabase Scheduler.

## Step 4: Configure Custom Domain (Optional)

### In Vercel:

1. Go to **Project Settings > Domains**
2. Add your domain
3. Update DNS records as instructed
4. Wait for SSL provisioning

### Update Environment:

```env
NEXT_PUBLIC_APP_URL=https://your-custom-domain.com
```

## Step 5: Set Up Payment Integration

### For Nigerian Market - Flutterwave

1. Sign up at [Flutterwave](https://flutterwave.com)
2. Get API keys
3. Implement withdrawal endpoint:

```typescript
// app/api/wallet/withdraw/route.ts
import { Flutterwave } from 'flutterwave-node-v3'

const flw = new Flutterwave(
  process.env.FLW_PUBLIC_KEY,
  process.env.FLW_SECRET_KEY
)
```

### For Nigerian Market - Paystack

1. Sign up at [Paystack](https://paystack.com)
2. Get API keys
3. Implement similar withdrawal endpoint

## Step 6: Enable Monitoring

### Vercel Analytics

1. Enable in Vercel Dashboard
2. Monitors performance and errors

### Sentry (Recommended)

```bash
npm install @sentry/nextjs
```

Configure in `next.config.js`:

```javascript
const { withSentryConfig } = require('@sentry/nextjs')

module.exports = withSentryConfig(
  nextConfig,
  {
    org: 'your-org',
    project: 'flu-creators',
  }
)
```

### Supabase Monitoring

1. Check **Database > Replication**
2. Set up backups
3. Monitor query performance

## Step 7: Security Checklist

- [ ] Environment variables are set correctly
- [ ] RLS policies are active on all tables
- [ ] Service role key is kept secret
- [ ] CRON_SECRET is strong and unique
- [ ] HTTPS is enforced
- [ ] Rate limiting is configured
- [ ] Input validation is in place
- [ ] SQL injection prevention (using parameterized queries)
- [ ] XSS prevention (React default escaping)

## Step 8: Testing in Production

### Test Authentication Flow

1. Sign up with test phone number
2. Verify WhatsApp OTP works
3. Check profile creation

### Test Campaign Flow

1. Create test campaign
2. Submit video
3. Verify fund locking
4. Manually verify views
5. Check fund release

### Test Wallet Operations

1. Check balance updates
2. Test withdrawal (if implemented)
3. Verify transaction logs

## Step 9: Post-Deployment

### Update README

Update production URL in README.md

### Configure Webhooks

Set up webhooks for:
- Campaign approvals
- View milestones
- Withdrawal requests

### Set Up Support

1. Create support email
2. Add contact information
3. Set up helpdesk (optional)

## Monitoring URLs

After deployment, monitor:

- **Application**: `https://your-domain.vercel.app`
- **API Health**: `https://your-domain.vercel.app/api/health`
- **Cron Job**: `https://your-domain.vercel.app/api/cron/verify-views`
- **Vercel Dashboard**: https://vercel.com/dashboard
- **Supabase Dashboard**: https://supabase.com/dashboard

## Troubleshooting

### Phone Auth Not Working

Check Twilio configuration:
```bash
curl -X GET 'https://api.twilio.com/2010-04-01/Accounts/YOUR_ACCOUNT_SID/Messages.json' \
  -u YOUR_ACCOUNT_SID:YOUR_AUTH_TOKEN
```

### Database Connection Issues

Test connection:
```bash
curl -X GET 'https://your-project.supabase.co/rest/v1/' \
  -H "apikey: YOUR_ANON_KEY"
```

### Cron Job Not Running

Check Vercel logs:
```bash
vercel logs
```

## Scaling Considerations

### Database

- Monitor connection pool usage
- Add read replicas if needed
- Optimize slow queries
- Set up database indexes

### Application

- Enable Vercel Edge Functions for auth
- Use CDN for static assets
- Implement caching strategy
- Consider Redis for sessions

### Costs

Estimated monthly costs:
- Vercel Pro: $20/month (for cron jobs)
- Supabase Pro: $25/month (for production database)
- Twilio WhatsApp: ~$0.005 per message
- Total: ~$50-100/month depending on usage

## Next Steps

1. Set up CI/CD pipeline
2. Add automated tests
3. Implement feature flags
4. Create staging environment
5. Set up database backups
6. Add performance monitoring
7. Implement error tracking
8. Create admin dashboard

## Support

For deployment issues:
- Vercel Support: https://vercel.com/support
- Supabase Support: https://supabase.com/support
- GitHub Issues: [Your repo]

---

Good luck with your deployment! 🚀
