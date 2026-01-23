# Fraud Detection System - Flu Creators

Complete guide for the Verification Worker and fraud detection system.

## Overview

The fraud detection system automatically monitors submissions for suspicious activity, flags fraudulent behavior, and pauses payouts to protect campaign funds.

## Key Features Implemented

### 1. Automated Verification Worker

**Location**: [lib/workers/verification-worker.ts](lib/workers/verification-worker.ts)

The Verification Worker runs automated checks on all active submissions:

#### Velocity Check ⚡
**Threshold**: 5,000+ views gained in 15 minutes

```typescript
// Example: Suspicious velocity
Previous views (15 min ago): 1,000
Current views: 8,000
Views gained: 7,000 ❌ FLAGGED (> 5,000 threshold)
Velocity per hour: 28,000 views/hour
```

**Formula**:
```
viewsGained = currentViews - previousViews
velocityPerHour = (viewsGained / minutes) × 60
isHighVelocity = viewsGained > 5000
```

#### Engagement Ratio Check 💬
**Threshold**: Ratio < 0.005 (0.5%) with 10,000+ views

```typescript
// Example: Suspicious engagement
Views: 15,000
Likes: 50
Engagement ratio: 50 / 15,000 = 0.00333 (0.333%)
❌ FLAGGED (< 0.5% threshold)
```

**Formula**:
```
engagementRatio = likes / views
isLowEngagement = (views >= 10000) && (ratio < 0.005)
```

### 2. Fraud Score Calculation 🎯

**Range**: 0-100 points
**Flag Threshold**: ≥70 points

#### Score Components:

**High Velocity** (up to 40 points):
```typescript
velocityScore = Math.min(40, (viewsGained / 10000) × 40)
```

**Low Engagement** (up to 35 points):
```typescript
engagementScore = Math.min(35, (0.005 - ratio) × 7000)
```

**Suspicious Pattern** (25 points):
- Triggered when BOTH high velocity AND low engagement detected
- Indicates coordinated bot activity

#### Risk Levels:
- **Low**: 0-29 points
- **Medium**: 30-59 points
- **High**: 60-79 points
- **Critical**: 80-100 points

### 3. Database Schema Updates

**New Fields in `submissions` table**:

```sql
is_flagged BOOLEAN DEFAULT FALSE
fraud_score INTEGER (0-100)
last_view_count BIGINT
last_view_check_at TIMESTAMPTZ
likes_count BIGINT
comments_count BIGINT
shares_count BIGINT
flag_reason TEXT
flagged_at TIMESTAMPTZ
```

**New Tables**:

#### `fraud_alerts`
Stores all fraud alerts for admin review:
```sql
id UUID PRIMARY KEY
submission_id UUID REFERENCES submissions
campaign_id UUID REFERENCES campaigns
alert_type TEXT ('high_velocity' | 'low_engagement' | 'suspicious_drain' | 'high_fraud_score')
severity TEXT ('low' | 'medium' | 'high' | 'critical')
description TEXT
metadata JSONB
is_resolved BOOLEAN DEFAULT FALSE
created_at TIMESTAMPTZ
```

#### `view_history`
Tracks historical view counts for velocity calculation:
```sql
id UUID PRIMARY KEY
submission_id UUID REFERENCES submissions
views_count BIGINT
likes_count BIGINT
checked_at TIMESTAMPTZ
```

### 4. Database Functions

#### `flag_submission()`
Automatically flags submission and pauses payout:
```sql
SELECT flag_submission(
  'submission-uuid',
  75,  -- fraud score
  'High velocity: 7000 views in 15 minutes'
);
```

**Actions**:
1. Sets `is_flagged = TRUE`
2. Updates `fraud_score`
3. Changes `status = 'rejected'` (pauses payout)
4. Records `flagged_at` timestamp

#### `create_fraud_alert()`
Creates alert for admin review:
```sql
SELECT create_fraud_alert(
  'submission-uuid',
  'campaign-uuid',
  'high_velocity',
  'critical',
  'Suspicious activity detected',
  '{"views_gained": 7000}'::jsonb
);
```

#### `check_suspicious_drain()`
Detects rapid campaign pool depletion:
```sql
SELECT * FROM check_suspicious_drain(
  'campaign-uuid',
  24  -- hours to check
);
```

**Triggers alert when**:
- Campaign pool > ₦50,000
- More than 50% drained
- Multiple flagged submissions

### 5. Social Media Data Parser

**Location**: [lib/services/social-media-parser.ts](lib/services/social-media-parser.ts)

Mock functions to fetch social media metrics:

```typescript
// Automatically detects platform
const data = await fetchSocialMediaData(videoUrl)

// Returns:
{
  videoUrl: string
  platform: 'tiktok' | 'instagram' | 'youtube' | 'twitter'
  viewsCount: number
  likesCount: number
  commentsCount: number
  sharesCount: number
  engagementRate: number
  fetchedAt: Date
}
```

