'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { motion } from 'framer-motion'
import { createBrowserClient } from '@/lib/supabase/client'
import Link from 'next/link'

interface CreatorProfile {
  id: string
  full_name: string
  email: string
  phone_number: string
  avatar_url: string
  tier: 'bronze' | 'silver' | 'gold'
  total_views: number
  total_earnings: number
  campaigns_participated: number
  avg_views_per_post: number
  created_at: string
}

export default function CreatorProfilePage() {
  const router = useRouter()
  const params = useParams()
  const creatorId = params.id as string

  const [creator, setCreator] = useState<CreatorProfile | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadCreatorProfile()
  }, [creatorId])

  const loadCreatorProfile = async () => {
    const supabase = createBrowserClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      router.push('/auth/login')
      return
    }

    // Load creator profile
    const { data: profileData, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', creatorId)
      .eq('role', 'creator')
      .single()

    if (error || !profileData) {
      console.error('Creator profile not found:', error)
      router.push('/brands/dashboard')
      return
    }

    setCreator(profileData)
    setLoading(false)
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
          <p className="mt-4 neon-green text-lg font-semibold">Loading Creator Profile...</p>
        </div>
      </div>
    )
  }

  if (!creator) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center glass p-8">
          <h2 className="text-2xl font-bold mb-4">Creator Not Found</h2>
          <Link href="/brands/dashboard" className="btn-primary inline-block">
            Back to Dashboard
          </Link>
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
              <button onClick={() => router.back()} className="text-sm text-white/60 hover:text-white mb-1 flex items-center gap-2">
                ← Back
              </button>
              <h1 className="text-2xl font-bold gradient-text">Creator Profile</h1>
            </div>
          </div>
        </div>
      </nav>

      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Profile Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass p-8 mb-8"
        >
          <div className="flex items-start gap-6">
            {/* Avatar */}
            <div className="relative">
              {creator.avatar_url ? (
                <img
                  src={creator.avatar_url}
                  alt={creator.full_name}
                  className="w-32 h-32 rounded-full border-4 border-white/20 object-cover"
                />
              ) : (
                <div className={`w-32 h-32 rounded-full bg-gradient-to-br ${getTierColor(creator.tier)} flex items-center justify-center text-5xl font-bold`}>
                  {creator.full_name.charAt(0)}
                </div>
              )}
              {/* Tier Badge */}
              <div className={`absolute -bottom-2 left-1/2 transform -translate-x-1/2 px-4 py-1 rounded-full text-sm font-bold ${getTierBadgeColor(creator.tier)} border-2`}>
                {creator.tier.toUpperCase()} TIER
              </div>
            </div>

            {/* Profile Info */}
            <div className="flex-1">
              <h2 className="text-4xl font-bold mb-2">{creator.full_name}</h2>
              <p className="text-white/60 mb-4">{creator.email}</p>

              <div className="flex gap-6">
                <div>
                  <p className="text-sm text-white/60">Total Views</p>
                  <p className="text-2xl font-bold neon-purple">
                    {creator.total_views.toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-white/60">Total Earnings</p>
                  <p className="text-2xl font-bold neon-green">
                    ₦{creator.total_earnings.toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-white/60">Campaigns</p>
                  <p className="text-2xl font-bold">
                    {creator.campaigns_participated}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Performance Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="glass p-6"
          >
            <p className="text-white/60 text-sm mb-2">Performance Tier</p>
            <div className={`inline-block px-4 py-2 rounded-full text-lg font-bold ${getTierBadgeColor(creator.tier)} border-2`}>
              {creator.tier.toUpperCase()}
            </div>
            <p className="text-xs text-white/40 mt-2">
              Based on view consistency & engagement
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="glass p-6"
          >
            <p className="text-white/60 text-sm mb-2">Avg Views Per Post</p>
            <p className="text-3xl font-bold neon-purple">
              {creator.avg_views_per_post.toLocaleString()}
            </p>
            <p className="text-xs text-white/40 mt-2">
              Consistent performance indicator
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="glass p-6"
          >
            <p className="text-white/60 text-sm mb-2">Member Since</p>
            <p className="text-2xl font-bold">
              {new Date(creator.created_at).toLocaleDateString('en-US', {
                month: 'short',
                year: 'numeric'
              })}
            </p>
            <p className="text-xs text-white/40 mt-2">
              Established creator
            </p>
          </motion.div>
        </div>

        {/* Recent Submissions (Coming Soon) */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="glass p-6"
        >
          <h3 className="text-xl font-bold mb-4">Recent Campaign Submissions</h3>
          <p className="text-white/60 text-center py-8">
            Coming soon: View this creator's past campaign submissions and performance history
          </p>
        </motion.div>
      </div>
    </div>
  )
}
