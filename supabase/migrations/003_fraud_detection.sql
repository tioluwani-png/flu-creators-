-- Add fraud detection fields to submissions table
ALTER TABLE submissions
ADD COLUMN IF NOT EXISTS is_flagged BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS fraud_score INTEGER DEFAULT 0 CHECK (fraud_score >= 0 AND fraud_score <= 100),
ADD COLUMN IF NOT EXISTS last_view_count BIGINT DEFAULT 0,
ADD COLUMN IF NOT EXISTS last_view_check_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS likes_count BIGINT DEFAULT 0,
ADD COLUMN IF NOT EXISTS comments_count BIGINT DEFAULT 0,
ADD COLUMN IF NOT EXISTS shares_count BIGINT DEFAULT 0,
ADD COLUMN IF NOT EXISTS flag_reason TEXT,
ADD COLUMN IF NOT EXISTS flagged_at TIMESTAMPTZ;

-- Create index for flagged submissions
CREATE INDEX IF NOT EXISTS idx_submissions_is_flagged ON submissions(is_flagged) WHERE is_flagged = TRUE;
CREATE INDEX IF NOT EXISTS idx_submissions_fraud_score ON submissions(fraud_score) WHERE fraud_score > 0;

-- Create fraud_alerts table for admin notifications
CREATE TABLE IF NOT EXISTS fraud_alerts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  submission_id UUID NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
  campaign_id UUID NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
  alert_type TEXT NOT NULL CHECK (alert_type IN ('high_velocity', 'low_engagement', 'suspicious_drain', 'high_fraud_score')),
  severity TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  description TEXT NOT NULL,
  metadata JSONB DEFAULT '{}',
  is_resolved BOOLEAN DEFAULT FALSE,
  resolved_at TIMESTAMPTZ,
  resolved_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Create index for unresolved alerts
