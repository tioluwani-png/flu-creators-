# Fix Profile Creation Error - "username column not found"

## 🔴 PROBLEM

When creating a new user profile (during signup/role selection), you get:
```
Could not find the 'username' column of 'profiles' in the schema cache
```

This means your Supabase database doesn't have the `username` column in the `profiles` table.

---

## ✅ SOLUTION

### Option 1: Run the Fix Migration (RECOMMENDED)

**Step 1:** Go to your Supabase Dashboard
- Navigate to: https://supabase.com/dashboard/project/YOUR_PROJECT/sql

**Step 2:** Run the fix migration
- Copy the contents of `supabase/migrations/010_fix_profiles_username.sql`
- Paste into the SQL Editor
- Click **Run**

**Step 3:** Verify it worked
```sql
-- Check that username column exists
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'profiles'
ORDER BY column_name;

-- Should show 'username' with type 'text' and is_nullable = 'NO'
```

---

### Option 2: Manual SQL Fix (If migration fails)

Run this SQL directly in Supabase SQL Editor:

```sql
-- 1. Add username column if missing
ALTER TABLE profiles
ADD COLUMN IF NOT EXISTS username TEXT;

-- 2. Populate existing profiles with generated usernames
UPDATE profiles
SET username = 'user_' || substring(id::text, 1, 8)
WHERE username IS NULL;

-- 3. Make username required and unique
ALTER TABLE profiles
ALTER COLUMN username SET NOT NULL;

ALTER TABLE profiles
ADD CONSTRAINT profiles_username_key UNIQUE (username);

-- 4. Add index for performance
CREATE INDEX IF NOT EXISTS idx_profiles_username ON profiles(username);
```

---

### Option 3: Check if Migrations Were Run

Your profiles table might not have been created with the correct schema. Verify:

```sql
-- Check current profiles table structure
\d profiles

-- Expected columns:
-- id, username, bio, wallet_balance, tier_level, total_views_generated,
-- role (added in migration 005), created_at, updated_at
```

**If columns are missing**, you need to run the base migration:

```sql
-- Run migration 001 (base schema)
-- Copy contents of supabase/migrations/001_create_tables.sql
-- Paste and run in SQL Editor
```

---

## 🧪 TEST THE FIX

After running the migration, test profile creation:

### Test 1: Check Schema
```sql
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_name = 'profiles'
ORDER BY ordinal_position;
```

**Expected Output:**
```
column_name              | data_type | is_nullable | column_default
-------------------------|-----------|-------------|----------------
id                       | uuid      | NO          |
username                 | text      | NO          |
bio                      | text      | YES         |
wallet_balance           | numeric   | NO          | 0.00
tier_level               | text      | NO          | 'bronze'
total_views_generated    | bigint    | NO          | 0
role                     | USER-DEFINED | YES      |
created_at               | timestamp | NO          | now()
updated_at               | timestamp | NO          | now()
```

### Test 2: Try Creating a Profile
```sql
-- Insert test profile
INSERT INTO profiles (id, username, role)
VALUES (
  gen_random_uuid(),
  'test_user_123',
  'creator'
);

-- Check it was created
SELECT id, username, role, wallet_balance, tier_level
FROM profiles
WHERE username = 'test_user_123';

-- Clean up
DELETE FROM profiles WHERE username = 'test_user_123';
```

### Test 3: Test from Frontend
1. **Logout** (if logged in)
2. **Sign up** with a new phone number
3. **Verify OTP**
4. **Select role** (Creator or Brand)
5. **Should redirect** to dashboard without errors

---

## 🔍 VERIFY ALL REQUIRED COLUMNS

Your profiles table MUST have these columns for the app to work:

| Column Name | Type | Required | Default | Added In |
|------------|------|----------|---------|----------|
| `id` | UUID | Yes | - | Migration 001 |
| `username` | TEXT | Yes | - | Migration 001 |
| `bio` | TEXT | No | NULL | Migration 001 |
| `wallet_balance` | DECIMAL | Yes | 0.00 | Migration 001 |
| `tier_level` | TEXT | Yes | 'bronze' | Migration 001 |
| `total_views_generated` | BIGINT | Yes | 0 | Migration 001 |
| `role` | user_role | No | NULL | Migration 005 |
| `created_at` | TIMESTAMPTZ | Yes | NOW() | Migration 001 |
| `updated_at` | TIMESTAMPTZ | Yes | NOW() | Migration 001 |

**Check with:**
```sql
SELECT column_name
FROM information_schema.columns
WHERE table_name = 'profiles'
ORDER BY column_name;
```

**If ANY column is missing**, run the appropriate migration.

---

## 🐛 COMMON ISSUES

### Issue 1: "username already exists"

