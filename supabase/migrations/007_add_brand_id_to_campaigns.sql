-- Add brand_id to campaigns table
-- Migration: 007_add_brand_id_to_campaigns.sql

-- Add brand_id column to campaigns table
ALTER TABLE campaigns
ADD COLUMN IF NOT EXISTS brand_id UUID REFERENCES profiles(id) ON DELETE CASCADE;

-- Create index for faster brand queries
CREATE INDEX IF NOT EXISTS idx_campaigns_brand_id ON campaigns(brand_id);

-- Update existing campaigns to set brand_id (for testing)
-- In production, you'd want to migrate this data properly
-- For now, we'll leave it NULL and brands will need to create new campaigns

-- Update RLS policy for campaigns
-- Drop old policy
DROP POLICY IF EXISTS "Authenticated users can create campaigns" ON campaigns;

-- Create new policy that requires brand role
CREATE POLICY "Brands can create campaigns"
ON campaigns
FOR INSERT
WITH CHECK (
  auth.uid() IS NOT NULL AND
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role = 'brand'
  )
);

-- Brands can view their own campaigns
DROP POLICY IF EXISTS "Campaign creators can update their campaigns" ON campaigns;

CREATE POLICY "Brands can view own campaigns"
ON campaigns
FOR SELECT
USING (
  brand_id = auth.uid() OR
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role = 'creator'
  )
);

-- Brands can update their own campaigns
CREATE POLICY "Brands can update own campaigns"
ON campaigns
FOR UPDATE
USING (brand_id = auth.uid());

-- Brands can delete their own campaigns
CREATE POLICY "Brands can delete own campaigns"
ON campaigns
FOR DELETE
USING (brand_id = auth.uid());

COMMENT ON COLUMN campaigns.brand_id IS 'Reference to the brand (profiles.id) who created this campaign';