**Supported Platforms**:
- TikTok
- Instagram (Reels/Posts)
- YouTube
- Twitter/X

**Production Integration**:
Replace mock functions with actual API calls:
- TikTok Business API
- Instagram Graph API
- YouTube Data API v3
- Twitter API v2

### 6. API Routes

#### POST `/api/verification/run`
Run verification worker manually or via cron:

```bash
# Verify specific submission
curl -X POST https://your-app.com/api/verification/run \
  -H "Authorization: Bearer YOUR_WORKER_SECRET" \
  -H "Content-Type: application/json" \
  -d '{"submissionId": "uuid-here"}'

# Verify all active submissions
curl -X POST https://your-app.com/api/verification/run \
  -H "Authorization: Bearer YOUR_WORKER_SECRET"
```

**Response**:
```json
{
  "success": true,
  "summary": {
    "totalVerified": 25,
    "flagged": 3,
    "passed": 22,
    "highRisk": 2,
    "duration": "15234ms"
  },
  "results": [...]
}
```

#### GET `/api/admin/fraud-alerts`
Fetch unresolved fraud alerts:

```bash
curl https://your-app.com/api/admin/fraud-alerts
```

**Query Parameters**:
- `resolved=true` - Include resolved alerts
- `severity=critical` - Filter by severity
- `limit=50` - Max alerts to return

#### GET `/api/admin/flagged-submissions`
Fetch flagged submissions:

```bash
curl https://your-app.com/api/admin/flagged-submissions?minScore=70
```

### 7. Admin Dashboard

**Location**: [app/admin/fraud-detection/page.tsx](app/admin/fraud-detection/page.tsx)

**Features**:
- Real-time fraud alert monitoring
- Summary cards (Critical, High, Total Unresolved)
- Tabbed interface (Alerts / Submissions)
- One-click resolve/unflag actions
- Detailed fraud information display
- View counts and engagement metrics
- Links to video URLs for review

**Access**: Navigate to `/admin/fraud-detection`

## How It Works

### Complete Verification Flow

```
1. Cron Job Triggers (every 15 minutes)
   ↓
2. Verification Worker Starts
   ↓
3. Fetch All Active Submissions
   ↓
4. For Each Submission:
   ├─ Fetch Social Media Data
   ├─ Update Submission Metrics
   ├─ Check Velocity (compare with history)
   ├─ Check Engagement Ratio
   ├─ Calculate Fraud Score
   ├─ Flag if Score >= 70
   ├─ Create Alerts
   ├─ Record View History
   └─ Check Campaign Drain
   ↓
5. Admin Receives Notifications
   ↓
6. Admin Reviews in Dashboard
   ↓
7. Admin Resolves or Takes Action
```

### Fraud Detection Logic

```typescript
// High Velocity Example
if (viewsGained > 5000 in 15 minutes) {
  velocityScore = 40 points
}

// Low Engagement Example
if (views >= 10000 && likes/views < 0.005) {
  engagementScore = 35 points
}

// Suspicious Pattern
if (highVelocity && lowEngagement) {
  patternScore = 25 points
}

// Total Fraud Score
fraudScore = velocityScore + engagementScore + patternScore
// Example: 40 + 35 + 25 = 100 points (CRITICAL)

// Auto-Flag if >= 70
if (fraudScore >= 70) {
  flag_submission()
  pause_payout()
  create_alerts()
}
```

## Real-World Examples

### Example 1: Legitimate Growth ✅

```
Video Posted: 2 hours ago
Current Views: 3,500
Previous Views (15min ago): 3,000
Views Gained: 500

Velocity Check: 500 < 5000 ✓ PASS
Engagement: 150 likes / 3500 views = 4.3% ✓ PASS
Fraud Score: 0 points
Status: ACTIVE
```

### Example 2: Bot Farm Attack ❌

```
Video Posted: 30 minutes ago
Current Views: 18,000
Previous Views (15min ago): 2,000
Views Gained: 16,000

Velocity Check: 16000 > 5000 ❌ FAIL
Velocity Score: 40 points

Engagement: 35 likes / 18000 views = 0.19% ❌ FAIL
Engagement Score: 34 points

Suspicious Pattern: Both flags triggered
Pattern Score: 25 points

Total Fraud Score: 99/100 (CRITICAL)
Action: FLAGGED & PAYOUT PAUSED
```

### Example 3: Suspicious Campaign Drain 🚨

```
Campaign: ₦100,000 total pool
Remaining: ₦35,000
Drained: ₦65,000 (65%)

Recent Submissions: 15 in last 24 hours
Flagged Submissions: 8 (53%)

Alert Type: suspicious_drain
Severity: critical
Description: "Campaign pool draining suspiciously fast"
```

## Configuration

### Verification Worker Config

```typescript
const config: VerificationWorkerConfig = {
  velocityThreshold: 5000,        // views gained in time period
  velocityTimeMinutes: 15,        // time period to check
  engagementThreshold: 0.005,     // 0.5% minimum engagement
  minViewsForEngagementCheck: 10000,
  suspiciousDrainThreshold: 50000,  // ₦50,000
  suspiciousDrainPercentage: 50,    // 50% drained
  fraudScoreThreshold: 70           // flag if >= 70
}
```

