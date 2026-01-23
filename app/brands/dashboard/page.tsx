'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createBrowserClient } from '@/lib/supabase/client'
import { getUserRole } from '@/lib/auth/role-checker'
import { motion } from 'framer-motion'

interface BrandAnalytics {
  total_campaigns: number
  total_submissions: number
  total_views: number
  total_reach: number // Total views across all campaigns
  budget_remaining: number
  avg_views_per_submission: number
  unique_creators: number
}

interface Campaign {
  id: string
  brand_name: string
  total_pool: number
  remaining_pool: number
  status: string
  created_at: string
  cpm_rate: number
}

export default function BrandDashboard() {
  const router = useRouter()
  const [analytics, setAnalytics] = useState<BrandAnalytics | null>(null)
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    loadBrandData()
  }, [])

  const loadBrandData = async () => {
    const supabase = createBrowserClient()

    try {
      // 1. Get current user
      const { data: { user }, error: userError } = await supabase.auth.getUser()

      if (userError || !user) {
        console.error('[Brand Dashboard] Not authenticated:', userError)
        router.push('/auth/login')
        return
      }

      console.log('[Brand Dashboard] Loading data for user:', user.id)

      // 2. Verify user is a brand using get_user_role helper
      const role = await getUserRole()
      console.log('[Brand Dashboard] User role:', role)

      if (role !== 'brand') {
        console.error('[Brand Dashboard] User is not a brand, redirecting...')
        router.push('/dashboard') // Redirect creators to their dashboard
        return
      }

      // 3. Fetch all active campaigns for this brand
      const { data: campaignsData, error: campaignsError } = await supabase
        .from('campaigns')
        .select('*')
        .eq('brand_id', user.id)
        .eq('status', 'active')
        .order('created_at', { ascending: false })

      if (campaignsError) {
        console.error('[Brand Dashboard] Error fetching campaigns:', campaignsError)
        setError('Failed to load campaigns')
      } else {
        console.log('[Brand Dashboard] Loaded campaigns:', campaignsData?.length || 0)
        setCampaigns(campaignsData || [])
      }

      // 4. Calculate Total Reach (sum of views from submissions)
      const { data: submissionsData, error: submissionsError } = await supabase
        .from('submissions')
        .select('views_count, campaign_id')
        .in('campaign_id', (campaignsData || []).map(c => c.id))
        .eq('status', 'active')

      let totalReach = 0
      if (submissionsData) {
        totalReach = submissionsData.reduce((sum, sub) => sum + (sub.views_count || 0), 0)
      }

      if (submissionsError) {
        console.error('[Brand Dashboard] Error fetching submissions:', submissionsError)
      }

      // 5. Calculate Budget Remaining (sum of remaining_pool)
      const budgetRemaining = (campaignsData || []).reduce(
        (sum, campaign) => sum + (campaign.remaining_pool || 0),
        0
      )

      // 6. Calculate analytics
      const analyticsData: BrandAnalytics = {
        total_campaigns: campaignsData?.length || 0,
        total_submissions: submissionsData?.length || 0,
        total_views: totalReach,
        total_reach: totalReach,
        budget_remaining: budgetRemaining,
        avg_views_per_submission: submissionsData && submissionsData.length > 0
          ? totalReach / submissionsData.length
          : 0,
        unique_creators: new Set(submissionsData?.map(s => s.campaign_id)).size || 0
      }

      console.log('[Brand Dashboard] Analytics:', analyticsData)
      setAnalytics(analyticsData)

    } catch (err) {
      console.error('[Brand Dashboard] Unexpected error:', err)
      setError('An unexpected error occurred')
    } finally {
      setLoading(false)
    }
  }

  const calculateTotalSpent = () => {
    // Calculate total spent from all campaigns
    return campaigns.reduce((sum, c) => sum + (c.total_pool - c.remaining_pool), 0)
  }

  const calculateCPM = () => {
    const totalSpent = calculateTotalSpent()
    if (!analytics || analytics.total_reach === 0) return 0
    return (totalSpent / analytics.total_reach) * 1000
  }

  const calculateBrandSafetyScore = () => {
    // Mock calculation - in production this would come from fraud detection
    return 94.2
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-[#00FF88] mx-auto"></div>
          <p className="mt-4 neon-green text-lg font-semibold">Loading Analytics War Room...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="glass p-8 text-center max-w-md">
          <div className="text-6xl mb-4">⚠️</div>
          <h2 className="text-2xl font-bold mb-2">Error Loading Dashboard</h2>
          <p className="text-white/60 mb-4">{error}</p>
          <button onClick={loadBrandData} className="btn-primary">
            Try Again
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      {/* Navigation */}
      <nav className="glass border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <h1 className="text-2xl font-bold gradient-text">Analytics War Room</h1>
            <div className="flex gap-4">
              <Link href="/brands/create-campaign" className="btn-primary">
                + New Campaign
              </Link>
              <Link href="/brands/campaigns" className="btn-glass">
                All Campaigns
              </Link>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Hero Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {/* Total Reach Meter */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass p-6 relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-[#00FF88]/10 rounded-full blur-2xl"></div>
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-2">
                <p className="text-white/60 text-sm">Total Reach</p>
                <div className="w-2 h-2 bg-[#00FF88] rounded-full animate-pulse"></div>
              </div>
              <p className="text-4xl font-bold neon-green mb-2">
                {(analytics?.total_reach || 0).toLocaleString()}
              </p>
              <p className="text-xs text-white/40">views across all campaigns</p>
              <p className="text-xs text-white/50 mt-1">
                From {analytics?.total_submissions || 0} active submissions
              </p>
            </div>
          </motion.div>

          {/* Budget Remaining */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="glass p-6 relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-[#8B5CF6]/10 rounded-full blur-2xl"></div>
            <div className="relative z-10">
              <p className="text-white/60 text-sm mb-2">Budget Remaining</p>
              <p className="text-4xl font-bold neon-purple mb-2">
                ₦{(analytics?.budget_remaining || 0).toLocaleString()}
              </p>
              <p className="text-xs text-white/40">available for campaigns</p>
              <p className="text-xs text-white/50 mt-1">
                Across {analytics?.total_campaigns || 0} active campaigns
              </p>
            </div>
          </motion.div>

          {/* Avg CPM / Cost Efficiency */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="glass p-6 relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-2xl"></div>
            <div className="relative z-10">
              <p className="text-white/60 text-sm mb-2">Avg CPM</p>
              <p className="text-4xl font-bold text-blue-400 mb-2">
                ₦{calculateCPM().toFixed(2)}
              </p>
              <p className="text-xs text-white/40">per 1000 views</p>
              <p className="text-xs neon-green mt-1">
                ✓ Cost: ₦{calculateTotalSpent().toLocaleString()}
              </p>
            </div>
          </motion.div>
        </div>

        {/* Secondary Metrics Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <div className="glass-hover p-4">
            <p className="text-white/60 text-xs mb-1">Active Campaigns</p>
            <p className="text-2xl font-bold">{analytics?.total_campaigns || 0}</p>
            <p className="text-xs text-white/40 mt-1">running now</p>
          </div>
          <div className="glass-hover p-4">
            <p className="text-white/60 text-xs mb-1">Total Spent</p>
            <p className="text-2xl font-bold neon-green">
              ₦{calculateTotalSpent().toLocaleString()}
            </p>
            <p className="text-xs text-white/40 mt-1">on campaigns</p>
          </div>
          <div className="glass-hover p-4">
            <p className="text-white/60 text-xs mb-1">Active Submissions</p>
            <p className="text-2xl font-bold">{analytics?.total_submissions || 0}</p>
            <p className="text-xs text-white/40 mt-1">content pieces</p>
          </div>
          <div className="glass-hover p-4">
            <p className="text-white/60 text-xs mb-1">Avg Views/Post</p>
            <p className="text-2xl font-bold">
              {Math.round(analytics?.avg_views_per_submission || 0).toLocaleString()}
            </p>
            <p className="text-xs text-white/40 mt-1">per submission</p>
          </div>
        </div>

        {/* Active Campaigns Section */}
        <div className="mb-8">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-2xl font-bold">Active Campaigns</h2>
            <Link href="/brands/campaigns" className="text-sm neon-green hover:text-[#00D4AA]">
              View All →
            </Link>
          </div>

          {campaigns.length === 0 ? (
            <div className="glass p-12 text-center">
              <div className="text-6xl mb-4">🚀</div>
              <h3 className="text-xl font-bold mb-2">Ready to Launch Your First Campaign?</h3>
              <p className="text-white/60 mb-6">
                Create a campaign and watch creators amplify your brand
              </p>
              <Link href="/brands/create-campaign" className="btn-primary inline-block">
                Create Campaign
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {campaigns.map((campaign) => {
                const poolUsed = ((campaign.total_pool - campaign.remaining_pool) / campaign.total_pool) * 100

                return (
                  <div key={campaign.id} className="quest-card p-6">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-xl font-bold mb-1">{campaign.brand_name}</h3>
                        <span className="text-xs px-3 py-1 rounded-full bg-green-500/20 text-green-400 border border-green-500/30">
                          {campaign.status.toUpperCase()}
                        </span>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-white/60">Budget</p>
                        <p className="text-2xl font-bold neon-green">
                          ₦{campaign.total_pool.toLocaleString()}
                        </p>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="mb-4">
                      <div className="flex justify-between text-xs text-white/60 mb-1">
                        <span>Pool Utilization</span>
                        <span>{poolUsed.toFixed(1)}%</span>
                      </div>
                      <div className="relative h-2 bg-white/10 rounded-full overflow-hidden">
                        <div
                          className="progress-neon absolute left-0 top-0 h-full"
                          style={{ width: `${poolUsed}%` }}
                        ></div>
                      </div>
                    </div>

                    <div className="flex justify-between items-center">
                      <div className="flex gap-4 text-sm">
                        <div>
                          <p className="text-white/60">CPM Rate</p>
                          <p className="font-semibold">₦{campaign.cpm_rate}</p>
                        </div>
                        <div>
                          <p className="text-white/60">Remaining</p>
                          <p className="font-semibold neon-green">
                            ₦{campaign.remaining_pool.toLocaleString()}
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Link
                          href={`/brands/campaigns/${campaign.id}/review`}
                          className="btn-primary text-sm px-4 py-2"
                        >
                          Review Creators
                        </Link>
                        <Link
                          href={`/brands/campaigns/${campaign.id}`}
                          className="btn-glass text-sm"
                        >
                          View Details →
                        </Link>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Performance Insights */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Top Performing Creators */}
          <div className="glass p-6">
            <h3 className="text-xl font-bold mb-4">Creator Leaderboard</h3>
            <p className="text-white/60 text-sm mb-4">Coming soon: See which creators drive the most views</p>
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="glass-hover p-3 flex justify-between items-center opacity-50">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-r from-purple-600 to-pink-600 rounded-full"></div>
                    <div>
                      <p className="font-semibold">Creator #{i}</p>
                      <p className="text-xs text-white/60">Coming soon</p>
                    </div>
                  </div>
                  <p className="text-sm neon-green">---</p>
                </div>
              ))}
            </div>
          </div>

          {/* Asset Performance */}
          <div className="glass p-6">
            <h3 className="text-xl font-bold mb-4">Asset Performance</h3>
            <p className="text-white/60 text-sm mb-4">Track which creative assets perform best</p>
            <div className="space-y-3">
              {['Hashtag #1', 'Hook Video', 'Brand Logo'].map((asset, i) => (
                <div key={i} className="glass-hover p-3 opacity-50">
                  <div className="flex justify-between items-center mb-2">
                    <p className="font-semibold text-sm">{asset}</p>
                    <p className="text-xs text-white/60">Coming soon</p>
                  </div>
                  <div className="h-1 bg-white/10 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-purple-600 to-blue-600 w-0"></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
