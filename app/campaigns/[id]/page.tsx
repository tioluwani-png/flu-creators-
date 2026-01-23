'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'
import { createBrowserClient } from '@/lib/supabase/client'
import type { Database } from '@/lib/supabase/database.types'

type Campaign = Database['public']['Tables']['campaigns']['Row']

export default function CampaignDetailPage() {
  const router = useRouter()
  const params = useParams()
  const campaignId = params.id as string

  const [campaign, setCampaign] = useState<Campaign | null>(null)
  const [videoUrl, setVideoUrl] = useState('')
  const [estimatedViews, setEstimatedViews] = useState(1000)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    loadCampaign()
  }, [campaignId])

  const loadCampaign = async () => {
    const supabase = createBrowserClient()

    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      router.push('/auth/login')
      return
    }

    const { data, error } = await supabase
      .from('campaigns')
      .select('*')
      .eq('id', campaignId)
      .single()

    if (data) setCampaign(data)
    setLoading(false)
  }

  const calculatePotentialEarnings = () => {
    if (!campaign) return 0
    return (estimatedViews / 1000) * Number(campaign.cpm_rate)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)

    const supabase = createBrowserClient()

    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      router.push('/auth/login')
      return
    }

    const potentialEarnings = calculatePotentialEarnings()

    const { data: submission, error: submitError } = await supabase
      .from('submissions')
      .insert({
        creator_id: user.id,
        campaign_id: campaignId,
        video_url: videoUrl,
        status: 'pending'
      })
      .select()
      .single()

    if (submitError) {
      setError(submitError.message)
      setSubmitting(false)
      return
    }

    const { error: lockError } = await supabase.rpc('lock_campaign_funds', {
      p_campaign_id: campaignId,
      p_submission_id: submission.id,
      p_amount: potentialEarnings
    })

    if (lockError) {
      setError('Failed to lock funds: ' + lockError.message)
      setSubmitting(false)
      return
    }

    setSuccess(true)
    setSubmitting(false)

    setTimeout(() => {
      router.push('/dashboard')
    }, 2000)
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading campaign...</p>
        </div>
      </div>
    )
  }

  if (!campaign) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600">Campaign not found</p>
          <Link href="/campaigns" className="text-indigo-600 mt-4 block">
            ← Back to campaigns
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <Link
            href="/campaigns"
            className="text-indigo-600 hover:text-indigo-700 font-medium"
          >
            ← Back to Campaigns
          </Link>
        </div>
      </nav>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-lg shadow-md p-8">
          <div className="mb-6">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">
              {campaign.brand_name}
            </h1>
            <span className="inline-block px-3 py-1 bg-green-100 text-green-800 text-sm font-semibold rounded-full">
              {campaign.status.toUpperCase()}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <div className="bg-indigo-50 p-4 rounded-lg">
              <p className="text-sm text-gray-600 mb-1">CPM Rate</p>
              <p className="text-2xl font-bold text-indigo-600">
                ₦{campaign.cpm_rate}
              </p>
            </div>
            <div className="bg-purple-50 p-4 rounded-lg">
              <p className="text-sm text-gray-600 mb-1">Total Pool</p>
              <p className="text-2xl font-bold text-purple-600">
                ₦{campaign.total_pool.toLocaleString()}
              </p>
            </div>
            <div className="bg-pink-50 p-4 rounded-lg">
              <p className="text-sm text-gray-600 mb-1">Remaining Pool</p>
              <p className="text-2xl font-bold text-pink-600">
                ₦{campaign.remaining_pool.toLocaleString()}
              </p>
            </div>
          </div>

          {success ? (
            <div className="bg-green-50 border border-green-200 rounded-lg p-6 text-center">
              <div className="text-4xl mb-4">✓</div>
              <h3 className="text-xl font-semibold text-green-800 mb-2">
                Submission Successful!
              </h3>
              <p className="text-green-600">
                Your video has been submitted for review. Funds have been locked
                and will be released as views are verified.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Video URL
                </label>
                <input
                  type="url"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://youtube.com/watch?v=..."
                  required
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                />
                <p className="mt-2 text-sm text-gray-500">
                  Enter the URL of your video (YouTube, TikTok, Instagram, etc.)
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Estimated Views (for fund locking)
                </label>
                <input
                  type="number"
                  value={estimatedViews}
                  onChange={(e) =>
                    setEstimatedViews(Math.max(100, parseInt(e.target.value) || 0))
                  }
                  min="100"
                  step="100"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                />
                <p className="mt-2 text-sm text-gray-500">
                  Estimated views for initial fund locking. You'll earn based on
                  actual verified views.
                </p>
              </div>

              <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-medium text-gray-700">
                    Estimated Earnings:
                  </span>
                  <span className="text-2xl font-bold text-indigo-600">
                    ₦{calculatePotentialEarnings().toFixed(2)}
                  </span>
                </div>
                <p className="text-xs text-gray-600">
                  Based on {estimatedViews.toLocaleString()} views at ₦
                  {campaign.cpm_rate} CPM
                </p>
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <p className="text-red-600 text-sm">{error}</p>
                </div>
              )}

              <button
                type="submit"
                disabled={!videoUrl || submitting}
                className="w-full px-6 py-3 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition"
              >
                {submitting ? 'Submitting...' : 'Submit Video'}
              </button>
            </form>
          )}

          <div className="mt-8 pt-8 border-t border-gray-200">
            <h3 className="font-semibold text-lg mb-4">Campaign Guidelines</h3>
            <div className="prose prose-sm text-gray-600">
              <ul className="space-y-2">
                <li>Create authentic content that resonates with your audience</li>
                <li>Include brand messaging naturally in your video</li>
                <li>Video must be at least 30 seconds long</li>
                <li>Follow platform community guidelines</li>
                <li>Funds are locked based on estimated views</li>
                <li>Earnings are released as views are verified</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
