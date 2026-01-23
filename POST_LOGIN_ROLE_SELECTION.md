# Post-Login Role Selection System

## Overview
The Post-Login Role Selection system ensures that every user chooses their role (Creator or Brand) before accessing the platform. If a user logs in without a role assigned, they are automatically redirected to the role selection screen.

---

## 🎯 System Flow

### Complete User Journey:

```
User opens app
    ↓
Logs in with phone number
    ↓
Verifies OTP
    ↓
Redirects to /onboarding/role-select
    ↓
Role Selection Page checks user's role:
    ├─ Has role? → Redirect to appropriate dashboard
    └─ No role? → Show role selection cards
    ↓
User selects Creator or Brand
    ↓
Clicks "Continue as [Role]"
    ↓
updateUserRole() saves to database
    ↓
Success! Redirect to dashboard:
    ├─ Creator → /dashboard
    └─ Brand → /brands/dashboard
```

---

## 📁 Key Files

### 1. Role Checker Service
**File:** `lib/auth/role-checker.ts`

**Functions:**

#### `checkUserRole()`
Comprehensive role check for current user.

**Returns:**
```typescript
{
  hasRole: boolean           // Does user have a role?
  role: 'creator' | 'brand' | null
  needsRoleSelection: boolean
  redirectPath: string | null  // Where to redirect
}
```

**Logic:**
1. Get current authenticated user
2. Fetch profile from database
3. Check if profile exists
   - If not: Create profile with null role
4. Check if role is set
   - If yes: Return dashboard path
   - If no: Return role-select path

**Example:**
```typescript
const result = await checkUserRole()

if (result.needsRoleSelection) {
  router.push('/onboarding/role-select')
} else if (result.hasRole) {
  router.push(result.redirectPath) // /dashboard or /brands/dashboard
}
```

#### `updateUserRole(role)`
Updates user's role in database.

**Parameters:**
- `role`: 'creator' | 'brand'

**Returns:**
```typescript
{
  success: boolean
  error?: string
}
```

**Logic:**
1. Get current user
2. Update profiles table
3. If profile doesn't exist, create it
4. Return success/error

**Example:**
```typescript
const result = await updateUserRole('creator')

if (result.success) {
  router.push('/dashboard')
} else {
  showError(result.error)
}
```

#### `getUserRole()`
Simple getter for current user's role.

**Returns:** `'creator' | 'brand' | null`

#### `requireRole(router)`
Ensures user has a role, redirects if not.
Use this in protected pages.

**Example:**
```typescript
const role = await requireRole(router)
if (!role) return // Will redirect automatically
```

---

### 2. Role Selection Page
**File:** `app/onboarding/role-select/page.tsx`

**Features:**

#### Initial Check (useEffect)
On page load:
1. Calls `checkUserRole()`
2. If user has role → Redirect to dashboard
3. If not authenticated → Redirect to login
4. If no role → Show role selection UI

#### Role Selection Cards
Two cards with Cyber-Luxe design:

**Creator Card:**
- Icon: 🎬
- Title: "Creator - The Hustler"
- Description: "Turn your social media views into instant Naira"
- Features:
  - Earn ₦15-25 per 1000 views
  - Instant wallet credits
  - Unlock higher CPMs with tiers
  - Zero upfront costs
- Color: Purple to Pink gradient

**Brand Card:**
- Icon: 🚀
- Title: "Brand - The Strategist"
- Description: "Launch viral campaigns with surgical precision"
- Features:
  - Real-time analytics dashboard
  - AI fraud protection
  - Pay only for verified views
  - Scale from ₦50k to ₦5M
- Color: Blue to Cyan gradient

#### Visual States
1. **Loading State** (Checking existing role)
   - Spinner with "Setting up your account..."

2. **Selection State**
   - Two role cards
   - Selected card: Green border, green glow, checkmark
   - Unselected: White border, hover effects

3. **Saving State**
   - Button shows spinner: "Setting up your account..."
   - Cards disabled

4. **Error State**
   - Red error banner above button
   - Error message displayed

---

### 3. Middleware Protection
**File:** `middleware.ts`

**Current Logic:**
```typescript
// Skip middleware for auth and onboarding routes
const isOnboardingRoute = path.startsWith('/onboarding/')

if (user && !isOnboardingRoute) {
  // Check role and enforce access
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  // Redirect to role selection if no role
  if (!profile?.role) {
    return NextResponse.redirect('/onboarding/role-select')
  }

  // Enforce role-based access
  if (profile.role === 'brand' && isCreatorRoute) {
    return NextResponse.redirect('/brands/dashboard')
  }
  // ... etc
}
```

