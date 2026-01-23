-- Add user role column to profiles table
-- Migration: 005_add_user_roles.sql

-- Create enum type for user roles
CREATE TYPE user_role AS ENUM ('creator', 'brand');

-- Add role column to profiles table
ALTER TABLE profiles
ADD COLUMN role user_role DEFAULT 'creator';

-- Add index for faster role-based queries
CREATE INDEX idx_profiles_role ON profiles(role);

-- Update RLS policies to respect role-based access
-- Brands can only see their own campaigns
CREATE POLICY "Brands can view their own campaigns"
ON campaigns
FOR SELECT
USING (
  auth.uid() = brand_id OR
  EXISTS (
    SELECT 1 FROM profiles
    WHERE profiles.id = auth.uid()
    AND profiles.role = 'creator'
  )
);

-- Add platform wallet for fee collection
CREATE TABLE IF NOT EXISTS platform_wallet (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  total_fees DECIMAL(12, 2) DEFAULT 0,
  total_payouts DECIMAL(12, 2) DEFAULT 0,
  balance DECIMAL(12, 2) DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert initial platform wallet record
INSERT INTO platform_wallet (total_fees, total_payouts, balance)
VALUES (0, 0, 0)
ON CONFLICT DO NOTHING;

-- Function to calculate and record platform fees
CREATE OR REPLACE FUNCTION record_platform_fee(
  campaign_budget DECIMAL,
  fee_percentage DECIMAL DEFAULT 0.15
)
RETURNS DECIMAL AS $$
DECLARE
  platform_fee DECIMAL;
BEGIN
  -- Calculate 15% platform fee
  platform_fee := campaign_budget * fee_percentage;

  -- Update platform wallet
  UPDATE platform_wallet
  SET
    total_fees = total_fees + platform_fee,
    balance = balance + platform_fee,
    updated_at = NOW()
  WHERE id = (SELECT id FROM platform_wallet LIMIT 1);

  RETURN platform_fee;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Add brand analytics materialized view for performance
CREATE MATERIALIZED VIEW brand_analytics AS
SELECT
  c.brand_id,
  COUNT(DISTINCT c.id) as total_campaigns,
  COUNT(DISTINCT cs.id) as total_submissions,
  COALESCE(SUM(cs.views_count), 0) as total_views,
  COALESCE(SUM(c.total_pool), 0) as total_spent,
  COALESCE(SUM(c.remaining_pool), 0) as remaining_budget,
  COALESCE(AVG(cs.views_count), 0) as avg_views_per_submission,
  COUNT(DISTINCT cs.creator_id) as unique_creators
FROM campaigns c
LEFT JOIN campaign_submissions cs ON c.id = cs.campaign_id
WHERE c.status = 'active'
GROUP BY c.brand_id;

-- Create index on materialized view
CREATE UNIQUE INDEX idx_brand_analytics_brand_id ON brand_analytics(brand_id);

-- Function to refresh brand analytics
CREATE OR REPLACE FUNCTION refresh_brand_analytics()
RETURNS void AS $$
BEGIN
  REFRESH MATERIALIZED VIEW CONCURRENTLY brand_analytics;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON TABLE platform_wallet IS 'Stores platform fee collection and payout tracking';
COMMENT ON MATERIALIZED VIEW brand_analytics IS 'Aggregated analytics for brand dashboard performance';
