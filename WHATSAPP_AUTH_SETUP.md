# WhatsApp/SMS Authentication Setup Guide

## The Problem

Supabase doesn't provide built-in SMS/WhatsApp services. You **must** configure a third-party provider like Twilio, MessageBird, or Vonage to send OTP codes.

The error "**unsupported phone provider**" means Supabase has no SMS/WhatsApp provider configured in your project.

---

## Solution Options

### Option 1: Twilio + WhatsApp (Recommended for Nigeria) ✅

#### Step 1: Create Twilio Account

1. Go to [twilio.com](https://www.twilio.com) and sign up
2. Verify your account and add payment method (free trial available)
3. Note down your credentials from the Twilio Console:
   - **Account SID** (e.g., `ACxxxxxxxxxxxxxxxxxxxxx`)
   - **Auth Token** (found under Account Info)

#### Step 2: Set Up WhatsApp Messaging

**Option A: WhatsApp Sandbox (For Testing)**
1. In Twilio Console, go to **Messaging → Try it out → Send a WhatsApp message**
2. Follow instructions to connect your WhatsApp to the sandbox
3. Use the Sandbox number for testing: `+1 415 523 8886`
4. Users must send "join <sandbox-keyword>" to this number first

**Option B: WhatsApp Business API (For Production)**
1. Go to **Messaging → WhatsApp → Senders**
2. Click "Request access" and submit your business details
3. Wait for approval (can take 1-2 weeks)
4. Configure your WhatsApp sender profile

#### Step 3: Get Messaging Service SID

1. Go to **Messaging → Services** in Twilio Console
2. Click "Create Messaging Service"
3. Give it a name (e.g., "Flu Creators OTP")
4. Configure:
   - Use case: **"Verify users"**
   - Add sender: Select your WhatsApp number
5. Copy the **Messaging Service SID** (starts with `MG...`)

#### Step 4: Configure Supabase

1. Go to your Supabase project dashboard
2. Navigate to **Authentication → Providers**
3. Click on **Phone** provider
4. Enable the provider and configure:
   ```
   Provider: Twilio
   Account SID: ACxxxxxxxxxxxxxxxxxxxxx
   Auth Token: your_auth_token
   Messaging Service SID: MGxxxxxxxxxxxxxxxxxxxxx
   ```
5. Save changes

#### Step 5: Update Your Code

The code is already configured to use WhatsApp! Just make sure to pass the `channel` parameter:

```typescript
// In your login component
const result = await signInWithPhone(phoneNumber, 'whatsapp')
```

Or update [app/auth/login/page.tsx](app/auth/login/page.tsx):

```typescript
const handleSendOTP = async (e: React.FormEvent) => {
  e.preventDefault()
  setError('')
  setLoading(true)

  // Try WhatsApp first, fallback to SMS
  const result = await signInWithPhone(phoneNumber, 'whatsapp')

  if (result.success) {
    setStep('otp')
  } else {
    setError(result.error || 'Failed to send verification code')
  }

  setLoading(false)
}
```

---

### Option 2: Twilio SMS Only (Simpler, Works Now)

If you just want SMS OTP without WhatsApp:

#### Step 1-3: Same as above, but skip WhatsApp setup

#### Step 4: Get a Phone Number
1. In Twilio Console, go to **Phone Numbers → Manage → Buy a number**
2. Select Nigeria (+234) as the country
3. Choose a number with SMS capabilities
4. Purchase the number

#### Step 5: Configure Supabase
Same as Option 1, but you'll use SMS instead of WhatsApp

#### Step 6: Code already supports SMS
The default channel is now `'sms'`, so it works out of the box:

```typescript
// SMS is the default
const result = await signInWithPhone(phoneNumber)
```

---

### Option 3: MessageBird (Alternative to Twilio)

MessageBird also works well in Nigeria and has simpler WhatsApp setup:

1. Sign up at [messagebird.com](https://www.messagebird.com)
2. Get your API key from the dashboard
3. Enable WhatsApp Business API
4. In Supabase, select "MessageBird" as provider and enter API key

---

## Testing Locally

### 1. Start with SMS (Easiest)

```bash
# Make sure you have Twilio configured in Supabase
# Then test with your phone number
```

```typescript
// In your test component
const testAuth = async () => {
  const result = await signInWithPhone('+2348169824615', 'sms')
  console.log(result)
}
```

### 2. Test with Twilio Console

Before integrating, test Twilio directly:

1. Go to Twilio Console → **Messaging → Try it out**
2. Send a test SMS to your number
3. Verify it arrives correctly

### 3. Monitor Logs

Check Twilio logs for delivery status:
- Twilio Console → **Monitor → Logs → Messaging**

---

## Production Checklist

- [ ] Twilio account verified and funded
- [ ] WhatsApp Business API approved (if using WhatsApp)
- [ ] Messaging Service created and configured
- [ ] Supabase Phone provider enabled
- [ ] Tested OTP delivery end-to-end
- [ ] Rate limiting configured in Supabase
- [ ] Phone number validation working
- [ ] Error handling for failed deliveries

---

## Common Issues & Fixes

### Issue 1: "Unsupported phone provider"
**Cause**: No SMS/WhatsApp provider configured in Supabase
**Fix**: Complete Option 1 or 2 above

### Issue 2: "Invalid phone number"
**Cause**: Phone number format incorrect
**Fix**: Ensure format is E.164 (e.g., `+2348169824615`)

### Issue 3: WhatsApp messages not arriving
**Cause**: User hasn't joined WhatsApp sandbox
**Fix**: Have user send "join <keyword>" to sandbox number first

### Issue 4: SMS works but WhatsApp doesn't
**Cause**: WhatsApp sender not configured in Messaging Service
**Fix**: Add WhatsApp sender to your Messaging Service in Twilio

### Issue 5: "Account not authorized"
**Cause**: Twilio trial account restrictions
**Fix**: Upgrade to paid account or verify phone numbers in Twilio

---

## Cost Estimates (Nigeria)

### Twilio Pricing
- **SMS**: ~₦15-30 per message
- **WhatsApp**: ~₦2-5 per message (much cheaper!)
- **Phone number rental**: ~₦4,000/month

### MessageBird Pricing
- **SMS**: ~₦10-25 per message
- **WhatsApp**: ~₦3-8 per message

**Recommendation**: Use WhatsApp for production - it's 5-10x cheaper than SMS in Nigeria!

---

## Environment Variables

After configuration, your `.env.local` should have:

```env
# Supabase (already configured)
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_key

# Twilio credentials are stored in Supabase dashboard
# No need to add them to .env.local
```

---

## Next Steps

1. **Choose Option 1 (WhatsApp) or Option 2 (SMS)**
2. **Follow the setup steps above**
3. **Test authentication flow**
4. **Update UI text** based on channel used:
   - SMS: "We'll send a code via SMS"
   - WhatsApp: "We'll send a code via WhatsApp"

---

## Quick Start (Minimal Setup)

If you want to test **right now** with minimal setup:

1. Sign up for Twilio (free trial)
2. Get a phone number
3. Configure Supabase with Twilio credentials
4. Use SMS channel (default):
   ```typescript
   await signInWithPhone('+2348169824615') // SMS by default
   ```

That's it! You can switch to WhatsApp later by following Option 1.

---

## Support Resources

- **Twilio Docs**: [twilio.com/docs/verify](https://www.twilio.com/docs/verify)
- **Supabase Phone Auth**: [supabase.com/docs/guides/auth/phone-login](https://supabase.com/docs/guides/auth/phone-login)
- **WhatsApp Business API**: [twilio.com/whatsapp](https://www.twilio.com/whatsapp)

---

Need help? The code is ready - you just need to configure the provider in Supabase! 🚀
