# Debug Guide: "Can't Click Send Verification Button"

## Quick Checks

### 1. Check Browser Console
Open your browser's developer console (F12) and look for:

```
[Auth] Phone number changed: +234...
```

If you see this when typing, the phone input is working correctly.

### 2. Verify Phone Number Format
The button is enabled when:
- Phone number exists (`phoneNumber` is not empty)
- Phone number has at least 10 characters
- Not currently loading

### 3. Visual Indicator
When you type a phone number, you should see:
```
✓ Phone: +2348169824615
```

If you don't see this, the phone number isn't being set.

---

## Common Issues & Fixes

### Issue 1: Button Always Disabled
**Symptoms**: Button stays gray and shows "disabled" cursor

**Debug Steps**:
1. Open browser console (F12)
2. Type in the phone input
3. Check if you see: `[Auth] Phone number changed: ...`

**If you DON'T see console logs**:
- The `react-phone-number-input` package might not be installed
- Run: `npm install react-phone-number-input`

**If you DO see console logs but button is still disabled**:
- Check the phone number length shown in green text
- Must be at least 10 characters including country code

### Issue 2: PhoneInput Not Showing
**Symptoms**: No phone input field visible, or looks broken

**Fix**:
```bash
npm install react-phone-number-input
npm run dev
```

### Issue 3: Can't Type in Input
**Symptoms**: Input field doesn't accept text

**Fix**: Make sure you're clicking on the actual input field (right side), not the country selector (left side)

---

## Testing Without PhoneInput

If the PhoneInput component is causing issues, you can temporarily use a regular input for testing:

### Temporary Fix (For Testing Only)

Replace the PhoneInput section in [app/auth/login/page.tsx](app/auth/login/page.tsx:79-92) with:

```typescript
<input
  type="tel"
  value={phoneNumber}
  onChange={(e) => {
    console.log('[Auth] Phone number changed:', e.target.value)
    setPhoneNumber(e.target.value)
  }}
  placeholder="+2348169824615"
  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-base"
/>
```

This lets you test the authentication flow with a simple text input.

---

## Step-by-Step Debug Process

### Step 1: Check Dependencies
```bash
npm list react-phone-number-input
```

Should show: `react-phone-number-input@3.3.9`

If not found:
```bash
npm install react-phone-number-input
```

### Step 2: Clear Cache and Restart
```bash
# Stop the dev server (Ctrl+C)
rm -rf .next
npm run dev
```

### Step 3: Check Console Output
1. Open http://localhost:3000/auth/login
2. Open browser console (F12)
3. Click on the phone input field
4. Type: `8169824615`
5. Look for console log: `[Auth] Phone number changed: +2348169824615`

### Step 4: Check Button State
After typing a complete number, the button should:
- Change from gray (`bg-gray-400`) to indigo (`bg-indigo-600`)
- Cursor changes from `not-allowed` to normal pointer
- Text remains "Send Verification Code"

### Step 5: Check Network
If button is clickable but nothing happens:
1. Click the button
2. Check browser Network tab (F12 → Network)
3. Should see a request to Supabase auth API
4. Check the response for errors

---

## Current Button Logic

The button is disabled when:
```typescript
disabled={!phoneNumber || phoneNumber.length < 10 || loading}
```

This means:
- ❌ `!phoneNumber` - Phone number is empty or undefined
- ❌ `phoneNumber.length < 10` - Phone number is too short
- ❌ `loading` - Currently sending OTP

For the button to be **enabled**, ALL of these must be true:
- ✅ Phone number exists
- ✅ Phone number has 10+ characters
- ✅ Not currently loading

---

## Testing the Button Directly

### Test 1: Hardcode a Phone Number
Temporarily add this to force-enable the button:

In [app/auth/login/page.tsx](app/auth/login/page.tsx:11), change:
```typescript
const [phoneNumber, setPhoneNumber] = useState('')
```

To:
```typescript
const [phoneNumber, setPhoneNumber] = useState('+2348169824615')
```

Now the button should be enabled immediately when you load the page.

### Test 2: Remove Length Check
Change the button disabled condition from:
```typescript
disabled={!phoneNumber || phoneNumber.length < 10 || loading}
```

To:
```typescript
disabled={!phoneNumber || loading}
```

This removes the 10-character requirement for testing.

---

## What to Try Right Now

1. **Refresh the page** (Ctrl+Shift+R to hard refresh)
2. **Type a complete Nigerian phone number**: `8169824615`
3. **Look for the green checkmark**: `✓ Phone: +2348169824615`
4. **Check if button changes from gray to indigo**

If the button is still gray:
- Check browser console for errors
- Make sure you typed at least 10 digits
- Try the temporary regular `<input>` fix above

---

## Still Not Working?

If none of the above helps, the issue might be:

### 1. CSS Conflict
The button might LOOK disabled but actually be clickable. Try clicking it anyway!

### 2. Browser Extension
Ad blockers or privacy extensions might interfere. Try:
- Opening in incognito/private mode
- Disabling browser extensions

### 3. Package Version Issue
Try updating the package:
```bash
npm update react-phone-number-input
npm run dev
```

---

## Success Indicators

When everything works, you should see:

1. ✅ Phone input field with country selector (+234 flag)
2. ✅ Green text showing your number: `✓ Phone: +2348169824615`
3. ✅ Blue "Send Verification Code" button (not gray)
4. ✅ Console log when typing: `[Auth] Phone number changed: ...`
5. ✅ When clicked: Console shows `[Auth] Sending OTP to: +2348169824615`

---

## Need More Help?

Share these details:
1. What you see when you type in the phone field
2. Any console errors (F12 → Console tab)
3. Whether you see the green checkmark text
4. Current phone number value (shown in green text)
5. Screenshot of the page showing the button state
