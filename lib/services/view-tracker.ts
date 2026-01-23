import { createBrowserClient } from '@/lib/supabase/client'

export interface ViewUpdate {
  submissionId: string
  oldViews: number
  newViews: number
  viewsGained: number
  earningsGained: number
  totalEarned: number
}

export interface LiveStats {
  totalViews: number
  totalEarnings: number
  activeSubmissions: number
  lastSync: string
}

/**
 * Simulates fetching views from social media platforms
 * In production, this would call actual APIs (TikTok, Instagram, YouTube)
 */
export async function simulateViewScraping(submissionId: string): Promise<number> {
  const supabase = createBrowserClient()

  // Get current views
  const { data: submission } = await supabase
    .from('submissions')
    .select('views_count, video_url')
    .eq('id', submissionId)
    .single()

  if (!submission) {
    throw new Error('Submission not found')
  }

  const currentViews = submission.views_count || 1000 // Start with 1000 if new

  // Simulate view growth (random between 1% and 10%)
  const minGrowth = Math.max(10, Math.floor(currentViews * 0.01))
  const maxGrowth = Math.max(50, Math.floor(currentViews * 0.10))
  const growth = Math.floor(Math.random() * (maxGrowth - minGrowth + 1) + minGrowth)

  const newViews = currentViews + growth

  console.log('[View Tracker] Simulated scraping:', {
    submissionId,
    link: submission.video_url,
    oldViews: currentViews,
    newViews,
    growth
  })

  return newViews
}

/**
 * Updates creator earnings based on new view count
 */
export async function updateCreatorEarnings(
  submissionId: string,
  newViews: number,
  cpmRate: number
): Promise<ViewUpdate> {
  const supabase = createBrowserClient()

  // Call the database function to update earnings
  const { data, error } = await supabase.rpc('update_creator_earnings', {
    p_submission_id: submissionId,
    p_new_views: newViews,
    p_cpm_rate: cpmRate
  })

  if (error) {
    console.error('[View Tracker] Error updating earnings:', error)
    throw error
  }

  const result = data?.[0]

  console.log('[View Tracker] Earnings updated:', {
    submissionId,
    viewsGained: result.views_gained,
    earningsGained: result.earnings_gained,
    totalEarned: result.total_earned
  })

  return {
    submissionId,
    oldViews: newViews - result.views_gained,
    newViews,
    viewsGained: result.views_gained,
    earningsGained: result.earnings_gained,
    totalEarned: result.total_earned
  }
}

/**
 * Tracks views for a single submission
 * Scrapes views and updates earnings
 */
export async function trackSubmissionViews(
  submissionId: string,
  cpmRate: number
): Promise<ViewUpdate> {
  console.log('[View Tracker] Starting tracking for submission:', submissionId)

  // Step 1: Simulate scraping views from social media
  const newViews = await simulateViewScraping(submissionId)

  // Step 2: Update earnings based on new views
  const update = await updateCreatorEarnings(submissionId, newViews, cpmRate)

  return update
}

/**
 * Tracks views for all active submissions in a campaign
 */
export async function trackCampaignSubmissions(campaignId: string): Promise<ViewUpdate[]> {
  const supabase = createBrowserClient()

  console.log('[View Tracker] Tracking all submissions for campaign:', campaignId)

  // Get campaign details and active submissions
  const { data: campaign } = await supabase
    .from('campaigns')
    .select('id, cpm_rate')
    .eq('id', campaignId)
    .single()

  if (!campaign) {
    throw new Error('Campaign not found')
  }

  const { data: submissions } = await supabase
    .from('submissions')
    .select('id, video_url')
    .eq('campaign_id', campaignId)
    .eq('status', 'active')
    .not('video_url', 'is', null)

  if (!submissions || submissions.length === 0) {
    console.log('[View Tracker] No active submissions found')
    return []
  }

  // Track each submission
  const updates: ViewUpdate[] = []
  for (const submission of submissions) {
    try {
      const update = await trackSubmissionViews(submission.id, campaign.cpm_rate)
      updates.push(update)
    } catch (error) {
      console.error('[View Tracker] Error tracking submission:', submission.id, error)
    }
  }

  return updates
}

/**
 * Gets live stats for a creator
 */
export async function getCreatorLiveStats(creatorId: string): Promise<LiveStats> {
  const supabase = createBrowserClient()

  // Try to get from materialized view first (faster)
  const { data: stats } = await supabase
    .from('creator_live_stats')
    .select('*')
    .eq('creator_id', creatorId)
    .single()

  if (stats) {
    return {
      totalViews: stats.total_live_views || 0,
      totalEarnings: stats.total_earnings || 0,
      activeSubmissions: stats.active_submissions || 0,
      lastSync: stats.last_sync || new Date().toISOString()
    }
  }

  // Fallback to direct query
  const { data: submissions } = await supabase
    .from('submissions')
    .select('views_count, total_earned, updated_at')
    .eq('creator_id', creatorId)
    .eq('status', 'active')

  if (!submissions || submissions.length === 0) {
    return {
      totalViews: 0,
      totalEarnings: 0,
      activeSubmissions: 0,
      lastSync: new Date().toISOString()
    }
  }

  const totalViews = submissions.reduce((sum, s) => sum + (s.views_count || 0), 0)
  const totalEarnings = submissions.reduce((sum, s) => sum + (s.total_earned || 0), 0)
  const lastSync = submissions.reduce((latest, s) => {
    const syncDate = new Date(s.updated_at || 0)
    return syncDate > new Date(latest) ? s.updated_at : latest
  }, new Date(0).toISOString())

  return {
    totalViews,
    totalEarnings,
    activeSubmissions: submissions.length,
    lastSync
  }
}

/**
 * Tracks all submissions for a creator (used on dashboard load)
 */
export async function trackCreatorSubmissions(creatorId: string): Promise<ViewUpdate[]> {
  const supabase = createBrowserClient()

  console.log('[View Tracker] Tracking all submissions for creator:', creatorId)

  // Get all active submissions with campaign CPM rates
  const { data: submissions } = await supabase
    .from('submissions')
    .select(`
      id,
      video_url,
      campaigns (
        cpm_rate
      )
    `)
    .eq('creator_id', creatorId)
    .eq('status', 'active')
    .not('video_url', 'is', null)

  if (!submissions || submissions.length === 0) {
    console.log('[View Tracker] No active submissions found for creator')
    return []
  }

  // Track each submission
  const updates: ViewUpdate[] = []
  for (const submission of submissions) {
    try {
      const cpmRate = (submission.campaigns as any)?.cpm_rate || 20
      const update = await trackSubmissionViews(submission.id, cpmRate)
      updates.push(update)
    } catch (error) {
      console.error('[View Tracker] Error tracking submission:', submission.id, error)
    }
  }

  // Refresh materialized view
  await supabase.rpc('refresh_creator_stats')

  return updates
}

/**
 * Calculates earnings from view count
 */
export function calculateEarnings(views: number, cpmRate: number): number {
  return (views * cpmRate) / 1000
}

/**
 * Formats large numbers with K/M suffix
 */
export function formatViewCount(views: number): string {
  if (views >= 1000000) {
    return `${(views / 1000000).toFixed(1)}M`
  }
  if (views >= 1000) {
    return `${(views / 1000).toFixed(1)}K`
  }
  return views.toString()
}

/**
 * Formats currency in Naira
 */
export function formatEarnings(amount: number): string {
  return `₦${amount.toLocaleString('en-NG', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`
}