**Protected Routes:**
- All `/dashboard/*` routes (creator-only)
- All `/brands/*` routes (brand-only)
- All other app routes require a role

**Unprotected Routes:**
- `/auth/*` - Login/signup
- `/onboarding/*` - Role selection
- Static assets

---

### 4. Login Flow Integration
**File:** `app/auth/login/page.tsx`

**After OTP Verification:**
```typescript
const handleVerifyOTP = async (e) => {
  // ... verify OTP ...

  if (result.success) {
    // Always redirect to role selection
    // Page will auto-redirect if user already has role
    router.push('/onboarding/role-select')
  }
}
```

**Why always redirect to role-select?**
- Centralizes role checking logic
- role-select page handles existing roles
- Cleaner code, single source of truth

---

## 💾 Database Schema

### profiles Table:
```sql
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id),
  email TEXT,
  phone_number TEXT,
  role user_role,  -- 'creator' | 'brand' | null
  full_name TEXT,
  avatar_url TEXT,
  wallet_balance DECIMAL(12, 2) DEFAULT 0,
  total_earned DECIMAL(12, 2) DEFAULT 0,
  tier TEXT DEFAULT 'bronze',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

### user_role Type:
```sql
CREATE TYPE user_role AS ENUM ('creator', 'brand');
```

### RLS Policies:
```sql
-- Users can read their own profile
CREATE POLICY "Users can read own profile"
ON profiles FOR SELECT
USING (auth.uid() = id);

-- Users can update their own profile
CREATE POLICY "Users can update own profile"
ON profiles FOR UPDATE
USING (auth.uid() = id);
```

---

## 🎬 Animations & Visual Effects

### Role Cards:

**Unselected State:**
```css
border: 2px solid rgba(255, 255, 255, 0.2)
background: transparent
transform: scale(1)
```

**Selected State:**
```css
border: 2px solid #00FF88
background: rgba(0, 255, 136, 0.1)
box-shadow: 0 0 40px rgba(0, 255, 136, 0.3)
ring: 4px rgba(0, 255, 136, 0.3)
transform: scale(1.05)

+ Green checkmark in top-right corner
```

**Hover State (Unselected):**
```css
border: rgba(255, 255, 255, 0.4)
background: rgba(255, 255, 255, 0.05)
```

### Animations:

1. **Page Load:**
   - Header: Fade in + slide down (y: -20 → 0)
   - Cards: Stagger fade in (delay: 0.1s per card)
   - Button: Fade in (delay: 0.3s)

2. **Card Selection:**
   - Checkmark: Scale animation (0 → 1)
   - Border: Color transition (0.2s)
   - Transform: Scale up (1 → 1.05)
   - Glow: Opacity transition (0 → 1)

3. **Button States:**
   - Idle: Static
   - Disabled: Opacity 50%, cursor not-allowed
   - Loading: Spinner rotation

---

## 🧪 Testing Scenarios

### Test 1: New User Flow
```
1. User signs up with new phone number
2. Verifies OTP
3. Lands on role selection page
4. Sees "Choose Your Path" header
5. Sees two role cards
6. Clicks Creator card
7. Card gets green border and checkmark
8. Button says "Continue as Creator"
9. Clicks Continue
10. Sees loading state
11. Redirects to /dashboard
```

**Expected Database:**
```sql
SELECT role FROM profiles WHERE id = 'user-id'
-- Returns: 'creator'
```

### Test 2: Returning User with Role
```
1. User with role='brand' logs in
2. Verifies OTP
3. Briefly sees "Setting up your account..."
4. Auto-redirects to /brands/dashboard
5. Never sees role selection cards
```

### Test 3: User Without Role (Edge Case)
```
1. User's role got cleared somehow (role = null)
2. User tries to access /dashboard
3. Middleware catches: no role
4. Redirects to /onboarding/role-select
5. User selects role
6. Proceeds to dashboard
```

### Test 4: Role Switching Attempt
```
1. Creator user manually navigates to /onboarding/role-select
2. Page checks role
3. Finds existing role='creator'
4. Auto-redirects to /dashboard
5. User cannot change their role
```

---

## 🔧 Configuration

### Allow Role Changes:
If you want to let users change their role later:

```typescript
// In role-select page, add a prop
<RoleSelectPage allowRoleChange={true} />

