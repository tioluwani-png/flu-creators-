# ⚡ QUICK FIX: "username column not found" Error

## 🎯 THE PROBLEM
```
Error: Could not find the 'username' column of 'profiles' in the schema cache
```

This happens when trying to create a new user (signup/role selection).

---

## ✅ THE SOLUTION (2 Minutes)

### Step 1: Go to Supabase Dashboard
1. Open https://supabase.com/dashboard
2. Select your project
3. Go to **SQL Editor** (left sidebar)

### Step 2: Run Diagnostic
Copy and paste this into SQL Editor and click **Run**:

```sql
-- Quick check if username exists
SELECT column_name
FROM information_schema.columns
WHERE table_name = 'profiles'
AND column_name = 'username';
```

**If it returns 0 rows:** Username column is missing (proceed to Step 3)
**If it returns 1 row:** Username exists (skip to Step 4)

### Step 3: Add Username Column
Copy the entire contents of **`supabase/migrations/010_fix_profiles_username.sql`** and run it in SQL Editor.

OR copy this quick fix:

```sql
BEGIN;

-- Add username column
ALTER TABLE profiles
ADD COLUMN IF NOT EXISTS username TEXT;

-- Populate existing profiles
UPDATE profiles
SET username = 'user_' || substring(id::text, 1, 8)
WHERE username IS NULL;

-- Make it required and unique
ALTER TABLE profiles
ALTER COLUMN username SET NOT NULL;

ALTER TABLE profiles
ADD CONSTRAINT profiles_username_key UNIQUE (username);

-- Add index
CREATE INDEX IF NOT EXISTS idx_profiles_username ON profiles(username);

COMMIT;
```

### Step 4: Verify Fix
```sql
-- This should return 'username' row
SELECT column_name, is_nullable, data_type
FROM information_schema.columns
WHERE table_name = 'profiles'
AND column_name = 'username';
```

Expected output:
```
column_name | is_nullable | data_type
------------|-------------|----------
username    | NO          | text
```

### Step 5: Test Signup
1. Go to your app
2. Try signing up with a new phone number
3. Complete OTP verification
4. Select role (Creator or Brand)
5. Should redirect to dashboard ✅

---

## 🔍 STILL NOT WORKING?

Run the full diagnostic script:

1. Copy contents of **`DIAGNOSE_DATABASE.sql`**
2. Paste in Supabase SQL Editor
3. Click **Run**
4. Send me the output - it will show exactly what's missing

---

## 📊 WHAT THIS FIXES

The migration adds/fixes:
- ✅ `username` column (TEXT, NOT NULL, UNIQUE)
- ✅ Generates usernames for existing users
- ✅ Adds index for performance
- ✅ Prevents future "column not found" errors

---

## 🎯 ROOT CAUSE

The issue happens because:
1. Migration 001 defines `username` column
2. BUT your Supabase database doesn't have it
3. **Most likely:** Migration 001 was never run, or was run before `username` was added

**Solution:** Migration 010 ensures `username` exists regardless of migration order.

---

**Time to Fix:** ~2 minutes
**Difficulty:** Easy (just copy/paste SQL)
**Next Steps:** Test signup after running the fix
