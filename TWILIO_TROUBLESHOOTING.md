# Twilio/Supabase Phone Auth Troubleshooting

## Issue: Verification codes not being sent

### Quick Diagnostic Steps:

1. **Open Browser Console** (F12) when trying to send OTP
2. Look for logs starting with `[Auth]` or `[Auth Helper]`
3. Check what error message appears

---

## Common Issues & Solutions:

### ❌ Issue 1: "Phone provider is disabled"
**Cause:** Phone authentication not enabled in Supabase

**Fix:**
1. Go to: https://supabase.com/dashboard/project/okvoitxarxqkbeadwsft/auth/providers
2. Find **Phone** in the list
3. Toggle **Enable Phone Signup** to ON
4. Click **Save**

---

### ❌ Issue 2: "Error sending SMS" or "Twilio error"
**Cause:** Twilio credentials not configured or invalid

**Fix:**
1. Get your Twilio credentials:
   - Go to: https://www.twilio.com/console
   - Copy your **Account SID** (starts with `AC...`)
   - Copy your **Auth Token** (click "Show" to reveal)
   - Get your **Messaging Service SID** or **Phone Number**

2. Add to Supabase:
   - Go to: https://supabase.com/dashboard/project/okvoitxarxqkbeadwsft/auth/providers
   - Click on **Phone**
   - Enter:
     - Twilio Account SID
     - Twilio Auth Token
     - Twilio Message Service SID (or Phone Number in E.164 format like +15551234567)
   - Click **Save**

---

### ❌ Issue 3: "Phone number must be in E.164 format"
**Cause:** Phone number format is incorrect

**Fix:**
- Ensure number starts with `+` and country code
- Example for Nigeria: `+2348012345678` (not `08012345678`)
- Example for US: `+15551234567` (not `555-123-4567`)

The phone input component should already handle this, but verify in console logs.

---

### ❌ Issue 4: "Too many requests" or Rate Limiting
**Cause:** Sent too many OTPs in short time

**Fix:**
- Wait 5-10 minutes before trying again
- Twilio trial accounts have rate limits
- Check Twilio console for delivery logs: https://www.twilio.com/console/sms/logs

---

### ❌ Issue 5: Trial Account - Only sends to verified numbers
**Cause:** Twilio is in trial mode

**Fix:**
1. Go to: https://www.twilio.com/console/phone-numbers/verified
2. Add your phone number to **Verified Caller IDs**
3. Or upgrade Twilio account to remove restrictions

---

### ❌ Issue 6: "SMS template error"
**Cause:** Invalid SMS template in Supabase

**Fix:**
1. Go to: https://supabase.com/dashboard/project/okvoitxarxqkbeadwsft/auth/templates
2. Find **Phone** template
3. Make sure it contains: `Your code is {{ .Token }}`
4. Click **Save**

---

## How to Test:

### Method 1: Check with Console Logs (Enhanced)
I've added detailed logging. When you try to send an OTP, you'll see:

```
[Auth] Sending OTP to: +2348012345678
[Auth] Phone format check: { length: 14, startsWithPlus: true, formatted: '+2348012345678' }
[Auth Helper] Attempting to send OTP: { phone: '+2348012345678', channel: 'sms', supabaseUrl: '...' }
```

**If successful:**
```
[Auth Helper] OTP sent successfully: {...}
[Auth] ✓ OTP sent successfully
```

**If failed:**
```
[Auth Helper] Supabase error: { message: 'Phone provider is disabled', status: 400, name: 'AuthApiError' }
[Auth] ✗ OTP send failed: Phone provider is disabled
```

### Method 2: Test Directly in Supabase

1. Go to: https://supabase.com/dashboard/project/okvoitxarxqkbeadwsft/auth/users
2. Click **Invite User**
3. Try adding a user with phone number
4. If this fails, the issue is in Supabase config, not your code

### Method 3: Check Twilio Logs

1. Go to: https://www.twilio.com/console/sms/logs
2. Check if messages are being received by Twilio
3. If messages appear but with errors, check error codes
4. If no messages appear, the issue is before Twilio (Supabase config)

---

## Verification Checklist:

- [ ] Supabase Phone Auth is **enabled**
- [ ] Twilio Account SID is added to Supabase
- [ ] Twilio Auth Token is added to Supabase
- [ ] Twilio Messaging Service SID (or Phone Number) is added
- [ ] Phone number is in E.164 format (`+` + country code + number)
- [ ] Twilio account has funds (if not trial) or number is verified (if trial)
- [ ] SMS template is correct in Supabase
- [ ] Not hitting rate limits (wait 5-10 minutes if unsure)

---

## Next Steps:

1. **Try sending an OTP** with the enhanced logging
2. **Check browser console** (F12) for detailed error messages
3. **Share the error message** from console logs so we can diagnose further
4. **Check Supabase Dashboard** → Authentication → Providers → Phone
5. **Check Twilio Console** → SMS Logs

---

## Quick Links:

- **Supabase Auth Providers**: https://supabase.com/dashboard/project/okvoitxarxqkbeadwsft/auth/providers
- **Supabase Auth Users**: https://supabase.com/dashboard/project/okvoitxarxqkbeadwsft/auth/users
- **Supabase Auth Templates**: https://supabase.com/dashboard/project/okvoitxarxqkbeadwsft/auth/templates
- **Twilio Console**: https://www.twilio.com/console
- **Twilio SMS Logs**: https://www.twilio.com/console/sms/logs
- **Twilio Verified Numbers**: https://www.twilio.com/console/phone-numbers/verified

---

**Pro Tip:** The most common issue is simply that Phone Auth is disabled in Supabase, or Twilio credentials are not configured. Check those first!
