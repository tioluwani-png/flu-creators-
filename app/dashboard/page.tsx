'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createBrowserClient } from '@/lib/supabase/client'
import { signOut } from '@/lib/auth/auth-helpers'
import type { Database } from '@/lib/supabase/database.types'
import LiveViewsCounter from '@/components/dashboard/LiveViewsCounter'
import { getCreatorLiveStats, trackCreatorSubmissions } from '@/lib/services/view-tracker'

type Profile = Database['public']['Tables']['profiles']['Row']
type Campaign = Database['public']['Tables']['campaigns']['Row']
type Submission = Database['public']['Tables']['submissions']['Row'] & {
  campaigns: Campaign
}

export default function DashboardPage() {
  const router = useRouter()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [submissions, setSubmissions] = useState<Submission[]>([])
  const [loading, setLoading] = useState(true)
  const [balanceHidden, setBalanceHidden] = useState(false)
  const [liveViews, setLiveViews] = useState(0)
  const [liveEarnings, setLiveEarnings] = useState(0)
  const [trackingViews, setTrackingViews] = useState(false)

  useEffect(() => {
    loadDashboardData()
  }, [])

  // Track views on dashboard load
  useEffect(() => {
    const trackViews = async () => {
      if (!profile?.id || trackingViews) return

      setTrackingViews(true)
      console.log('[Dashboard] Starting view tracking...')

      try {
        // Track all creator submissions and update views
        await trackCreatorSubmissions(profile.id)

        // Get updated live stats
        const stats = await getCreatorLiveStats(profile.id)
        setLiveViews(stats.totalViews)
        setLiveEarnings(stats.totalEarnings)

        console.log('[Dashboard] ✓ View tracking complete:', stats)
      } catch (error) {
        console.error('[Dashboard] ✗ Error tracking views:', error)
      } finally {
        setTrackingViews(false)
      }
    }

    if (profile?.id) {
      trackViews()
    }
  }, [profile?.id])

  const loadDashboardData = async () => {
    const supabase = createBrowserClient()

    const { data: { user } } = await supabase.auth.getUser("eyJhbGciOiJFUzI1NiIsImtpZCI6Ijk4YTI5YzkwLTMwMmItNDMzZS1hMWUzLTEwMDIzZmZiNWIyYSIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJodHRwczovL29rdm9pdHhhcnhxa2JlYWR3c2Z0LnN1cGFiYXNlLmNvL2F1dGgvdjEiLCJzdWIiOiI3YTk3MjcwMC0yZDZhLTQyNDMtOTdkZi1kMDJmMTI0NzE4MTMiLCJhdWQiOiJhdXRoZW50aWNhdGVkIiwiZXhwIjoxNzY5NTkyNDgwLCJpYXQiOjE3Njk1ODg4ODAsImVtYWlsIjoiIiwicGhvbmUiOiIyMzQ4MTA5MDg2MDQ1IiwiYXBwX21ldGFkYXRhIjp7InByb3ZpZGVyIjoicGhvbmUiLCJwcm92aWRlcnMiOlsicGhvbmUiXX0sInVzZXJfbWV0YWRhdGEiOnsiZW1haWxfdmVyaWZpZWQiOmZhbHNlLCJwaG9uZV92ZXJpZmllZCI6ZmFsc2UsInN1YiI6IjdhOTcyNzAwLTJkNmEtNDI0My05N2RmLWQwMmYxMjQ3MTgxMyJ9LCJyb2xlIjoiYXV0aGVudGljYXRlZCIsImFhbCI6ImFhbDEiLCJhbXIiOlt7Im1ldGhvZCI6Im90cCIsInRpbWVzdGFtcCI6MTc2OTU4ODg4MH1dLCJzZXNzaW9uX2lkIjoiMDg1MjgxYWItNGM0MC00OWE5LTlkMGYtMmNkYmQ4YmU5ZjAzIiwiaXNfYW5vbnltb3VzIjpmYWxzZX0.UwK66w51B7vHB7NxjeAk3Hqv6kfuMHycu2wbhcN0_sohIEMQ8c-Ev8uQpQffTtoh1y52OowicuKMaBYWPLZgHw")

    if (!user) {
      router.push('/auth/login')
      return
    }

    const [profileRes, campaignsRes, submissionsRes] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', user.id).single(),
      supabase.from('campaigns').select('*').eq('status', 'active'),
      supabase
        .from('submissions')
        .select('*, campaigns(*)')
        .eq('creator_id', user.id)
        .order('created_at', { ascending: false })
    ])

    if (profileRes.data) setProfile(profileRes.data)
    if (campaignsRes.data) setCampaigns(campaignsRes.data)
    if (submissionsRes.data) setSubmissions(submissionsRes.data as any)

    setLoading(false)
  }

  const handleSignOut = async () => {
    await signOut()
    router.push('/')
  }

  const getTierClass = (tier: string) => {
    const classes: Record<string, string> = {
      bronze: 'tier-bronze',
      silver: 'tier-silver',
      gold: 'tier-gold',
      platinum: 'tier-platinum',
      diamond: 'tier-diamond'
    }
    return classes[tier] || classes.bronze
  }

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      pending: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
      active: 'bg-[#00FF88]/20 text-[#00FF88] border-[#00FF88]/30',
      rejected: 'bg-red-500/20 text-red-400 border-red-500/30'
    }
    return colors[status] || colors.pending
  }

  const calculateTierProgress = () => {
    const views = profile?.total_views_generated || 0
    const tiers = [
      { name: 'bronze', min: 0, max: 50000 },
      { name: 'silver', min: 50000, max: 200000 },
      { name: 'gold', min: 200000, max: 500000 },
      { name: 'platinum', min: 500000, max: 1000000 },
      { name: 'diamond', min: 1000000, max: Infinity }
    ]

    const currentTier = tiers.find(t => t.name === profile?.tier_level) || tiers[0]
    if (currentTier.max === Infinity) return 100

    const progress = ((views - currentTier.min) / (currentTier.max - currentTier.min)) * 100
    return Math.min(100, Math.max(0, progress))
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-[#00FF88] mx-auto"></div>
          <p className="mt-4 neon-green text-lg font-semibold">Loading your empire...</p>
        </div>
      </div>
    )
  }

  const walletPulse = (profile?.wallet_balance || 0) > 10000

  return (
    <div className="min-h-screen">
      {/* Cyber Nav */}
      <nav className="glass border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center gap-8">
              <h1 className="text-2xl font-bold gradient-text">Flu Creators</h1>
              <div className="hidden md:flex items-center gap-6 text-sm">
                <Link href="/dashboard" className="neon-green font-medium">
                  Dashboard
                </Link>
                <Link href="/campaigns" className="text-white/60 hover:text-white transition">
                  Campaigns
                </Link>
                <Link href="/wallet/withdraw" className="text-white/60 hover:text-white transition">
                  Withdraw
                </Link>
                <Link href="/wallet/transactions" className="text-white/60 hover:text-white transition">
                  Transactions
                </Link>
                <Link href="/admin/fraud-detection" className="text-white/60 hover:text-white transition flex items-center gap-1">
                  🛡️ Admin
                </Link>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Link href="/wallet/withdraw" className="btn-primary text-sm">
                💰 Withdraw
              </Link>
              <Link href="/brands/create-campaign" className="btn-secondary text-sm">
                + Campaign
              </Link>
              <button onClick={handleSignOut} className="btn-glass text-sm">
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Profile Header */}
        <div className="glass p-6 mb-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-3xl font-bold mb-1">{profile?.username}</h2>
              {profile?.bio && (
                <p className="text-white/60 mt-1">{profile.bio}</p>
              )}
            </div>
            <span className={`px-4 py-2 rounded-xl text-sm font-bold ${getTierClass(profile?.tier_level || 'bronze')}`}>
              {profile?.tier_level?.toUpperCase()}
            </span>
          </div>

          {/* Naira Pulse Wallet Card - The Star */}
          <div className={`relative p-8 rounded-2xl bg-gradient-to-r from-[#6B21A8] to-[#6366F1] overflow-hidden mb-6 ${walletPulse ? 'wallet-pulse' : ''}`}>
            <div className="absolute top-0 right-0 w-64 h-64 bg-[#00FF88]/10 rounded-full blur-3xl"></div>
            <div className="relative z-10">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <p className="text-white/80 text-sm mb-2">Wallet Balance</p>
                  <div
                    onClick={() => setBalanceHidden(!balanceHidden)}
                    className="cursor-pointer"
                  >
                    {balanceHidden ? (
                      <p className="text-5xl font-bold neon-green">₦****</p>
                    ) : (
                      <p className="text-5xl font-bold naira-pulse">
                        ₦{profile?.wallet_balance.toLocaleString()}
                      </p>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => setBalanceHidden(!balanceHidden)}
                  className="text-white/60 hover:text-white text-2xl"
                >
                  {balanceHidden ? '👁️' : '👁️‍🗨️'}
                </button>
              </div>
              <Link href="/wallet/withdraw" className="btn-primary inline-block">
                Withdraw Funds →
              </Link>
            </div>
          </div>

          {/* Live Views & Earnings Counter */}
          <div className="mb-6">
            <LiveViewsCounter
              initialViews={liveViews || profile?.total_views_generated || 0}
              initialEarnings={liveEarnings || profile?.wallet_balance || 0}
              isLive={!trackingViews}
            />
          </div>

          {/* Progress Rings */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Views Ring */}
            <div className="glass-hover p-6 text-center">
              <div className="relative inline-block mb-4">
                <div className="stat-ring" style={{ '--progress': Math.min(100, (profile?.total_views_generated || 0) / 1000) } as any}>
                  <div className="stat-ring-inner">
                    <div className="text-2xl font-bold gradient-text">
                      {(profile?.total_views_generated || 0) > 1000
                        ? `${((profile?.total_views_generated || 0) / 1000).toFixed(1)}K`
                        : profile?.total_views_generated || 0
                      }
                    </div>
                    <div className="text-xs text-white/60">views</div>
                  </div>
                </div>
              </div>
              <p className="text-sm text-white/80">Views This Week</p>
            </div>

            {/* Pending Ring */}
            <div className="glass-hover p-6 text-center">
              <div className="relative inline-block mb-4">
                <div className="stat-ring" style={{ '--progress': submissions.filter(s => s.status === 'pending').length * 25 } as any}>
                  <div className="stat-ring-inner">
                    <div className="text-2xl font-bold text-yellow-400">
                      {submissions.filter(s => s.status === 'pending').length}
                    </div>
                    <div className="text-xs text-white/60">pending</div>
                  </div>
                </div>
              </div>
              <p className="text-sm text-white/80">Pending Verification</p>
            </div>

            {/* Tier Progress Ring */}
            <div className="glass-hover p-6 text-center">
              <div className="relative inline-block mb-4">
                <div className="stat-ring" style={{ '--progress': calculateTierProgress() } as any}>
                  <div className="stat-ring-inner">
                    <div className="text-2xl font-bold neon-purple">
                      {calculateTierProgress().toFixed(0)}%
                    </div>
                    <div className="text-xs text-white/60">to next</div>
                  </div>
                </div>
              </div>
              <p className="text-sm text-white/80">Tier Progress</p>
            </div>
          </div>

          {/* Admin Quick Access */}
          <div className="mt-6 glass border-2 border-red-500/30 p-4 bg-red-500/5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="text-3xl">🛡️</div>
                <div>
                  <h3 className="font-bold">Admin Panel</h3>
                  <p className="text-sm text-white/60">Monitor fraud alerts and flagged submissions</p>
                </div>
              </div>
              <Link href="/admin/fraud-detection" className="px-4 py-2 bg-red-600 text-white rounded-xl text-sm font-medium hover:bg-red-700 transition">
                View Dashboard →
              </Link>
            </div>
          </div>
        </div>

        {/* Quest Cards (Campaigns) */}
        <div className="glass p-6 mb-8">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold">Available Quests</h2>
            <Link href="/campaigns" className="neon-green hover:text-[#00D4AA] text-sm font-medium transition">
              View All →
            </Link>
          </div>

          {campaigns.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-white/40 text-lg">No active quests available</p>
              <p className="text-white/30 text-sm mt-2">Check back soon for new campaigns</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {campaigns.slice(0, 4).map((campaign) => {
                const poolPercentage = ((campaign.total_pool - campaign.remaining_pool) / campaign.total_pool) * 100

                return (
                  <div key={campaign.id} className="quest-card p-6">
                    {/* CPM Badge */}
                    <div className="cpm-badge">
                      ₦{campaign.cpm_rate} / 1K views
                    </div>

                    <h3 className="text-xl font-bold mb-4">{campaign.brand_name}</h3>

                    <div className="space-y-3 mb-4">
                      <div className="flex justify-between text-sm">
                        <span className="text-white/60">Pool Remaining</span>
                        <span className="neon-green font-semibold">
                          ₦{campaign.remaining_pool.toLocaleString()}
                        </span>
                      </div>

                      {/* Neon Progress Bar */}
                      <div className="relative h-2 bg-white/10 rounded-full overflow-hidden">
                        <div
                          className="progress-neon absolute left-0 top-0 h-full"
                          style={{ width: `${poolPercentage}%` }}
                        ></div>
                      </div>
                      <p className="text-xs text-white/40 text-right">
                        {poolPercentage.toFixed(1)}% claimed
                      </p>
                    </div>

                    <Link href={`/campaigns/${campaign.id}`} className="btn-secondary w-full block text-center">
                      Accept Quest →
                    </Link>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* My Submissions */}
        <div className="glass p-6">
          <h2 className="text-2xl font-bold mb-6">My Submissions</h2>

          {submissions.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-white/40 text-lg">No submissions yet</p>
              <p className="text-white/30 text-sm mt-2">Start by accepting a quest above!</p>
            </div>
          ) : (
            <div className="space-y-4">
              {submissions.map((submission) => (
                <div key={submission.id} className="glass-hover p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <div className="flex-1">
                    <h3 className="font-semibold text-lg mb-1">
                      {submission.campaigns.brand_name}
                    </h3>
                    <p className="text-sm text-white/60 font-['Inter']">
                      <span className="neon-purple">{submission.views_count.toLocaleString()}</span> views
                      {' | '}
                      Earned: <span className="neon-green">₦{submission.total_earned.toLocaleString()}</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${getStatusColor(submission.status)}`}>
                      {submission.status.toUpperCase()}
                    </span>
                    <a
                      href={submission.video_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-glass text-xs py-1.5"
                    >
                      View Video
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
