# Authentication Flow - Fixed

## The Straight Flow (Now Working)

```
1. User enters phone number
   ↓
2. User receives OTP via SMS
   ↓
3. User enters OTP code
   ↓
4. OTP verified ✓
   ↓
5. Redirect to /onboarding/role-select
   ↓
6. Role select page checks if user already has role
   ├─ If YES → Redirect to appropriate dashboard
   └─ If NO → Show role selection
   ↓
7. User selects Creator or Brand
   ↓
8. Role saved to database
   ↓
9. Redirect to appropriate dashboard
   ├─ Creator → /dashboard
   └─ Brand → /brands/dashboard
```

## What Was Fixed

### 1. Login Page (Simplified)
**Before:** Tried to check profile and role after OTP verification
**After:** Simply redirects to `/onboarding/role-select` after successful OTP

**File:** `app/auth/login/page.tsx`
```typescript
// After OTP verification succeeds:
router.push('/onboarding/role-select')
```

### 2. Role Select Page (Smart Checking)
**Added:** Checks if user already has a role on page load
**Logic:**
- If user has role → Auto-redirect to their dashboard
- If user has no role → Show role selection UI

**File:** `app/onboarding/role-select/page.tsx`
```typescript
useEffect(() => {
  // Check if user already has a role
  // If yes: redirect to dashboard
  // If no: show role selection
}, [])
```

### 3. Middleware (Skip Onboarding)
**Fixed:** Middleware now skips ALL onboarding routes
**Before:** Only skipped `/auth/*` routes
**After:** Skips both `/auth/*` and `/onboarding/*` routes

**File:** `middleware.ts`
```typescript
const isAuthRoute = path.startsWith('/auth/')
const isOnboardingRoute = path.startsWith('/onboarding/')

// Skip middleware checks for these routes
if (user && !isAuthRoute && !isOnboardingRoute) {
  // ... role checks only run on dashboard/app routes
}
```

## How to Test

1. **Clear browser data:**
   - Press F12 → Application → Clear site data
   - Or clear cookies for localhost:3000

2. **Restart dev server** (already done)

3. **Test the flow:**
   ```
   1. Go to: http://localhost:3000/auth/login
   2. Enter phone: +234XXXXXXXXXX
   3. Get OTP (if Twilio is configured)
   4. Enter OTP code
   5. You should land on role selection page
   6. Choose Creator or Brand
   7. You should be redirected to dashboard
   ```

4. **Test returning user:**
   ```
   1. Sign out
   2. Sign in again with same phone
   3. After OTP, you should skip role selection
   4. Go directly to your dashboard
   ```

## Console Logs to Watch

Open browser console (F12) and you'll see:

### During Login:
```
[Auth] Sending OTP to: +234...
[Auth] ✓ OTP sent successfully
[Auth] Verifying OTP...
[Auth] ✓ OTP verified successfully
[Auth] Redirecting to role selection...
```

### On Role Select Page:
```
[Role Select] Checking for existing role...
[Role Select] User found: <user-id>
[Role Select] Profile check: { profile: {...}, profileError: null }

// For new users:
[Role Select] No role found, showing role selection

// For returning users:
[Role Select] User already has role: creator
```

### When Setting Role:
```
[Role Select] Setting role to: creator
[Role Select] Update result: { updateError: null, updateData: [...] }
[Role Select] ✓ Role updated successfully
[Role Select] Redirecting to creator dashboard
```

### Middleware (Server-side, check terminal):
```
[Middleware] { path: '/onboarding/role-select', hasUser: true, isOnboardingRoute: true, shouldCheckRole: false }
[Middleware] { path: '/dashboard', hasUser: true, isOnboardingRoute: false, shouldCheckRole: true }
[Middleware] Profile check: { profile: { role: 'creator' }, hasRole: true }
```

## Important Notes

### Database Migration Required
The role selection will fail if you haven't run the migration yet. You'll see:
```
[Role Select] ✗ Error setting role: Database error: column "role" does not exist
```

**To fix:** Run the migration in Supabase Dashboard:
1. Go to SQL Editor
2. Run the contents of `supabase/migrations/005_add_user_roles.sql`

### Twilio Configuration Required
The OTP sending will fail if Twilio is not configured. You'll see:
```
[Auth Helper] Supabase error: { message: 'Phone provider is disabled', status: 400 }
```

**To fix:** See `TWILIO_TROUBLESHOOTING.md`

## Flow Diagram

```
┌─────────────────────────────────────────────────┐
│              /auth/login                        │
│  - Enter phone number                           │
│  - Receive OTP                                  │
│  - Enter OTP code                               │
│  - Verify ✓                                     │
└───────────────────┬─────────────────────────────┘
                    │ router.push('/onboarding/role-select')
                    ↓
┌─────────────────────────────────────────────────┐
│         /onboarding/role-select                 │
│  1. Check if user has role in database          │
│     ├─ YES: redirect to dashboard               │
│     └─ NO: show role selection UI               │
│                                                  │
│  2. User selects Creator or Brand               │
│  3. Update database with role                   │
│  4. Redirect to appropriate dashboard           │
└───────────────────┬─────────────────────────────┘
                    │
         ┌──────────┴──────────┐
         ↓                     ↓
┌──────────────────┐  ┌──────────────────┐
│   /dashboard     │  │ /brands/dashboard│
│  (Creator)       │  │     (Brand)      │
└──────────────────┘  └──────────────────┘
```

## What Happens After Role Selection

### Middleware Protection
Once a user has a role set, the middleware enforces role-based routing:

**Creator users:**
- Can access: `/dashboard`, `/campaigns/[id]`
- Cannot access: `/brands/*` (auto-redirected to `/dashboard`)

**Brand users:**
- Can access: `/brands/dashboard`, `/brands/campaigns`, `/brands/create-campaign`
- Cannot access: `/dashboard` (auto-redirected to `/brands/dashboard`)

**Users without role:**
- Can only access: `/auth/*`, `/onboarding/*`
- Trying to access any other route → auto-redirected to `/onboarding/role-select`

---

## Success Criteria

After testing, you should be able to say YES to all:

- [ ] Login flow goes: Phone → OTP → Role Select → Dashboard
- [ ] No loops between verification and role selection
- [ ] New users see role selection screen
- [ ] Returning users skip role selection and go to dashboard
- [ ] Creators land on `/dashboard`
- [ ] Brands land on `/brands/dashboard`
- [ ] Console logs show clear flow progression
- [ ] Middleware doesn't interfere with onboarding

---

**Status:** ✓ Flow fixed and ready to test
**Next:** Configure Twilio + Run database migration
