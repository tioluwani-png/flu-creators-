-- DIAGNOSTIC SCRIPT: Check your Supabase database schema
-- Run this in Supabase SQL Editor to see what's actually in your database
-- This will help identify what migrations are missing

-- ============================================================================
-- PART 1: CHECK IF TABLES EXIST
-- ============================================================================
SELECT 'Table Existence Check' as check_type;

SELECT
  tablename,
  CASE
    WHEN tablename IN ('profiles', 'campaigns', 'submissions', 'fraud_alerts', 'transactions') THEN '✓ EXISTS'
    ELSE '✗ MISSING'
  END as status
FROM pg_tables
WHERE schemaname = 'public'
AND tablename IN ('profiles', 'campaigns', 'submissions', 'fraud_alerts', 'transactions', 'view_history', 'view_tracking_history', 'platform_wallet')
ORDER BY tablename;

-- ============================================================================
-- PART 2: CHECK PROFILES TABLE SCHEMA
-- ============================================================================
SELECT 'Profiles Table Schema' as check_type;

SELECT
  column_name,
  data_type,
  is_nullable,
  column_default,
  CASE
    WHEN column_name IN ('id', 'username', 'wallet_balance', 'tier_level', 'total_views_generated', 'created_at', 'updated_at') THEN '✓ REQUIRED'
    WHEN column_name IN ('bio', 'role') THEN '○ OPTIONAL'
    ELSE '? UNKNOWN'
  END as importance
FROM information_schema.columns
WHERE table_name = 'profiles'
ORDER BY ordinal_position;

-- ============================================================================
-- PART 3: CHECK IF USERNAME COLUMN EXISTS
-- ============================================================================
SELECT 'Username Column Check' as check_type;

SELECT
  CASE
    WHEN EXISTS (
      SELECT 1
      FROM information_schema.columns
      WHERE table_name = 'profiles'
      AND column_name = 'username'
    ) THEN '✓ username column EXISTS'
    ELSE '✗ username column MISSING - RUN MIGRATION 010'
  END as username_status;

-- ============================================================================
-- PART 4: CHECK IF ROLE COLUMN EXISTS
-- ============================================================================
SELECT 'Role Column Check' as check_type;

SELECT
  CASE
    WHEN EXISTS (
      SELECT 1
      FROM information_schema.columns
      WHERE table_name = 'profiles'
      AND column_name = 'role'
    ) THEN '✓ role column EXISTS'
    ELSE '✗ role column MISSING - RUN MIGRATION 005'
  END as role_status;

-- ============================================================================
-- PART 5: CHECK IF BRAND_ID COLUMN EXISTS IN CAMPAIGNS
-- ============================================================================
SELECT 'Brand ID Column Check' as check_type;

SELECT
  CASE
    WHEN EXISTS (
      SELECT 1
      FROM information_schema.columns
      WHERE table_name = 'campaigns'
      AND column_name = 'brand_id'
    ) THEN '✓ brand_id column EXISTS in campaigns'
    ELSE '✗ brand_id column MISSING - RUN MIGRATION 007'
  END as brand_id_status;

-- ============================================================================
-- PART 6: CHECK CONSTRAINTS ON PROFILES.USERNAME
-- ============================================================================
SELECT 'Username Constraints Check' as check_type;

SELECT
  constraint_name,
  constraint_type,
  CASE
    WHEN constraint_type = 'UNIQUE' THEN '✓ Prevents duplicate usernames'
    WHEN constraint_type = 'PRIMARY KEY' THEN 'ℹ Primary key on id'
    WHEN constraint_type = 'FOREIGN KEY' THEN 'ℹ Foreign key constraint'
    WHEN constraint_type = 'CHECK' THEN '✓ Validation constraint'
    ELSE constraint_type
  END as description
FROM information_schema.table_constraints
WHERE table_name = 'profiles'
ORDER BY constraint_type;

-- ============================================================================
-- PART 7: CHECK EXISTING PROFILES
-- ============================================================================
SELECT 'Existing Profiles Count' as check_type;

SELECT
  COUNT(*) as total_profiles,
  COUNT(username) as profiles_with_username,
  COUNT(role) as profiles_with_role,
  COUNT(*) - COUNT(username) as profiles_missing_username,
  COUNT(*) - COUNT(role) as profiles_missing_role
FROM profiles;

-- ============================================================================
-- PART 8: CHECK SAMPLE PROFILES
-- ============================================================================
SELECT 'Sample Profiles' as check_type;

SELECT
  id,
  COALESCE(username, '⚠ NULL') as username,
  COALESCE(role::text, '⚠ NULL') as role,
  wallet_balance,
  tier_level,
  created_at
FROM profiles
ORDER BY created_at DESC
LIMIT 5;

-- ============================================================================
-- PART 9: CHECK RLS POLICIES
-- ============================================================================
SELECT 'RLS Policies on Profiles' as check_type;

SELECT
  policyname,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE tablename = 'profiles';

-- ============================================================================
-- PART 10: CHECK MIGRATIONS APPLIED
-- ============================================================================
SELECT 'Applied Migrations' as check_type;

SELECT
  version,
  name,
  executed_at
FROM supabase_migrations.schema_migrations
ORDER BY version;

-- ============================================================================
-- SUMMARY & RECOMMENDATIONS
-- ============================================================================
SELECT 'SUMMARY' as check_type;

SELECT
  'Required Migrations' as category,
  CASE
    WHEN NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'username')
    THEN '🔴 RUN MIGRATION 010 (username column missing)'
    WHEN NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'role')
    THEN '🔴 RUN MIGRATION 005 (role column missing)'
    WHEN NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'campaigns' AND column_name = 'brand_id')
    THEN '🔴 RUN MIGRATION 007 (brand_id column missing)'
    ELSE '✅ All critical columns exist'
  END as recommendation

UNION ALL

SELECT
  'Profile Creation Status' as category,
  CASE
    WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'username' AND is_nullable = 'NO')
    THEN '✅ Ready - username column exists and is required'
    WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'username' AND is_nullable = 'YES')
    THEN '⚠️ Warning - username exists but is nullable'
    ELSE '🔴 ERROR - username column does not exist'
  END as recommendation;

-- ============================================================================
-- QUICK FIX COMMAND (if username is missing)
-- ============================================================================
SELECT 'Quick Fix Command' as check_type;

SELECT
  CASE
    WHEN NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'username')
    THEN 'Copy and run the contents of: supabase/migrations/010_fix_profiles_username.sql'
    ELSE 'No fix needed - username column exists!'
  END as instruction;
