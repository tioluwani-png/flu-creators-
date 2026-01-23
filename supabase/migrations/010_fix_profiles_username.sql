-- Fix profiles table to ensure username column exists
-- Migration: 010_fix_profiles_username.sql
-- This handles cases where the profiles table was created without username

BEGIN;

-- Add username column if it doesn't exist
-- Make it nullable first, then we'll populate it and add constraints
ALTER TABLE profiles
ADD COLUMN IF NOT EXISTS username TEXT;

-- Update existing profiles without usernames
-- Generate username from id if null
UPDATE profiles
SET username = 'user_' || substring(id::text, 1, 8)
WHERE username IS NULL;

-- Now make it NOT NULL and UNIQUE
-- Drop existing constraint if it exists
ALTER TABLE profiles
DROP CONSTRAINT IF EXISTS profiles_username_key;

-- Add NOT NULL constraint
ALTER TABLE profiles
ALTER COLUMN username SET NOT NULL;

-- Add UNIQUE constraint
ALTER TABLE profiles
ADD CONSTRAINT profiles_username_key UNIQUE (username);

-- Create index for faster username lookups
CREATE INDEX IF NOT EXISTS idx_profiles_username ON profiles(username);

COMMIT;

COMMENT ON COLUMN profiles.username IS 'Unique username for the user, auto-generated from user ID if not provided';
