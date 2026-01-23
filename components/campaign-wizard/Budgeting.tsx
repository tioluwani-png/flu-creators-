'use client'

import { motion } from 'framer-motion'
import type { CampaignWizardData } from '@/lib/types/campaign-wizard'
import { CAMPAIGN_GOALS } from '@/lib/types/campaign-wizard'

interface BudgetingProps {
  data: CampaignWizardData
  onUpdate: (data: Partial<CampaignWizardData>) => void
}

export default function Budgeting({ data, onUpdate }: BudgetingProps) {
  const goalInfo = CAMPAIGN_GOALS.find(g => g.id === data.goal)

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount)
  }

  const handleBudgetChange = (value: number) => {
    onUpdate({ totalBudget: value })
  }

  const budgetPresets = [25000, 50000, 100000, 250000, 500000, 1000000]

  return (
    <div className="bg-white rounded-2xl shadow-lg p-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-3">
            Set Your Budget
          </h2>
          <p className="text-gray-600 text-lg">
            Define your campaign budget and see estimated reach
          </p>
        </div>

        {/* Selected Goal Reminder */}
        {goalInfo && (
          <div className={`mb-6 p-4 rounded-xl bg-gradient-to-r ${goalInfo.color} bg-opacity-10 border-2 border-opacity-20`}>
            <div className="flex items-center gap-3">
              <span className="text-3xl">{goalInfo.icon}</span>
              <div>
                <h3 className="font-semibold text-gray-900">{goalInfo.title}</h3>
                <p className="text-sm text-gray-600">CPM Rate: ₦{data.cpmRate.toFixed(2)} per 1,000 views</p>
              </div>
            </div>
          </div>
        )}

        {/* Budget Input */}
        <div className="mb-8">
          <div className="flex justify-between items-baseline mb-4">
            <label className="text-sm font-semibold text-gray-700">
              Total Campaign Budget
            </label>
            <span className="text-3xl font-bold text-indigo-600">
              {formatCurrency(data.totalBudget)}
            </span>
          </div>

          {/* Slider */}
          <input
            type="range"
            min="10000"
            max="5000000"
            step="5000"
            value={data.totalBudget}
            onChange={(e) => handleBudgetChange(Number(e.target.value))}
            className="w-full h-3 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
            style={{
              background: `linear-gradient(to right, rgb(79, 70, 229) 0%, rgb(79, 70, 229) ${
                ((data.totalBudget - 10000) / (5000000 - 10000)) * 100
              }%, rgb(229, 231, 235) ${
                ((data.totalBudget - 10000) / (5000000 - 10000)) * 100
              }%, rgb(229, 231, 235) 100%)`
            }}
          />

          <div className="flex justify-between text-xs text-gray-500 mt-2">
            <span>₦10,000</span>
            <span>₦5,000,000</span>
          </div>
        </div>

        {/* Budget Presets */}
        <div className="mb-8">
          <p className="text-sm font-medium text-gray-700 mb-3">Quick Select:</p>
          <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
            {budgetPresets.map((preset) => (
              <button
                key={preset}
                onClick={() => handleBudgetChange(preset)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                  data.totalBudget === preset
                    ? 'bg-indigo-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                ₦{(preset / 1000).toFixed(0)}k
              </button>
            ))}
          </div>
        </div>

        {/* Budget Breakdown */}
        <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-xl p-6 mb-6">
          <h3 className="font-semibold text-gray-900 mb-4">Budget Breakdown</h3>

          <div className="space-y-3">
            {/* Total Budget */}
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Total Budget</span>
              <span className="font-semibold text-gray-900">
                {formatCurrency(data.totalBudget)}
              </span>
            </div>

            {/* Management Fee */}
            <div className="flex justify-between items-center">
              <span className="text-gray-600 flex items-center gap-2">
                Platform Fee (15%)
                <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-0.5 rounded">
                  Service Fee
                </span>
              </span>
              <span className="font-semibold text-red-600">
                -{formatCurrency(data.managementFee)}
              </span>
            </div>

            <div className="border-t-2 border-gray-200 pt-3">
              {/* Campaign Pool */}
              <div className="flex justify-between items-center">
                <span className="font-semibold text-gray-900">Campaign Pool</span>
                <span className="font-bold text-xl text-green-600">
                  {formatCurrency(data.finalPool)}
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                This amount will be distributed to creators based on verified views
              </p>
            </div>
          </div>
        </div>

        {/* Estimated Reach */}
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-6 border-2 border-green-200"
        >
          <div className="text-center">
            <div className="text-4xl mb-2">📊</div>
            <h3 className="font-semibold text-gray-900 mb-2">Estimated Reach</h3>
            <div className="text-5xl font-bold text-green-600 mb-2">
              {data.estimatedReach.toLocaleString()}
            </div>
            <p className="text-sm text-gray-600">
              Potential views based on ₦{data.cpmRate} CPM rate
            </p>
          </div>

          {/* Reach Breakdown */}
          <div className="mt-4 pt-4 border-t border-green-200 text-sm">
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center">
                <p className="text-gray-600 mb-1">Potential Creators</p>
                <p className="font-bold text-gray-900">
                  {Math.floor(data.estimatedReach / 5000)} - {Math.ceil(data.estimatedReach / 2000)}
                </p>
              </div>
              <div className="text-center">
                <p className="text-gray-600 mb-1">Avg. per Creator</p>
                <p className="font-bold text-gray-900">
                  {Math.floor(data.estimatedReach / Math.ceil(data.estimatedReach / 3000)).toLocaleString()} views
                </p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Info Box */}
        <div className="mt-6 p-6 bg-blue-50 border border-blue-200 rounded-xl">
          <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
            <span className="text-xl">💡</span>
            Budget Tips
          </h4>
          <ul className="space-y-2 text-sm text-gray-600">
            <li className="flex items-start gap-2">
              <span className="text-blue-600 mt-0.5">•</span>
              <span>The 15% platform fee covers creator vetting, payment processing, and campaign management</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-600 mt-0.5">•</span>
              <span>Higher budgets typically attract more experienced creators</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-600 mt-0.5">•</span>
              <span>Recommended minimum: ₦50,000 for meaningful reach</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-blue-600 mt-0.5">•</span>
              <span>Creators are only paid for verified views tracked by our system</span>
            </li>
          </ul>
        </div>
      </motion.div>
    </div>
  )
}
