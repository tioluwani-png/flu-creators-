# Admin Access - Fraud Detection Dashboard

## 🛡️ How to Access the Admin Panel

### Option 1: Top Navigation Menu
From any page after login:
1. Look at the top navigation bar
2. Click **"🛡️ Admin"** next to "Transactions"

### Option 2: Dashboard Quick Access
From the main dashboard (`/dashboard`):
1. Scroll to the profile stats section
2. Look for the **red/orange "Admin Panel"** card below your wallet stats
3. Click **"View Fraud Dashboard →"**

### Direct URL
Simply navigate to: **`/admin/fraud-detection`**

---

## 🎯 What You'll See

### Fraud Detection Dashboard (`/admin/fraud-detection`)

**Summary Cards:**
- **Total Unresolved Alerts**: Alerts awaiting review
- **Critical Severity**: High-priority fraud cases
- **High Severity**: Important but not urgent
- **Total Flagged Submissions**: Videos marked as suspicious
- **High Risk Submissions**: Fraud score ≥ 70

**Two Tabs:**

#### 1. Alerts Tab
Shows all fraud alerts with:
- Alert type (high_velocity, low_engagement, suspicious_drain, high_fraud_score)
- Severity badges (Critical, High, Medium, Low)
- Campaign and creator information
- Timestamp
- Resolution status
- Description and metadata

#### 2. Flagged Submissions Tab
Shows all flagged submissions with:
- Creator username
- Campaign name
- Video URL
- Views and likes count
- Fraud score (0-100)
- Flag reason
- Flagged date
- Actions (View, Resolve)

---

## 🚨 Understanding Fraud Alerts

### Alert Types:

**High Velocity** 🚀
- **Trigger**: 5000+ views gained in 15 minutes
- **Why**: Indicates potential bot activity
- **Severity**: Usually High or Critical

**Low Engagement** 💔
- **Trigger**: Less than 0.5% engagement (likes/views < 0.005) with 10k+ views
- **Why**: Real views generate natural engagement
- **Severity**: Medium to High

**Suspicious Drain** 💸
- **Trigger**: High-value campaign pool (>₦50k) draining too fast
- **Why**: Could indicate coordinated fraud
- **Severity**: Critical

**High Fraud Score** 🎯
- **Trigger**: Combined fraud score ≥ 70
- **Why**: Multiple red flags detected
- **Severity**: High to Critical

### Severity Levels:

| Level | Score Range | Color | Action |
|-------|------------|-------|--------|
| 🔴 **Critical** | 90-100 | Red | Immediate review required |
| 🟠 **High** | 70-89 | Orange | Review within 24 hours |
| 🟡 **Medium** | 40-69 | Yellow | Review within 3 days |
| 🟢 **Low** | 0-39 | Green | Monitor only |

---

## 🔍 What Happens When Flagged

When a submission is flagged:

1. **Status Changes**: Submission marked as `is_flagged = true`
2. **Withdrawals Blocked**: Creator cannot withdraw funds
3. **Earnings Held**: New view earnings are paused
4. **Alert Created**: Admin notified via fraud_alerts table
5. **Fraud Score Calculated**: 0-100 based on multiple factors

### Fraud Score Calculation:

```
High Velocity: +40 points
Low Engagement: +35 points
Both Combined: +25 bonus points
Maximum Score: 100 points
```

**Risk Levels:**
- **0-39**: Low Risk (Monitor)
- **40-69**: Medium Risk (Review)
- **70-89**: High Risk (Block withdrawals)
- **90-100**: Critical Risk (Immediate action)

---

## 🛠️ Admin Actions

### What You Can Do:

**View Submission Details:**
- Click "View Submission" to see full details
- Check video URL, view history, engagement
- Review campaign requirements

**Resolve Alerts:**
- Mark false positives as resolved
- Document resolution reason
- Unblock legitimate creators

**Monitor Trends:**
- Track fraud patterns
- Identify repeat offenders
- Spot coordinated attacks

### What You CANNOT Do (Yet):

These features need to be implemented:
- Ban users permanently
- Refund campaign pools
- Edit fraud scores manually
- Export fraud reports
- Send notifications to creators

---

## 📊 Using the Dashboard

### Daily Workflow:

1. **Check Summary Cards**: See if any critical alerts
2. **Review Alerts Tab**: Start with Critical severity
3. **Investigate**: Click "View Submission" for details
4. **Verify**: Check if fraud is legitimate or false positive
5. **Resolve**: Mark alerts as resolved when done
6. **Monitor**: Check Flagged Submissions tab for patterns

### Best Practices:

✅ **Review critical alerts daily**
✅ **Document resolution reasons**
✅ **Look for patterns (same creator, same campaign)**
✅ **Verify engagement ratios manually**
✅ **Check video content quality**

❌ **Don't ignore medium/low alerts**
❌ **Don't flag without investigation**
❌ **Don't resolve without documenting**

---

## 🔒 Security Note

**Current Access**: All logged-in users can access admin panel

**For Production**: You should add role-based access control:

```typescript
// Example: Add admin check
const isAdmin = profile?.is_admin || profile?.role === 'admin'

if (!isAdmin) {
  return <div>Access Denied: Admin Only</div>
}
```

**To Implement:**
1. Add `is_admin` or `role` column to profiles table
2. Check admin status before rendering
3. Protect API routes with admin middleware
4. Add audit logging for admin actions

---

## 🎯 Quick Links

- **Admin Dashboard**: [/admin/fraud-detection](/admin/fraud-detection)
- **Main Dashboard**: [/dashboard](/dashboard)
- **Fraud Detection Guide**: [FRAUD_DETECTION_GUIDE.md](FRAUD_DETECTION_GUIDE.md)

---

## 🚀 Future Enhancements

Consider adding:

- **User Management**: Ban/unban users
- **Bulk Actions**: Resolve multiple alerts at once
- **Analytics Dashboard**: Fraud trends over time
- **Notification System**: Email/SMS alerts for critical cases
- **Manual Override**: Adjust fraud scores
- **Whitelist**: Trusted creators bypass checks
- **Export Reports**: CSV/PDF fraud reports
- **Appeal System**: Let creators appeal flags
- **Automated Actions**: Auto-resolve low-risk after 7 days

---

## ❓ FAQs

**Q: How often should I check the admin panel?**
A: Daily for critical alerts, weekly for others.

**Q: What if I accidentally flag a legitimate creator?**
A: Resolve the alert and document why it was a false positive.

**Q: Can flagged creators withdraw funds?**
A: No, withdrawals are blocked until alert is resolved.

**Q: How do I know if fraud is real or false positive?**
A: Check video quality, engagement patterns, view history, and creator history.

**Q: What happens if I don't resolve an alert?**
A: Creator remains flagged and cannot withdraw until resolved.

**Q: Can creators see they've been flagged?**
A: Yes, they'll get "Withdrawal blocked" error when trying to withdraw.

---

**You now have full admin access!** 🛡️

Monitor fraud, protect campaigns, and keep the platform secure! 🚀
