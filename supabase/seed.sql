-- Seed Data for Flu Creators Development
-- Run this in Supabase SQL Editor after running migrations

-- Create test user profiles (you'll need to create auth users first via the app)
-- These are example profile updates for users that sign up

-- Sample Campaigns
INSERT INTO campaigns (brand_name, total_pool, remaining_pool, cpm_rate, assets_json, status) VALUES
  (
    'Nike Sportswear',
    50000.00,
    45000.00,
    15.50,
    '{
      "logo_url": "https://example.com/nike-logo.png",
      "guidelines": "Create authentic fitness content featuring Nike products",
      "hashtags": ["#JustDoIt", "#NikeNaija", "#FitnessGoals"],
      "dos": ["Show product in action", "Include call to action", "Be authentic"],
      "donts": ["Use competitor products", "Make false claims"]
    }',
    'active'
  ),
  (
    'MTN Nigeria',
    100000.00,
    95000.00,
    20.00,
    '{
      "logo_url": "https://example.com/mtn-logo.png",
      "guidelines": "Showcase MTN data plans and network coverage",
      "hashtags": ["#MTNNigeria", "#EverywherYouGo", "#DataIsLife"],
      "dos": ["Highlight network speed", "Show real usage scenarios"],
      "donts": ["Compare with competitors negatively"]
    }',
    'active'
  ),
  (
    'Indomie Nigeria',
    75000.00,
    70000.00,
    12.00,
    '{
      "logo_url": "https://example.com/indomie-logo.png",
      "guidelines": "Create fun cooking and lifestyle content with Indomie",
      "hashtags": ["#IndomieLovers", "#NaijaFood", "#QuickMeals"],
      "dos": ["Show preparation process", "Be creative", "Show enjoyment"],
      "donts": ["Show unhygienic preparation"]
    }',
    'active'
  ),
  (
    'Tecno Mobile',
    60000.00,
    55000.00,
    18.00,
    '{
      "logo_url": "https://example.com/tecno-logo.png",
      "guidelines": "Showcase Tecno smartphone features and camera quality",
      "hashtags": ["#TecnoMobile", "#StopAtNothing", "#TechInNaija"],
      "dos": ["Highlight camera features", "Show performance", "Be innovative"],
      "donts": ["Show device damage or malfunction"]
    }',
    'active'
  ),
  (
    'Coca-Cola Nigeria',
    120000.00,
    110000.00,
    25.00,
    '{
      "logo_url": "https://example.com/coca-cola-logo.png",
      "guidelines": "Create refreshing lifestyle content with Coca-Cola",
      "hashtags": ["#TasteTheFeeling", "#CocaColaNaija", "#ShareACoke"],
      "dos": ["Show social moments", "Highlight refreshment", "Be positive"],
      "donts": ["Show excessive consumption", "Target minors"]
    }',
    'active'
  );

-- Sample tier level distribution comment
-- Bronze: 0 - 99,999 views
-- Silver: 100,000 - 999,999 views
-- Gold: 1,000,000 - 4,999,999 views
-- Platinum: 5,000,000 - 9,999,999 views
-- Diamond: 10,000,000+ views

-- You can update test profiles manually after creation:
-- UPDATE profiles
-- SET
--   bio = 'Content creator passionate about tech and lifestyle',
--   wallet_balance = 5000.00,
--   total_views_generated = 50000,
--   tier_level = 'bronze'
-- WHERE id = 'your-user-id';

-- Example: Create a test submission (after you have a user and campaign)
-- INSERT INTO submissions (creator_id, campaign_id, video_url, status, views_count, total_earned, locked_funds)
-- VALUES (
--   'your-user-id',
--   (SELECT id FROM campaigns WHERE brand_name = 'Nike Sportswear' LIMIT 1),
--   'https://youtube.com/watch?v=example',
--   'active',
--   5000,
--   77.50,
--   150.00
-- );

-- Function to generate random test data
CREATE OR REPLACE FUNCTION generate_test_campaign(
  p_brand_name TEXT,
  p_total_pool DECIMAL,
  p_cpm_rate DECIMAL
)
RETURNS UUID
LANGUAGE plpgsql
AS $$
DECLARE
  v_campaign_id UUID;
BEGIN
  INSERT INTO campaigns (brand_name, total_pool, remaining_pool, cpm_rate, assets_json, status)
  VALUES (
    p_brand_name,
    p_total_pool,
    p_total_pool * 0.9, -- 90% remaining
    p_cpm_rate,
    jsonb_build_object(
      'guidelines', 'Create engaging content for ' || p_brand_name,
      'hashtags', ARRAY['#' || replace(p_brand_name, ' ', '')]
    ),
    'active'
  )
  RETURNING id INTO v_campaign_id;

  RETURN v_campaign_id;
END;
$$;

-- Example usage:
-- SELECT generate_test_campaign('Test Brand', 10000.00, 15.00);

COMMENT ON TABLE campaigns IS 'Brand campaigns with CPM-based pricing';
COMMENT ON TABLE profiles IS 'Creator profiles with wallet and tier information';
COMMENT ON TABLE submissions IS 'Video submissions linked to campaigns';
COMMENT ON FUNCTION lock_campaign_funds IS 'Securely locks funds when video is submitted';
COMMENT ON FUNCTION release_funds_to_creator IS 'Releases funds to creator wallet as views are verified';
