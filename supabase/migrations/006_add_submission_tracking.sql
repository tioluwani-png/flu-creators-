-- Add submission tracking fields to submissions table
-- Migration: 006_add_submission_tracking.sql

-- Note: Submissions table already has views_count and total_earned from migration 001
-- We're adding additional tracking columns for the pay-per-view automation

-- Add submission link column (video_url already exists, but we'll keep this for legacy references)
-- ALTER TABLE submissions ADD COLUMN IF NOT EXISTS submission_link TEXT;
-- Not needed - video_url already serves this purpose

-- Add platform column for tracking which social media platform
ALTER TABLE submissions
ADD COLUMN IF NOT EXISTS platform TEXT CHECK (platform IN ('tiktok', 'instagram', 'youtube'));

-- Add last_view_count for tracking view changes
ALTER TABLE submissions
ADD COLUMN IF NOT EXISTS last_view_count BIGINT DEFAULT 0;

-- Note: views_count and total_earned already exist in the submissions table from migration 001
-- We don't need to add them again

-- Add total_earned to profiles for creator balance tracking
ALTER TABLE profiles
ADD COLUMN IF NOT EXISTS total_earned DECIMAL(12, 2) DEFAULT 0;

-- Create view tracking history table for analytics
CREATE TABLE IF NOT EXISTS view_tracking_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  submission_id UUID REFERENCES submissions(id) ON DELETE CASCADE,
  views_count BIGINT NOT NULL,
  earned_amount DECIMAL(12, 2) NOT NULL,
  tracked_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for faster queries
CREATE INDEX IF NOT EXISTS idx_view_tracking_submission ON view_tracking_history(submission_id);
CREATE INDEX IF NOT EXISTS idx_view_tracking_date ON view_tracking_history(tracked_at);

-- Function to update creator earnings
CREATE OR REPLACE FUNCTION update_creator_earnings(
  p_submission_id UUID,
  p_new_views BIGINT,
  p_cpm_rate DECIMAL
)
RETURNS TABLE(
  views_gained BIGINT,
  earnings_gained DECIMAL,
  total_earned DECIMAL
) AS $$
DECLARE
  v_old_views BIGINT;
  v_views_gained BIGINT;
  v_earnings_gained DECIMAL;
  v_total_earned DECIMAL;
  v_creator_id UUID;
  v_campaign_id UUID;
BEGIN
  -- Get current submission data
  SELECT
    views_count,
    creator_id,
    campaign_id
  INTO
    v_old_views,
    v_creator_id,
    v_campaign_id
  FROM submissions
  WHERE id = p_submission_id;

  -- Calculate new views and earnings
  v_views_gained := p_new_views - v_old_views;
  v_earnings_gained := (v_views_gained * p_cpm_rate) / 1000.0;

  -- Update submission record
  UPDATE submissions
  SET
    last_view_count = views_count,
    views_count = p_new_views,
    total_earned = total_earned + v_earnings_gained,
    updated_at = NOW()
  WHERE id = p_submission_id
  RETURNING total_earned INTO v_total_earned;

  -- Update creator's total earnings
  UPDATE profiles
  SET total_earned = total_earned + v_earnings_gained
  WHERE id = v_creator_id;

  -- Record in history
  INSERT INTO view_tracking_history (
    submission_id,
    views_count,
    earned_amount,
    tracked_at
  ) VALUES (
    p_submission_id,
    p_new_views,
    v_earnings_gained,
    NOW()
  );

  -- Update campaign remaining pool
  UPDATE campaigns
  SET remaining_pool = remaining_pool - v_earnings_gained
  WHERE id = v_campaign_id;

  -- Return results
  RETURN QUERY SELECT v_views_gained, v_earnings_gained, v_total_earned;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to simulate view growth (for testing)
CREATE OR REPLACE FUNCTION simulate_view_growth(
  p_submission_id UUID,
  p_growth_percentage DECIMAL DEFAULT 0.05  -- 5% growth by default
)
RETURNS TABLE(
  old_views BIGINT,
  new_views BIGINT,
  views_gained BIGINT
) AS $$
DECLARE
  v_current_views BIGINT;
  v_min_growth INTEGER;
  v_max_growth INTEGER;
  v_new_views BIGINT;
BEGIN
  -- Get current views
  SELECT views_count INTO v_current_views
  FROM submissions
  WHERE id = p_submission_id;

  -- Calculate random growth (between 1% and 10% of current views, minimum 10 views)
  v_min_growth := GREATEST(10, FLOOR(v_current_views * 0.01));
  v_max_growth := GREATEST(50, FLOOR(v_current_views * 0.10));

  -- Generate random growth
  v_new_views := v_current_views + FLOOR(RANDOM() * (v_max_growth - v_min_growth + 1) + v_min_growth)::BIGINT;

  -- Update the submission
  UPDATE submissions
  SET views_count = v_new_views,
      updated_at = NOW()
  WHERE id = p_submission_id;

  -- Return results
  RETURN QUERY SELECT v_current_views, v_new_views, (v_new_views - v_current_views);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create a materialized view for real-time dashboard stats
CREATE MATERIALIZED VIEW IF NOT EXISTS creator_live_stats AS
SELECT
  s.creator_id,
  COUNT(DISTINCT s.id) as active_submissions,
  COALESCE(SUM(s.views_count), 0) as total_live_views,
  COALESCE(SUM(s.total_earned), 0) as total_earnings,
  COALESCE(AVG(s.views_count), 0) as avg_views_per_submission,
  MAX(s.updated_at) as last_sync
FROM submissions s
WHERE s.status = 'active'
GROUP BY s.creator_id;

-- Index for faster lookups
CREATE UNIQUE INDEX IF NOT EXISTS idx_creator_live_stats ON creator_live_stats(creator_id);

-- Function to refresh creator stats
CREATE OR REPLACE FUNCTION refresh_creator_stats()
RETURNS void AS $$
BEGIN
  REFRESH MATERIALIZED VIEW CONCURRENTLY creator_live_stats;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON TABLE view_tracking_history IS 'Historical tracking of view counts and earnings for analytics';
COMMENT ON FUNCTION update_creator_earnings IS 'Updates creator earnings based on new view counts';
COMMENT ON FUNCTION simulate_view_growth IS 'Simulates view growth for testing purposes';
COMMENT ON MATERIALIZED VIEW creator_live_stats IS 'Real-time creator statistics for dashboard';