**Cause:** Unique constraint on username
**Solution:** The code generates `user_<uuid_prefix>` which should be unique. If this happens, there's a collision.

**Fix:**
```typescript
// Update role-checker.ts to use full UUID instead of prefix:
username: `user_${user.id}` // Instead of substring
```

### Issue 2: "null value in column 'username' violates not-null constraint"

**Cause:** Trying to insert without username
**Solution:** This is what migration 010 fixes. Ensure it's run.

### Issue 3: "relation 'profiles' does not exist"

**Cause:** Profiles table was never created
**Solution:** Run migration 001 first:
```sql
-- Copy entire contents of:
-- supabase/migrations/001_create_tables.sql
-- Paste and run in SQL Editor
```

---

## 📋 STEP-BY-STEP CHECKLIST

Follow these steps in order:

- [ ] **Step 1:** Go to Supabase Dashboard → SQL Editor
- [ ] **Step 2:** Check if profiles table exists:
  ```sql
  SELECT * FROM profiles LIMIT 1;
  ```
- [ ] **Step 3:** If table doesn't exist, run migration 001
- [ ] **Step 4:** Check if username column exists:
  ```sql
  SELECT username FROM profiles LIMIT 1;
  ```
- [ ] **Step 5:** If username doesn't exist, run migration 010
- [ ] **Step 6:** Verify username is NOT NULL and UNIQUE:
  ```sql
  SELECT constraint_name, constraint_type
  FROM information_schema.table_constraints
  WHERE table_name = 'profiles';
  ```
- [ ] **Step 7:** Test profile creation from frontend
- [ ] **Step 8:** If still errors, check browser console for exact error
- [ ] **Step 9:** Check Supabase logs for database errors

---

## 🚀 AFTER FIXING

Once the username column is added:

1. **Test Creator Signup:**
   - Sign up → OTP → Select "Creator" → Should land on `/dashboard`

2. **Test Brand Signup:**
   - Sign up → OTP → Select "Brand" → Should land on `/brands/dashboard`

3. **Check Database:**
   ```sql
   SELECT id, username, role, created_at
   FROM profiles
   ORDER BY created_at DESC
   LIMIT 5;
   ```

4. **Verify Role Checker Logs:**
   - Open browser console (F12)
   - Look for: `[Role Checker] ✓ Role updated successfully`

---

## 💡 PREVENTION

To avoid this in the future:

1. **Always run migrations in order** (001 → 002 → 003 → etc.)
2. **Check migration status** before deploying:
   ```sql
   SELECT * FROM supabase_migrations.schema_migrations
   ORDER BY version;
   ```
3. **Verify schema matches code** before testing
4. **Use database backups** before running migrations

---

## 🆘 STILL NOT WORKING?

If you still get the error after running migration 010:

### Debug Step 1: Check Actual Database Schema
```sql
-- Get exact table definition
SELECT
  column_name,
  data_type,
  character_maximum_length,
  column_default,
  is_nullable,
  CASE
    WHEN column_name IN (
      SELECT column_name
      FROM information_schema.key_column_usage
      WHERE table_name = 'profiles'
    ) THEN 'YES'
    ELSE 'NO'
  END as is_key
FROM information_schema.columns
WHERE table_name = 'profiles'
ORDER BY ordinal_position;
```

### Debug Step 2: Check RLS Policies
```sql
-- Ensure you can insert into profiles
SELECT * FROM pg_policies
WHERE tablename = 'profiles';
```

### Debug Step 3: Test Direct Insert
```sql
-- Try inserting directly
INSERT INTO profiles (id, username, role)
VALUES (
  gen_random_uuid(),
  'debug_test_user',
  'creator'
)
RETURNING *;
```

**If this fails**, the issue is with the database schema or RLS policies.
**If this succeeds**, the issue is with the Supabase client code.

---

## 📞 EMERGENCY FIX

If nothing works and you need to get users signed up NOW:

**Option A: Make username nullable temporarily**
```sql
ALTER TABLE profiles
ALTER COLUMN username DROP NOT NULL;

-- Then in role-checker.ts, handle null usernames:
username: `user_${user.id.substring(0, 8)}` || null
```

**Option B: Use a default username**
```sql
ALTER TABLE profiles
ALTER COLUMN username SET DEFAULT 'temp_user';

-- Then users can update later
```

**Option C: Create profiles manually**
```sql
-- For each user that failed to sign up:
INSERT INTO profiles (id, username, role)
VALUES (
  '<user_uuid_from_auth.users>',
  'user_<short_id>',
  'creator'
);
```

---

**Status:** Migration 010 created and ready to run
**Next Step:** Run the migration in Supabase SQL Editor
**Time to Fix:** 2 minutes