// Update useEffect
if (profile?.role && !allowRoleChange) {
  router.push(dashboardPath)
} else if (profile?.role) {
  // Show current role with option to change
  setCurrentRole(profile.role)
  setCheckingExistingRole(false)
}
```

### Custom Redirect After Role Selection:
```typescript
// Accept redirect param in URL
const searchParams = useSearchParams()
const redirectTo = searchParams.get('redirect') || defaultDashboard

// After role update
router.push(redirectTo)
```

---

## 🎨 Color Scheme

```
Background:
- Base: #0A0A0A (Midnight Black)
- Floating orbs: Purple (#8B5CF6/20), Green (#00FF88/10)

Selected Card:
- Border: #00FF88 (Electric Green)
- Background: rgba(0, 255, 136, 0.1)
- Glow: rgba(0, 255, 136, 0.3)
- Checkmark bg: #00FF88
- Checkmark text: #0A0A0A

Unselected Card:
- Border: rgba(255, 255, 255, 0.2)
- Hover border: rgba(255, 255, 255, 0.4)
- Hover bg: rgba(255, 255, 255, 0.05)

Text:
- Header: Gradient (Purple → Pink)
- Description: rgba(255, 255, 255, 0.6)
- Features: rgba(255, 255, 255, 0.7)
- Feature checkmarks: #00FF88

Button:
- Background: #00FF88
- Text: #0A0A0A
- Hover: #00D4AA
- Disabled: opacity 50%
```

---

## 🐛 Error Handling

### Error: "Profile not found"
**Cause:** User's profile doesn't exist in database
**Solution:** `checkUserRole()` auto-creates profile

### Error: "Failed to update role"
**Causes:**
1. RLS policy blocking update
2. user_role enum doesn't exist
3. role column doesn't exist

**Solutions:**
1. Check RLS policies allow user to update own profile
2. Run migration to create user_role enum
3. Run migration to add role column

### Error: Infinite redirect loop
**Cause:** Middleware and page logic conflict
**Solution:** Ensure middleware skips `/onboarding/*` routes

### Error: "Database error: column 'role' does not exist"
**Solution:** Run migration `005_add_user_roles.sql`

---

## 📊 Logging & Debugging

### Console Logs to Watch:

**Successful Flow:**
```
[Auth] ✓ OTP verified successfully
[Auth] Redirecting to role selection...
[Role Select] Checking for existing role...
[Role Checker] Checking role for user: abc-123
[Role Checker] No role found, needs selection
[Role Select] No role found, showing role selection
[User clicks Creator]
[Role Select] Setting role to: creator
[Role Checker] Updating role to: creator for user: abc-123
[Role Checker] ✓ Role updated successfully
[Role Select] ✓ Role updated successfully
[Role Select] Redirecting to creator dashboard
```

**User with Existing Role:**
```
[Role Select] Checking for existing role...
[Role Checker] Checking role for user: abc-123
[Role Checker] ✓ User has role: brand
[Role Select] User has role, redirecting to: /brands/dashboard
```

---

## ✅ Verification Checklist

After implementation, verify:

- [ ] New users see role selection after OTP
- [ ] Returning users skip role selection
- [ ] Creator role redirects to `/dashboard`
- [ ] Brand role redirects to `/brands/dashboard`
- [ ] Selected card shows green border + checkmark
- [ ] Button shows correct role name
- [ ] Loading states work (checking + saving)
- [ ] Error messages display correctly
- [ ] Database updates persist
- [ ] Middleware enforces role requirement
- [ ] Users cannot access wrong dashboard
- [ ] Console logs show proper flow
- [ ] Animations are smooth
- [ ] Mobile responsive

---

## 🚀 Production Checklist

Before deploying:

1. **Database Migration:**
   - [ ] user_role enum created
   - [ ] profiles.role column added
   - [ ] RLS policies set up

2. **Testing:**
   - [ ] New user flow tested
   - [ ] Existing user flow tested
   - [ ] Role persistence verified
   - [ ] Middleware tested

3. **Error Handling:**
   - [ ] All error states handled
   - [ ] Fallbacks in place
   - [ ] Logging configured

4. **Performance:**
   - [ ] Role checks are fast (<100ms)
   - [ ] No redundant queries
   - [ ] Proper loading states

---

**Status**: ✅ Complete and Ready
**Design**: 🎨 Cyber-Luxe
**Flow**: Seamless role selection with auto-redirect
**Protection**: Middleware-enforced role requirements