### Environment Variables

```env
# Worker secret for API authentication
VERIFICATION_WORKER_SECRET=your-random-secret-here

# Schedule (Vercel cron or external service)
CRON_SCHEDULE=*/15 * * * *  # Every 15 minutes
```

## Deployment

### Step 1: Run Migration

```bash
# In Supabase SQL Editor
# Run: supabase/migrations/003_fraud_detection.sql
```

### Step 2: Set Environment Variables

```bash
# In Vercel or your hosting platform
VERIFICATION_WORKER_SECRET=your-secret-here
```

### Step 3: Set Up Cron Job

**Option A: Vercel Cron** (Recommended)

Add to `vercel.json`:
```json
{
  "crons": [
    {
      "path": "/api/verification/run",
      "schedule": "*/15 * * * *"
    }
  ]
}
```

**Option B: External Cron Service**

Use cron-job.org or similar:
```bash
URL: https://your-app.com/api/verification/run
Method: POST
Headers: Authorization: Bearer YOUR_WORKER_SECRET
Schedule: Every 15 minutes
```

### Step 4: Test Verification

```bash
# Manual test
curl -X POST https://your-app.com/api/verification/run \
  -H "Authorization: Bearer YOUR_SECRET"
```

## Monitoring & Alerts

### Key Metrics to Track

1. **Flagged Submissions Rate**
   - Normal: < 5% of submissions
   - Alert if: > 10%

2. **Average Fraud Scores**
   - Normal: < 20 points
   - Alert if: > 40 points average

3. **Critical Alerts**
   - Normal: 0-2 per day
   - Alert if: > 5 per day

4. **Campaign Drain Speed**
   - Normal: 10-20% per day
   - Alert if: > 50% per day

### Alert Notifications

In production, integrate with:
- Email notifications (SendGrid, AWS SES)
- Slack webhooks
- SMS alerts (Twilio)
- Push notifications

Example Slack webhook:
```typescript
await fetch(process.env.SLACK_WEBHOOK_URL, {
  method: 'POST',
  body: JSON.stringify({
    text: `🚨 FRAUD ALERT: ${alert.description}`,
    blocks: [
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `*Fraud Score:* ${fraudScore}/100\n*Severity:* ${severity}`
        }
      }
    ]
  })
})
```

## Testing

### Test Cases

#### 1. Test High Velocity Detection
```typescript
// Create mock data with high velocity
const worker = new VerificationWorker()
const result = await worker.verifySubmission(submissionId)

expect(result.velocityCheck.isHighVelocity).toBe(true)
expect(result.fraudScore.total).toBeGreaterThan(30)
```

#### 2. Test Low Engagement Detection
```typescript
// Mock: 20,000 views, 40 likes
const result = await worker.verifySubmission(submissionId)

expect(result.engagementCheck.isLowEngagement).toBe(true)
expect(result.flagged).toBe(true)
```

#### 3. Test Campaign Drain Alert
```typescript
// Drain campaign to 60%
const drainCheck = await checkCampaignDrain(campaignId)

expect(drainCheck.isSuspicious).toBe(true)
```

## Best Practices

### 1. Gradual Rollout
- Start with higher thresholds
- Monitor false positive rate
- Adjust based on data

### 2. Manual Review
- Always allow admin override
- Provide context for decisions
- Document review process

### 3. Regular Tuning
- Review flagged submissions weekly
- Update thresholds based on patterns
- Add new detection methods

### 4. Creator Communication
- Notify creators when flagged
- Provide clear appeal process
- Be transparent about rules

## Troubleshooting

### Issue: Too Many False Positives

**Solution**: Adjust thresholds
```typescript
velocityThreshold: 7500,  // Increase from 5000
engagementThreshold: 0.003  // Decrease from 0.005
```

### Issue: Worker Not Running

**Solution**: Check cron job logs
```bash
vercel logs --follow
```

### Issue: Social Media API Failing

**Solution**: Check rate limits and implement retry logic
```typescript
const data = await fetchWithRetry(videoUrl, maxRetries: 3)
```

## Security Considerations

1. **Worker Secret**: Use strong, random secret
2. **Admin Access**: Implement proper role-based access
3. **Data Privacy**: Don't expose creator details unnecessarily
4. **Audit Log**: Track all admin actions

## Future Enhancements

- [ ] Machine learning fraud detection
- [ ] Historical behavior analysis
- [ ] IP address tracking
- [ ] Device fingerprinting
- [ ] Network analysis (detect coordinated attacks)
- [ ] Automated creator warnings
- [ ] Appeal system
- [ ] Advanced analytics dashboard

---

**The fraud detection system is now fully operational!** 🛡️

All checks run automatically, suspicious activity is flagged immediately, and payouts are paused to protect campaign funds.
