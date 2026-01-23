# 🚀 Quick Start: Fix "Unsupported Phone Provider" (10 min)

## Your Error
```
❌ Error: unsupported phone provider
```

## The Fix (3 Steps)

### 1️⃣ Create Twilio Account (3 min)
```
→ Go to: https://www.twilio.com/try-twilio
→ Sign up with email
→ Get $15 free credit
```

### 2️⃣ Get Credentials (2 min)
```
→ Twilio Console homepage
→ Copy Account SID: ACxxxxxxxxxxxxx
→ Copy Auth Token: (click "Show")
```

### 3️⃣ Configure Supabase (5 min)
```
→ https://app.supabase.com
→ Your project → Authentication → Providers
→ Phone → Toggle ON
→ Provider: Twilio Verify
→ Paste Account SID
→ Paste Auth Token
→ Click SAVE
```

## Test It
```
1. Refresh: http://localhost:3000/auth/login
2. Enter: 8169824615
3. Click: "Send Verification Code"
4. Check your phone for SMS
5. ✅ Success!
```

## Still Getting Error?

### ✅ Double Check:
- [ ] Saved credentials in Supabase (clicked "Save")
- [ ] On correct tab: **Providers** (not Settings)
- [ ] Phone toggle is ON (blue)
- [ ] Used correct Account SID (starts with AC)
- [ ] Hard refreshed app (Ctrl+Shift+R)

### 🔍 Check Logs:
```
Supabase: Authentication → Logs
Twilio: Monitor → Logs → Messaging
```

## Need More Help?

📘 **Visual Guide**: [TWILIO_SETUP_STEPS.md](TWILIO_SETUP_STEPS.md)
📘 **Full Details**: [FIX_UNSUPPORTED_PROVIDER.md](FIX_UNSUPPORTED_PROVIDER.md)
📘 **WhatsApp Setup**: [WHATSAPP_AUTH_SETUP.md](WHATSAPP_AUTH_SETUP.md)

---

**Your code is correct** - you just need to connect Twilio! 🎉