CREATE INDEX IF NOT EXISTS idx_fraud_alerts_unresolved ON fraud_alerts(is_resolved, created_at DESC) WHERE is_resolved = FALSE;
CREATE INDEX IF NOT EXISTS idx_fraud_alerts_severity ON fraud_alerts(severity, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_fraud_alerts_submission ON fraud_alerts(submission_id);

-- Create view_history table to track velocity
CREATE TABLE IF NOT EXISTS view_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  submission_id UUID NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
  views_count BIGINT NOT NULL,
  likes_count BIGINT DEFAULT 0,
  comments_count BIGINT DEFAULT 0,
  shares_count BIGINT DEFAULT 0,
  checked_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Create index for view history queries
CREATE INDEX IF NOT EXISTS idx_view_history_submission ON view_history(submission_id, checked_at DESC);

-- Function to calculate velocity (views gained in time period)
CREATE OR REPLACE FUNCTION calculate_view_velocity(
  p_submission_id UUID,
  p_minutes INTEGER DEFAULT 15
)
RETURNS TABLE(
  views_gained BIGINT,
  time_period_minutes INTEGER,
  velocity_per_hour NUMERIC,
  is_high_velocity BOOLEAN
)
LANGUAGE plpgsql
AS $$
DECLARE
  v_current_views BIGINT;
  v_previous_views BIGINT;
  v_time_diff INTEGER;
BEGIN
  -- Get current view count
  SELECT views_count INTO v_current_views
  FROM submissions
  WHERE id = p_submission_id;

  -- Get view count from specified minutes ago
  SELECT views_count INTO v_previous_views
  FROM view_history
  WHERE submission_id = p_submission_id
    AND checked_at >= NOW() - INTERVAL '1 minute' * p_minutes
  ORDER BY checked_at ASC
  LIMIT 1;

  -- If no previous record, return current views
  IF v_previous_views IS NULL THEN
    v_previous_views := 0;
  END IF;

  -- Calculate velocity
  RETURN QUERY SELECT
    v_current_views - v_previous_views AS views_gained,
    p_minutes AS time_period_minutes,
    ROUND(((v_current_views - v_previous_views)::NUMERIC / p_minutes) * 60, 2) AS velocity_per_hour,
    (v_current_views - v_previous_views) > 5000 AS is_high_velocity;
END;
$$;

-- Function to calculate engagement ratio
CREATE OR REPLACE FUNCTION calculate_engagement_ratio(
  p_submission_id UUID
)
RETURNS TABLE(
  views_count BIGINT,
  likes_count BIGINT,
  engagement_ratio NUMERIC,
  is_low_engagement BOOLEAN
)
LANGUAGE plpgsql
AS $$
DECLARE
  v_views BIGINT;
  v_likes BIGINT;
  v_ratio NUMERIC;
BEGIN
  SELECT s.views_count, s.likes_count
  INTO v_views, v_likes
  FROM submissions s
  WHERE s.id = p_submission_id;

  -- Calculate ratio (avoid division by zero)
  IF v_views > 0 THEN
    v_ratio := v_likes::NUMERIC / v_views::NUMERIC;
  ELSE
    v_ratio := 0;
  END IF;

  RETURN QUERY SELECT
    v_views,
    v_likes,
    ROUND(v_ratio, 6) AS engagement_ratio,
    (v_views >= 10000 AND v_ratio < 0.005) AS is_low_engagement;
END;
$$;

-- Function to flag submission and pause payout
CREATE OR REPLACE FUNCTION flag_submission(
  p_submission_id UUID,
  p_fraud_score INTEGER,
  p_flag_reason TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Update submission
  UPDATE submissions
  SET
    is_flagged = TRUE,
    fraud_score = p_fraud_score,
    flag_reason = p_flag_reason,
    flagged_at = NOW(),
    status = 'rejected' -- Pause payout by rejecting
  WHERE id = p_submission_id;

  RETURN TRUE;

EXCEPTION
  WHEN OTHERS THEN
    RAISE EXCEPTION 'Failed to flag submission: %', SQLERRM;
    RETURN FALSE;
END;
$$;

-- Function to create fraud alert
CREATE OR REPLACE FUNCTION create_fraud_alert(
  p_submission_id UUID,
  p_campaign_id UUID,
  p_alert_type TEXT,
  p_severity TEXT,
  p_description TEXT,
  p_metadata JSONB DEFAULT '{}'
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_alert_id UUID;
BEGIN
  INSERT INTO fraud_alerts (
    submission_id,
    campaign_id,
    alert_type,
    severity,
    description,
    metadata
  )
  VALUES (
    p_submission_id,
    p_campaign_id,
    p_alert_type,
    p_severity,
    p_description,
    p_metadata
  )
  RETURNING id INTO v_alert_id;

  RETURN v_alert_id;
END;
$$;

-- Function to check for suspicious campaign drain
CREATE OR REPLACE FUNCTION check_suspicious_drain(
  p_campaign_id UUID,
  p_hours INTEGER DEFAULT 24
)
RETURNS TABLE(
  campaign_id UUID,
  total_pool NUMERIC,
  remaining_pool NUMERIC,
  drained_amount NUMERIC,
  drain_percentage NUMERIC,
  is_suspicious BOOLEAN
)
LANGUAGE plpgsql
AS $$
DECLARE
  v_total NUMERIC;
  v_remaining NUMERIC;
  v_drained NUMERIC;
  v_percentage NUMERIC;
BEGIN
  SELECT c.total_pool, c.remaining_pool
  INTO v_total, v_remaining
  FROM campaigns c
  WHERE c.id = p_campaign_id;

  v_drained := v_total - v_remaining;
  v_percentage := (v_drained / v_total) * 100;

  RETURN QUERY SELECT
    p_campaign_id,
    v_total,
    v_remaining,
    v_drained,
    ROUND(v_percentage, 2) AS drain_percentage,
    (v_total > 50000 AND v_percentage > 50) AS is_suspicious;
END;
$$;

-- Enable Row Level Security on new tables
ALTER TABLE fraud_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE view_history ENABLE ROW LEVEL SECURITY;

-- RLS Policies for fraud_alerts
CREATE POLICY "Admins can view all alerts"
  ON fraud_alerts FOR SELECT
  USING (true); -- In production, check for admin role

CREATE POLICY "Admins can update alerts"
  ON fraud_alerts FOR UPDATE
  USING (true); -- In production, check for admin role

-- RLS Policies for view_history
CREATE POLICY "System can insert view history"
  ON view_history FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Users can view own submission history"
  ON view_history FOR SELECT
  USING (
    submission_id IN (
      SELECT id FROM submissions WHERE creator_id = auth.uid()
    )
  );

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION calculate_view_velocity TO authenticated;
GRANT EXECUTE ON FUNCTION calculate_engagement_ratio TO authenticated;
GRANT EXECUTE ON FUNCTION flag_submission TO authenticated;
GRANT EXECUTE ON FUNCTION create_fraud_alert TO authenticated;
GRANT EXECUTE ON FUNCTION check_suspicious_drain TO authenticated;

-- Add comments
COMMENT ON COLUMN submissions.is_flagged IS 'Whether the submission has been flagged for potential fraud';
COMMENT ON COLUMN submissions.fraud_score IS 'Fraud score from 0-100, higher means more suspicious';
COMMENT ON COLUMN submissions.last_view_count IS 'Previous view count for velocity calculation';
COMMENT ON COLUMN submissions.last_view_check_at IS 'Timestamp of last view count check';
COMMENT ON TABLE fraud_alerts IS 'Fraud alerts for admin review';
COMMENT ON TABLE view_history IS 'Historical view counts for velocity tracking';
