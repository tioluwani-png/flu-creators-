'use client'

import { motion } from 'framer-motion'
import { CAMPAIGN_GOALS, type CampaignGoal } from '@/lib/types/campaign-wizard'

interface GoalSelectionProps {
  selectedGoal: CampaignGoal | null
  onSelectGoal: (goal: CampaignGoal) => void
}

export default function GoalSelection({ selectedGoal, onSelectGoal }: GoalSelectionProps) {
  return (
    <div className="glass p-8">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold mb-3">
          Choose Your Campaign Goal
        </h2>
        <p className="text-white/60 text-lg">
          Select the objective that best aligns with your marketing goals
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {CAMPAIGN_GOALS.map((goal, index) => (
          <motion.button
            key={goal.id}
            onClick={() => onSelectGoal(goal.id)}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className={`relative p-6 rounded-xl border-2 transition-all text-left ${
              selectedGoal === goal.id
                ? 'border-[#00FF88] bg-[#00FF88]/10 shadow-lg ring-4 ring-[#00FF88]/30'
                : 'border-white/20 hover:border-purple-500/50 hover:bg-white/5'
            }`}
          >
            {/* Selected Indicator */}
            {selectedGoal === goal.id && (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="absolute top-4 right-4 w-8 h-8 bg-[#00FF88] rounded-full flex items-center justify-center text-[#0A0A0A]"
              >
                ✓
              </motion.div>
            )}

            {/* Gradient Background */}
            <div className={`absolute inset-0 bg-gradient-to-br ${goal.color} opacity-10 rounded-xl`} />

            {/* Icon */}
            <div className="relative text-5xl mb-4">
              {goal.icon}
            </div>

            {/* Title */}
            <h3 className="relative text-xl font-bold mb-2">
              {goal.title}
            </h3>

            {/* Description */}
            <p className="relative text-white/60 text-sm mb-4">
              {goal.description}
            </p>

            {/* Focus Badge */}
            <div className="relative">
              <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold bg-gradient-to-r ${goal.color} text-white`}>
                {goal.focus}
              </span>
            </div>

            {/* Features */}
            <div className="relative mt-4 pt-4 border-t border-white/10">
              <ul className="space-y-2 text-sm text-white/60">
                {goal.id === 'viral-spark' && (
                  <>
                    <li className="flex items-center gap-2">
                      <span className="text-green-500">✓</span>
                      Maximum views & reach
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="text-green-500">✓</span>
                      Brand awareness focus
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="text-green-500">✓</span>
                      CPM: ₦15 per 1000 views
                    </li>
                  </>
                )}
                {goal.id === 'product-review' && (
                  <>
                    <li className="flex items-center gap-2">
                      <span className="text-green-500">✓</span>
                      Detailed product showcase
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="text-green-500">✓</span>
                      Quality engagement
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="text-green-500">✓</span>
                      CPM: ₦20 per 1000 views
                    </li>
                  </>
                )}
                {goal.id === 'sales-driver' && (
                  <>
                    <li className="flex items-center gap-2">
                      <span className="text-green-500">✓</span>
                      Conversion focused
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="text-green-500">✓</span>
                      ROI driven results
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="text-green-500">✓</span>
                      CPM: ₦25 per 1000 views
                    </li>
                  </>
                )}
              </ul>
            </div>
          </motion.button>
        ))}
      </div>

      {/* Info Box */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4 }}
        className="mt-8 p-6 glass-hover border border-purple-500/30"
      >
        <div className="flex items-start gap-3">
          <div className="text-2xl">💡</div>
          <div>
            <h4 className="font-semibold mb-1">
              Not sure which to choose?
            </h4>
            <p className="text-sm text-white/60">
              The Viral Spark is perfect for new brands looking to build awareness.
              Product Review works best for established products needing social proof.
              Sales Driver is ideal when you have a clear conversion goal.
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
