'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import Link from 'next/link'

interface FraudAlert {
  id: string
  submission_id: string
  campaign_id: string
  alert_type: string
  severity: string
  description: string
  metadata: any
  is_resolved: boolean
  created_at: string
  submissions: any
  campaigns: any
}

interface FlaggedSubmission {
  id: string
  video_url: string
  views_count: number
  likes_count: number
  fraud_score: number
  is_flagged: boolean
  flag_reason: string
  flagged_at: string
  profiles: any
  campaigns: any
}

export default function FraudDetectionDashboard() {
  const [alerts, setAlerts] = useState<FraudAlert[]>([])
  const [submissions, setSubmissions] = useState<FlaggedSubmission[]>([])
  const [loading, setLoading] = useState(true)
  const [summary, setSummary] = useState({
    totalUnresolved: 0,
    critical: 0,
    high: 0,
    totalFlagged: 0,
    highRisk: 0
  })
  const [activeTab, setActiveTab] = useState<'alerts' | 'submissions'>('alerts')

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setLoading(true)

    try {
      const [alertsRes, submissionsRes] = await Promise.all([
        fetch('/api/admin/fraud-alerts'),
        fetch('/api/admin/flagged-submissions')
      ])

      const alertsData = await alertsRes.json()
      const submissionsData = await submissionsRes.json()

      setAlerts(alertsData.alerts || [])
      setSubmissions(submissionsData.submissions || [])
      setSummary({
        ...alertsData.summary,
        ...submissionsData.summary
      })
    } catch (error) {
      console.error('Error loading data:', error)
    }

    setLoading(false)
  }

  const resolveAlert = async (alertId: string) => {
    try {
      await fetch('/api/admin/fraud-alerts', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ alertId, action: 'resolve' })
      })

      loadData()
    } catch (error) {
      console.error('Error resolving alert:', error)
    }
  }

  const unflagSubmission = async (submissionId: string) => {
    try {
      await fetch('/api/admin/flagged-submissions', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ submissionId, action: 'unflag' })
      })

      loadData()
    } catch (error) {
      console.error('Error unflagging submission:', error)
    }
  }

  const getSeverityColor = (severity: string) => {
    const colors: Record<string, string> = {
      critical: 'bg-red-100 text-red-800 border-red-300',
      high: 'bg-orange-100 text-orange-800 border-orange-300',
      medium: 'bg-yellow-100 text-yellow-800 border-yellow-300',
      low: 'bg-blue-100 text-blue-800 border-blue-300'
    }
    return colors[severity] || colors.low
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading fraud detection data...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Fraud Detection Dashboard</h1>
              <p className="text-sm text-gray-600 mt-1">Monitor and manage fraud alerts</p>
            </div>
            <Link
              href="/dashboard"
              className="px-4 py-2 text-gray-700 hover:text-gray-900"
            >
              ← Back to Dashboard
            </Link>
          </div>
        </div>
      </nav>

      {/* Summary Cards */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-lg shadow-md p-4 border-l-4 border-red-500"
          >
            <p className="text-sm text-gray-600 mb-1">Critical Alerts</p>
            <p className="text-3xl font-bold text-red-600">{summary.critical}</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white rounded-lg shadow-md p-4 border-l-4 border-orange-500"
          >
            <p className="text-sm text-gray-600 mb-1">High Priority</p>
            <p className="text-3xl font-bold text-orange-600">{summary.high}</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white rounded-lg shadow-md p-4 border-l-4 border-yellow-500"
          >
            <p className="text-sm text-gray-600 mb-1">Total Unresolved</p>
            <p className="text-3xl font-bold text-yellow-600">{summary.totalUnresolved}</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="bg-white rounded-lg shadow-md p-4 border-l-4 border-purple-500"
          >
            <p className="text-sm text-gray-600 mb-1">Flagged Submissions</p>
            <p className="text-3xl font-bold text-purple-600">{summary.totalFlagged}</p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="bg-white rounded-lg shadow-md p-4 border-l-4 border-indigo-500"
          >
            <p className="text-sm text-gray-600 mb-1">High Risk</p>
            <p className="text-3xl font-bold text-indigo-600">{summary.highRisk}</p>
          </motion.div>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-lg shadow-md">
          <div className="border-b border-gray-200">
            <div className="flex">
              <button
                onClick={() => setActiveTab('alerts')}
                className={`flex-1 px-6 py-4 text-center font-semibold transition ${
                  activeTab === 'alerts'
                    ? 'border-b-2 border-indigo-600 text-indigo-600'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Fraud Alerts ({alerts.length})
              </button>
              <button
                onClick={() => setActiveTab('submissions')}
                className={`flex-1 px-6 py-4 text-center font-semibold transition ${
                  activeTab === 'submissions'
                    ? 'border-b-2 border-indigo-600 text-indigo-600'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Flagged Submissions ({submissions.length})
              </button>
            </div>
          </div>

          <div className="p-6">
            {activeTab === 'alerts' && (
              <div className="space-y-4">
                {alerts.length === 0 ? (
                  <p className="text-center text-gray-500 py-8">No unresolved alerts</p>
                ) : (
                  alerts.map((alert) => (
                    <motion.div
                      key={alert.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className={`border-2 rounded-lg p-4 ${getSeverityColor(alert.severity)}`}
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <span className="px-2 py-1 bg-white rounded text-xs font-semibold">
                              {alert.alert_type.toUpperCase().replace('_', ' ')}
                            </span>
                            <span className="px-2 py-1 bg-white rounded text-xs font-semibold">
                              {alert.severity.toUpperCase()}
                            </span>
                          </div>
                          <p className="font-medium text-gray-900 mb-2">{alert.description}</p>
                          {alert.campaigns && (
                            <p className="text-sm text-gray-700">
                              Campaign: <strong>{alert.campaigns.brand_name}</strong>
                            </p>
                          )}
                          {alert.submissions?.profiles && (
                            <p className="text-sm text-gray-700">
                              Creator: <strong>{alert.submissions.profiles.username}</strong>
                            </p>
                          )}
                          <p className="text-xs text-gray-600 mt-2">
                            {new Date(alert.created_at).toLocaleString()}
                          </p>
                        </div>
                        <button
                          onClick={() => resolveAlert(alert.id)}
                          className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 transition"
                        >
                          Resolve
                        </button>
                      </div>
                    </motion.div>
                  ))
                )}
              </div>
            )}

            {activeTab === 'submissions' && (
              <div className="space-y-4">
                {submissions.length === 0 ? (
                  <p className="text-center text-gray-500 py-8">No flagged submissions</p>
                ) : (
                  submissions.map((submission) => (
                    <motion.div
                      key={submission.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition"
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <span className="px-3 py-1 bg-red-100 text-red-800 rounded-full text-xs font-semibold">
                              Fraud Score: {submission.fraud_score}/100
                            </span>
                            {submission.fraud_score >= 70 && (
                              <span className="px-3 py-1 bg-red-600 text-white rounded-full text-xs font-semibold">
                                HIGH RISK
                              </span>
                            )}
                          </div>

                          <p className="font-medium text-gray-900 mb-2">{submission.flag_reason}</p>

                          <div className="grid grid-cols-2 gap-4 mt-3">
                            <div>
                              <p className="text-sm text-gray-600">Views / Likes</p>
                              <p className="font-semibold">
                                {submission.views_count.toLocaleString()} / {submission.likes_count.toLocaleString()}
                              </p>
                            </div>
                            <div>
                              <p className="text-sm text-gray-600">Engagement Rate</p>
                              <p className="font-semibold">
                                {((submission.likes_count / submission.views_count) * 100).toFixed(3)}%
                              </p>
                            </div>
                          </div>

                          {submission.profiles && (
                            <p className="text-sm text-gray-700 mt-2">
                              Creator: <strong>{submission.profiles.username}</strong> ({submission.profiles.tier_level})
                            </p>
                          )}

                          {submission.campaigns && (
                            <p className="text-sm text-gray-700">
                              Campaign: <strong>{submission.campaigns.brand_name}</strong>
                            </p>
                          )}

                          <a
                            href={submission.video_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm text-indigo-600 hover:text-indigo-700 mt-2 inline-block"
                          >
                            View Video →
                          </a>
                        </div>

                        <div className="flex flex-col gap-2">
                          <button
                            onClick={() => unflagSubmission(submission.id)}
                            className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 transition"
                          >
                            Unflag & Reactivate
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
