'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { useRouter } from 'next/navigation'
import { createBrowserClient } from '@/lib/supabase/client'
import type { CampaignWizardData } from '@/lib/types/campaign-wizard'
import { CAMPAIGN_GOALS } from '@/lib/types/campaign-wizard'
import { format } from 'date-fns'

interface CheckoutSummaryProps {
  data: CampaignWizardData
  onBack: () => void
}

export default function CheckoutSummary({ data, onBack }: CheckoutSummaryProps) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const goalInfo = CAMPAIGN_GOALS.find((g) => g.id === data.goal)

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount)
  }

  const handlePayment = async () => {
    setLoading(true)
    setError('')

    try {
      const supabase = createBrowserClient()
      const { data: { user } } = await supabase.auth.getUser()

      if (!user) {
        router.push('/auth/login')
        return
      }

      // Upload assets to Supabase Storage
      const uploadedAssets = await uploadAssets()

      // Create campaign
      const response = await fetch('/api/campaigns/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          goal: data.goal,
          title: data.title,
          description: data.description,
          hashtags: data.hashtags,
          startDate: data.startDate,
          endDate: data.endDate,
          totalBudget: data.totalBudget,
          cpmRate: data.cpmRate,
          assets: uploadedAssets
        })
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Failed to create campaign')
      }

      // In production, initialize Paystack payment here
      // For now, simulate successful payment
      setTimeout(() => {
        router.push(`/brands/campaigns/${result.campaignId}?payment=success`)
      }, 1500)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process payment')
      setLoading(false)
    }
  }

  const uploadAssets = async () => {
    // In production, upload files to Supabase Storage
    // For now, return mock URLs
    return data.assets.map((asset) => ({
      type: asset.type,
      name: asset.name,
      url: asset.url // In production, this would be the Supabase Storage URL
    }))
  }

  const initializePaystack = () => {
    // Mock Paystack initialization
    // In production, use Paystack inline JS or redirect to payment page
    console.log('Initializing Paystack payment...')
    handlePayment()
  }

  return (
    <div className="bg-white rounded-2xl shadow-lg p-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="mb-8 text-center">
          <div className="text-5xl mb-4">🎉</div>
          <h2 className="text-3xl font-bold text-gray-900 mb-3">
            Review Your Campaign
          </h2>
          <p className="text-gray-600 text-lg">
            Everything looks good? Proceed to payment
          </p>
        </div>

        {/* Campaign Summary */}
        <div className="space-y-6 mb-8">
          {/* Goal */}
          {goalInfo && (
            <div className="p-4 rounded-xl bg-gradient-to-r from-purple-50 to-pink-50 border border-purple-200">
              <div className="flex items-center gap-3">
                <span className="text-3xl">{goalInfo.icon}</span>
                <div>
                  <p className="text-sm text-gray-600">Campaign Goal</p>
                  <p className="font-semibold text-gray-900">{goalInfo.title}</p>
                </div>
              </div>
            </div>
          )}

          {/* Campaign Details */}
          <div className="bg-gray-50 rounded-xl p-6">
            <h3 className="font-semibold text-gray-900 mb-4">Campaign Details</h3>

            <div className="space-y-3">
              <div>
                <p className="text-sm text-gray-600">Title</p>
                <p className="font-medium text-gray-900">{data.title}</p>
              </div>

              <div>
                <p className="text-sm text-gray-600">Description</p>
                <p className="text-gray-900 text-sm line-clamp-3">{data.description}</p>
              </div>

              {data.hashtags.length > 0 && (
                <div>
                  <p className="text-sm text-gray-600 mb-2">Hashtags</p>
                  <div className="flex flex-wrap gap-2">
                    {data.hashtags.map((tag, i) => (
                      <span
                        key={i}
                        className="px-2 py-1 bg-indigo-100 text-indigo-800 rounded text-xs font-medium"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Start Date</p>
                  <p className="font-medium text-gray-900">
                    {data.startDate ? format(data.startDate, 'MMM dd, yyyy') : 'Not set'}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">End Date</p>
                  <p className="font-medium text-gray-900">
                    {data.endDate ? format(data.endDate, 'MMM dd, yyyy') : 'Not set'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Budget Breakdown */}
          <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-xl p-6 border-2 border-indigo-200">
            <h3 className="font-semibold text-gray-900 mb-4">Payment Summary</h3>

            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Campaign Budget</span>
                <span className="font-semibold text-gray-900">
                  {formatCurrency(data.totalBudget)}
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-gray-600">Platform Fee (15%)</span>
                <span className="font-semibold text-red-600">
                  -{formatCurrency(data.managementFee)}
                </span>
              </div>

              <div className="border-t-2 border-indigo-200 pt-3">
                <div className="flex justify-between items-center">
                  <span className="font-semibold text-gray-900">To Creators Pool</span>
                  <span className="font-semibold text-green-600">
                    {formatCurrency(data.finalPool)}
                  </span>
                </div>
              </div>

              <div className="border-t-2 border-indigo-200 pt-3 mt-3">
                <div className="flex justify-between items-center">
                  <span className="text-lg font-bold text-gray-900">Total to Pay</span>
                  <span className="text-2xl font-bold text-indigo-600">
                    {formatCurrency(data.totalBudget)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Campaign Metrics */}
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center p-4 bg-green-50 rounded-lg border border-green-200">
              <p className="text-2xl font-bold text-green-600">
                {data.estimatedReach.toLocaleString()}
              </p>
              <p className="text-xs text-gray-600 mt-1">Est. Views</p>
            </div>
            <div className="text-center p-4 bg-blue-50 rounded-lg border border-blue-200">
              <p className="text-2xl font-bold text-blue-600">
                ₦{data.cpmRate}
              </p>
              <p className="text-xs text-gray-600 mt-1">CPM Rate</p>
            </div>
            <div className="text-center p-4 bg-purple-50 rounded-lg border border-purple-200">
              <p className="text-2xl font-bold text-purple-600">
                {data.assets.length}
              </p>
              <p className="text-xs text-gray-600 mt-1">Assets</p>
            </div>
          </div>

          {/* Assets Preview */}
          {data.assets.length > 0 && (
            <div className="bg-gray-50 rounded-xl p-6">
              <h3 className="font-semibold text-gray-900 mb-4">
                Brand Assets ({data.assets.length})
              </h3>
              <div className="flex gap-2 overflow-x-auto">
                {data.assets.slice(0, 5).map((asset) => (
                  <div key={asset.id} className="flex-shrink-0">
                    {asset.type === 'video' ? (
                      <div className="w-20 h-20 bg-purple-100 rounded-lg flex items-center justify-center text-2xl">
                        🎥
                      </div>
                    ) : (
                      <img
                        src={asset.url}
                        alt={asset.name}
                        className="w-20 h-20 object-cover rounded-lg"
                      />
                    )}
                  </div>
                ))}
                {data.assets.length > 5 && (
                  <div className="w-20 h-20 bg-gray-200 rounded-lg flex items-center justify-center text-sm font-medium text-gray-600">
                    +{data.assets.length - 5}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-600 text-sm">{error}</p>
          </div>
        )}

        {/* Payment Button */}
        <div className="space-y-4">
          <button
            onClick={initializePaystack}
            disabled={loading}
            className="w-full px-6 py-4 bg-gradient-to-r from-green-600 to-green-500 text-white rounded-xl font-bold text-lg hover:from-green-700 hover:to-green-600 disabled:opacity-50 disabled:cursor-not-allowed transition shadow-lg hover:shadow-xl flex items-center justify-center gap-3"
          >
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white"></div>
                <span>Processing...</span>
              </>
            ) : (
              <>
                <span>💳</span>
                <span>Pay {formatCurrency(data.totalBudget)} with Paystack</span>
              </>
            )}
          </button>

          <button
            onClick={onBack}
            disabled={loading}
            className="w-full px-6 py-3 bg-gray-200 text-gray-800 rounded-lg font-semibold hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed transition"
          >
            Back to Edit
          </button>
        </div>

        {/* Payment Info */}
        <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg text-center">
          <p className="text-sm text-gray-600">
            <span className="font-semibold">Secure payment powered by Paystack</span>
            <br />
            Your campaign will go live immediately after successful payment
          </p>
        </div>
      </motion.div>
    </div>
  )
}
