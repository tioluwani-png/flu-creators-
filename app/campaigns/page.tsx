'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createBrowserClient } from '@/lib/supabase/client'
import type { Database } from '@/lib/supabase/database.types'

type Campaign = Database['public']['Tables']['campaigns']['Row']

export default function CampaignsPage() {
  const router = useRouter()
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadCampaigns()
  }, [])

  const loadCampaigns = async () => {
    const supabase = createBrowserClient()

    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      router.push('/auth/login')
      return
    }

    const { data, error } = await supabase
      .from('campaigns')
      .select('*')
      .eq('status', 'active')
      .order('created_at', { ascending: false })

    if (data) setCampaigns(data)
    setLoading(false)
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-[#00FF88] mx-auto"></div>
          <p className="mt-4 neon-green text-lg font-semibold">Loading quests...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      {/* Cyber Nav */}
      <nav className="glass border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <h1 className="text-2xl font-bold gradient-text">
              Quest Board
            </h1>
            <Link
              href="/dashboard"
              className="btn-glass text-sm"
            >
              ← Back to Dashboard
            </Link>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Page Header */}
        <div className="mb-8">
          <h2 className="text-4xl font-bold mb-2">
            Available <span className="neon-purple">Quests</span>
          </h2>
          <p className="text-white/60">
            {campaigns.length} active campaigns ready for creators
          </p>
        </div>

        {campaigns.length === 0 ? (
          <div className="glass p-12 text-center">
            <div className="text-6xl mb-4">🎯</div>
            <p className="text-white/40 text-lg">
              No active quests available at the moment
            </p>
            <p className="text-white/30 text-sm mt-2">Check back soon for new opportunities!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {campaigns.map((campaign) => {
              const poolPercentage = ((campaign.total_pool - campaign.remaining_pool) / campaign.total_pool) * 100

              return (
                <div
                  key={campaign.id}
                  className="quest-card p-6"
                >
                  {/* CPM Badge */}
                  <div className="cpm-badge">
                    ₦{campaign.cpm_rate} / 1K views
                  </div>

                  {/* Brand Name */}
                  <h3 className="text-xl font-bold mb-4">{campaign.brand_name}</h3>

                  {/* Stats */}
                  <div className="space-y-3 mb-4">
                    <div className="flex justify-between text-sm">
                      <span className="text-white/60">Total Pool</span>
                      <span className="font-semibold text-white">
                        ₦{campaign.total_pool.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-white/60">Remaining</span>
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

                  {/* Campaign Goal Badge */}
                  {campaign.campaign_goal && (
                    <div className="mb-4">
                      <span className="inline-block px-3 py-1 rounded-lg text-xs font-semibold bg-purple-500/20 text-purple-400 border border-purple-500/30">
                        {campaign.campaign_goal.replace('_', ' ').toUpperCase()}
                      </span>
                    </div>
                  )}

                  {/* CTA Button */}
                  <Link
                    href={`/campaigns/${campaign.id}`}
                    className="btn-secondary w-full block text-center"
                  >
                    Accept Quest →
                  </Link>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
