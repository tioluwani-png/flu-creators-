'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import type { CampaignWizardData } from '@/lib/types/campaign-wizard'

interface CampaignBriefProps {
  data: CampaignWizardData
  onUpdate: (data: Partial<CampaignWizardData>) => void
}

export default function CampaignBrief({ data, onUpdate }: CampaignBriefProps) {
  const [hashtagInput, setHashtagInput] = useState('')

  const addHashtag = () => {
    if (hashtagInput.trim()) {
      const tag = hashtagInput.trim().startsWith('#')
        ? hashtagInput.trim()
        : `#${hashtagInput.trim()}`
      onUpdate({ hashtags: [...data.hashtags, tag] })
      setHashtagInput('')
    }
  }

  const removeHashtag = (index: number) => {
    onUpdate({
      hashtags: data.hashtags.filter((_, i) => i !== index)
    })
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      addHashtag()
    }
  }

  const formatDateForInput = (date: Date | null) => {
    if (!date) return ''
    return date.toISOString().split('T')[0]
  }

  return (
    <div className="bg-white rounded-2xl shadow-lg p-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-gray-900 mb-3">
            Campaign Details
          </h2>
          <p className="text-gray-600 text-lg">
            Tell creators what your campaign is all about
          </p>
        </div>

        <div className="space-y-6">
          {/* Campaign Title */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Campaign Title *
            </label>
            <input
              type="text"
              value={data.title}
              onChange={(e) => onUpdate({ title: e.target.value })}
              placeholder="e.g., Summer Fashion Collection Launch"
              maxLength={100}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-lg"
            />
            <p className="mt-1 text-xs text-gray-500">
              {data.title.length}/100 characters
            </p>
          </div>

          {/* Campaign Description */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Campaign Description *
            </label>
            <textarea
              value={data.description}
              onChange={(e) => onUpdate({ description: e.target.value })}
              placeholder="Describe your campaign goals, target audience, key messages, and any specific requirements for creators..."
              rows={6}
              maxLength={1000}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent resize-none"
            />
            <p className="mt-1 text-xs text-gray-500">
              {data.description.length}/1000 characters
            </p>
          </div>

          {/* Hashtag Requirements */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Required Hashtags
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={hashtagInput}
                onChange={(e) => setHashtagInput(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Enter hashtag and press Enter"
                className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
              <button
                onClick={addHashtag}
                type="button"
                className="px-6 py-3 bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 transition"
              >
                Add
              </button>
            </div>

            {/* Hashtag List */}
            {data.hashtags.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {data.hashtags.map((tag, index) => (
                  <motion.span
                    key={index}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    exit={{ scale: 0 }}
                    className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-100 text-indigo-800 rounded-full text-sm font-medium"
                  >
                    {tag}
                    <button
                      onClick={() => removeHashtag(index)}
                      className="hover:text-indigo-900"
                    >
                      ×
                    </button>
                  </motion.span>
                ))}
              </div>
            )}
            <p className="mt-2 text-xs text-gray-500">
              Creators will be required to include these hashtags in their content
            </p>
          </div>

          {/* Date Range */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Start Date *
              </label>
              <input
                type="date"
                value={formatDateForInput(data.startDate)}
                onChange={(e) =>
                  onUpdate({ startDate: e.target.value ? new Date(e.target.value) : null })
                }
                min={new Date().toISOString().split('T')[0]}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                End Date *
              </label>
              <input
                type="date"
                value={formatDateForInput(data.endDate)}
                onChange={(e) =>
                  onUpdate({ endDate: e.target.value ? new Date(e.target.value) : null })
                }
                min={formatDateForInput(data.startDate || new Date())}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Campaign Duration Info */}
          {data.startDate && data.endDate && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="p-4 bg-green-50 border border-green-200 rounded-lg"
            >
              <div className="flex items-center gap-2 text-green-800">
                <span className="text-lg">📅</span>
                <span className="font-semibold">
                  Campaign Duration:{' '}
                  {Math.ceil(
                    (data.endDate.getTime() - data.startDate.getTime()) /
                      (1000 * 60 * 60 * 24)
                  )}{' '}
                  days
                </span>
              </div>
            </motion.div>
          )}

          {/* Tips */}
          <div className="p-6 bg-blue-50 border border-blue-200 rounded-xl">
            <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <span className="text-xl">💡</span>
              Campaign Brief Tips
            </h4>
            <ul className="space-y-2 text-sm text-gray-600">
              <li className="flex items-start gap-2">
                <span className="text-blue-600 mt-0.5">•</span>
                <span>Be specific about your target audience and key messages</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-blue-600 mt-0.5">•</span>
                <span>Include any dos and don'ts for content creation</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-blue-600 mt-0.5">•</span>
                <span>Mention tone of voice (casual, professional, humorous, etc.)</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-blue-600 mt-0.5">•</span>
                <span>Longer campaigns (30+ days) typically perform better</span>
              </li>
            </ul>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
