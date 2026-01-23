'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { createBrowserClient } from '@/lib/supabase/client'
import Link from 'next/link'

interface CreatorApplication {
  id: string
  creator_id: string
  campaign_id: string
  status: 'pending' | 'approved' | 'declined'
  created_at: string
  creator_profile: {
    id: string
    full_name: string
    avatar_url: string
    tier: 'bronze' | 'silver' | 'gold'
    total_views: number
    avg_cpm: number
  }
  expected_payout: number
}

interface Campaign {
  id: string
  brand_name: string
  total_pool: number
  remaining_pool: number
  cpm_rate: number
  status: string
}

export default function CreatorReviewPage() {
  const router = useRouter()
  const params = useParams()
  const campaignId = params.id as string

  const [campaign, setCampaign] = useState<Campaign | null>(null)
  const [applications, setApplications] = useState<CreatorApplication[]>([])
  const [loading, setLoading] = useState(true)
  const [processingId, setProcessingId] = useState<string | null>(null)

  useEffect(() => {
    loadCampaignAndApplications()
  }, [campaignId])

  const loadCampaignAndApplications = async () => {
    const supabase = createBrowserClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      router.push('/auth/login')
      return
    }

    // Load campaign details
    const { data: campaignData, error: campaignError } = await supabase
      .from('campaigns')
      .select('*')
      .eq('id', campaignId)
      .eq('brand_id', user.id)
      .single()

    if (campaignError || !campaignData) {
      console.error('Campaign not found:', campaignError)
      router.push('/brands/dashboard')
      return
    }

    setCampaign(campaignData)

    // Load pending creator applications
    // Using submissions table with pending status
    const { data: applicationsData } = await supabase
      .from('submissions')
      .select(`
        id,
        creator_id,
        campaign_id,
        status,
        created_at,
        views_count,
        profiles!creator_id (
          id,
          username,
          tier_level,
          total_views_generated
        )
      `)
      .eq('campaign_id', campaignId)
      .eq('status', 'pending')
      .order('created_at', { ascending: false })

    if (applicationsData) {
      // Transform data to match our interface
      const transformedApplications = applicationsData.map((app: any) => ({
        id: app.id,
        creator_id: app.creator_id,
        campaign_id: app.campaign_id,
        status: app.status,
        created_at: app.created_at,
        creator_profile: {
          id: app.profiles?.id || '',
          full_name: app.profiles?.username || 'Unknown Creator',
          avatar_url: app.profiles?.avatar_url || '',
          tier: app.profiles?.tier_level || 'bronze',
          total_views: app.profiles?.total_views_generated || 0,
          avg_cpm: campaignData.cpm_rate
        },
        expected_payout: calculateExpectedPayout(app.views_count || 0, campaignData.cpm_rate)
      }))

      setApplications(transformedApplications)
    }

    setLoading(false)
  }

  const calculateExpectedPayout = (views: number, cpmRate: number) => {
    return (views / 1000) * cpmRate
  }

  const handleApprove = async (application: CreatorApplication) => {
    setProcessingId(application.id)

    const supabase = createBrowserClient()

    try {
      // Update submission status to active
      const { error: updateError } = await supabase
        .from('submissions')
        .update({ status: 'active' })
        .eq('id', application.id)

      if (updateError) throw updateError

      // Update campaign remaining pool
      const newRemainingPool = (campaign?.remaining_pool || 0) - application.expected_payout

      const { error: poolError } = await supabase
        .from('campaigns')
        .update({ remaining_pool: newRemainingPool })
        .eq('id', campaignId)

      if (poolError) throw poolError

      // Update local state
      setCampaign(prev => prev ? { ...prev, remaining_pool: newRemainingPool } : null)
      setApplications(prev => prev.filter(app => app.id !== application.id))

      console.log('[Creator Review] ✓ Creator approved:', application.creator_profile.full_name)
    } catch (error) {
      console.error('[Creator Review] ✗ Error approving creator:', error)
      alert('Failed to approve creator. Please try again.')
    } finally {
      setProcessingId(null)
    }
  }

  const handleDecline = async (application: CreatorApplication) => {
    setProcessingId(application.id)

    const supabase = createBrowserClient()

    try {
      // Update submission status to rejected
      const { error: updateError } = await supabase
        .from('submissions')
        .update({ status: 'rejected' })
        .eq('id', application.id)

      if (updateError) throw updateError

      // Remove from local state with animation
      setApplications(prev => prev.filter(app => app.id !== application.id))

      console.log('[Creator Review] ✓ Creator declined:', application.creator_profile.full_name)
    } catch (error) {
      console.error('[Creator Review] ✗ Error declining creator:', error)
      alert('Failed to decline creator. Please try again.')
    } finally {
      setProcessingId(null)
    }
  }

  const getTierColor = (tier: string) => {
    switch (tier) {
      case 'gold':
        return 'from-yellow-500 to-yellow-600'
      case 'silver':
        return 'from-gray-400 to-gray-500'
      case 'bronze':
        return 'from-orange-600 to-orange-700'
      default:
        return 'from-gray-600 to-gray-700'
    }
  }

  const getTierBadgeColor = (tier: string) => {
    switch (tier) {
      case 'gold':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30'
      case 'silver':
        return 'bg-gray-400/20 text-gray-300 border-gray-400/30'
      case 'bronze':
        return 'bg-orange-600/20 text-orange-400 border-orange-600/30'
      default:
        return 'bg-gray-600/20 text-gray-400 border-gray-600/30'
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-[#00FF88] mx-auto"></div>
          <p className="mt-4 neon-green text-lg font-semibold">Loading Applications...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      {/* Animated Background */}
      <div className="absolute inset-0">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#8B5CF6]/20 rounded-full blur-3xl animate-float"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-[#00FF88]/10 rounded-full blur-3xl animate-float" style={{ animationDelay: '1s' }}></div>
      </div>

      {/* Navigation */}
      <nav className="relative z-10 glass border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div>
              <Link href={`/brands/campaigns/${campaignId}`} className="text-sm text-white/60 hover:text-white mb-1 flex items-center gap-2">
                ← Back to Campaign
              </Link>
              <h1 className="text-2xl font-bold gradient-text">Review Creator Applications</h1>
            </div>
            <div className="text-right">
              <p className="text-sm text-white/60 mb-1">Campaign</p>
              <p className="text-xl font-bold">{campaign?.brand_name}</p>
            </div>
          </div>
        </div>
      </nav>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header with Budget */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass p-6 mb-8"
        >
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-3xl font-bold mb-2">{campaign?.brand_name}</h2>
              <p className="text-white/60">
                Review and approve creators to participate in your campaign
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm text-white/60 mb-2">Remaining Budget</p>
              <motion.p
                key={campaign?.remaining_pool}
                initial={{ scale: 1.2, color: '#00FF88' }}
                animate={{ scale: 1, color: '#FFFFFF' }}
                transition={{ duration: 0.5 }}
                className="text-4xl font-bold naira-pulse"
              >
                ₦{campaign?.remaining_pool.toLocaleString()}
              </motion.p>
              <p className="text-xs text-white/40 mt-1">
                of ₦{campaign?.total_pool.toLocaleString()} total pool
              </p>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="mt-6">
            <div className="flex justify-between text-xs text-white/60 mb-2">
              <span>Campaign Pool Usage</span>
              <span>
                {campaign ? (((campaign.total_pool - campaign.remaining_pool) / campaign.total_pool) * 100).toFixed(1) : 0}% Used
              </span>
            </div>
            <div className="relative h-3 bg-white/10 rounded-full overflow-hidden">
              <motion.div
                className="progress-neon absolute left-0 top-0 h-full"
                initial={{ width: 0 }}
                animate={{
                  width: campaign
                    ? `${((campaign.total_pool - campaign.remaining_pool) / campaign.total_pool) * 100}%`
                    : '0%'
                }}
                transition={{ duration: 1, ease: 'easeOut' }}
              />
            </div>
          </div>
        </motion.div>

        {/* Applications Grid */}
        {applications.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="glass p-12 text-center"
          >
            <div className="text-6xl mb-4">✓</div>
            <h3 className="text-xl font-bold mb-2">All Applications Reviewed</h3>
            <p className="text-white/60 mb-6">
              You've reviewed all pending creator applications for this campaign
            </p>
            <Link href={`/brands/campaigns/${campaignId}`} className="btn-primary inline-block">
              Back to Campaign Dashboard
            </Link>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <AnimatePresence mode="popLayout">
              {applications.map((application, index) => (
                <motion.div
                  key={application.id}
                  layout
                  initial={{ opacity: 0, scale: 0.9, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{
                    opacity: 0,
                    scale: 0.8,
                    x: -100,
                    transition: { duration: 0.3 }
                  }}
                  transition={{ delay: index * 0.05 }}
                  className="quest-card p-6 relative overflow-hidden"
                >
                  {/* Tier Glow Background */}
                  <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${getTierColor(application.creator_profile.tier)} opacity-20 rounded-full blur-2xl`}></div>

                  {/* Creator Avatar & Info */}
                  <div className="relative z-10">
                    <div className="flex items-start gap-4 mb-4">
                      {/* Avatar */}
                      <div className="relative">
                        {application.creator_profile.avatar_url ? (
                          <img
                            src={application.creator_profile.avatar_url}
                            alt={application.creator_profile.full_name}
                            className="w-16 h-16 rounded-full border-2 border-white/20 object-cover"
                          />
                        ) : (
                          <div className={`w-16 h-16 rounded-full bg-gradient-to-br ${getTierColor(application.creator_profile.tier)} flex items-center justify-center text-2xl font-bold`}>
                            {application.creator_profile.full_name.charAt(0)}
                          </div>
                        )}
                        {/* Tier Badge on Avatar */}
                        <div className={`absolute -bottom-1 -right-1 px-2 py-0.5 rounded-full text-xs font-bold ${getTierBadgeColor(application.creator_profile.tier)} border`}>
                          {application.creator_profile.tier.toUpperCase()}
                        </div>
                      </div>

                      {/* Creator Details */}
                      <div className="flex-1">
                        <h3 className="text-lg font-bold mb-1">
                          {application.creator_profile.full_name}
                        </h3>
                        <p className="text-sm text-white/60">
                          {application.creator_profile.total_views.toLocaleString()} total views
                        </p>
                      </div>
                    </div>

                    {/* Performance Stats */}
                    <div className="glass-hover p-3 mb-4">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-xs text-white/60">Performance Tier</span>
                        <span className={`text-sm font-bold ${getTierBadgeColor(application.creator_profile.tier)} px-2 py-1 rounded border`}>
                          {application.creator_profile.tier.toUpperCase()}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-xs text-white/60">Expected Payout</span>
                        <span className="text-lg font-bold neon-green">
                          ₦{application.expected_payout.toLocaleString()}
                        </span>
                      </div>
                    </div>

                    {/* View Profile Link */}
                    <Link
                      href={`/brands/creators/${application.creator_id}`}
                      className="block text-sm text-center text-[#00FF88] hover:text-[#00D4AA] mb-4 underline"
                    >
                      View Full Profile →
                    </Link>

                    {/* Action Buttons */}
                    <div className="flex gap-3">
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => handleApprove(application)}
                        disabled={processingId === application.id}
                        className="flex-1 btn-primary py-3 disabled:opacity-50 disabled:cursor-not-allowed relative overflow-hidden group"
                      >
                        {processingId === application.id ? (
                          <span className="flex items-center justify-center gap-2">
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-[#0A0A0A]"></div>
                            Approving...
                          </span>
                        ) : (
                          <>
                            <span className="relative z-10">✓ Approve</span>
                            <motion.div
                              className="absolute inset-0 bg-[#00FF88] opacity-0 group-hover:opacity-20"
                              initial={false}
                              animate={{ scale: [1, 1.5, 1] }}
                              transition={{ duration: 0.5, repeat: Infinity }}
                            />
                          </>
                        )}
                      </motion.button>

                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => handleDecline(application)}
                        disabled={processingId === application.id}
                        className="flex-1 btn-glass py-3 disabled:opacity-50 disabled:cursor-not-allowed border-red-500/30 hover:border-red-500/50 hover:bg-red-500/10"
                      >
                        {processingId === application.id ? (
                          <span className="flex items-center justify-center gap-2">
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                          </span>
                        ) : (
                          '✗ Decline'
                        )}
                      </motion.button>
                    </div>
                  </div>

                  {/* Green Glow Effect on Hover */}
                  <motion.div
                    className="absolute inset-0 bg-[#00FF88]/5 opacity-0 pointer-events-none"
                    whileHover={{ opacity: 1 }}
                    transition={{ duration: 0.3 }}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}

        {/* Quick Stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4"
        >
          <div className="glass-hover p-4">
            <p className="text-white/60 text-sm mb-1">Pending Applications</p>
            <p className="text-3xl font-bold">{applications.length}</p>
          </div>
          <div className="glass-hover p-4">
            <p className="text-white/60 text-sm mb-1">Campaign CPM Rate</p>
            <p className="text-3xl font-bold neon-purple">₦{campaign?.cpm_rate}</p>
          </div>
          <div className="glass-hover p-4">
            <p className="text-white/60 text-sm mb-1">Campaign Status</p>
            <p className="text-2xl font-bold">
              <span className={`px-3 py-1 rounded-full text-sm ${
                campaign?.status === 'active'
                  ? 'bg-green-500/20 text-green-400 border border-green-500/30'
                  : 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30'
              }`}>
                {campaign?.status.toUpperCase()}
              </span>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
