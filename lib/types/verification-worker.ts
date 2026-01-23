export interface SocialMediaData {
  videoUrl: string
  platform: 'tiktok' | 'instagram' | 'youtube' | 'twitter'
  viewsCount: number
  likesCount: number
  commentsCount: number
  sharesCount: number
  engagementRate: number
  uploadDate: Date
  fetchedAt: Date
}

export interface VelocityCheck {
  submissionId: string
  previousViews: number
  currentViews: number
  viewsGained: number
  timePeriodMinutes: number
  velocityPerHour: number
  isHighVelocity: boolean
  threshold: number
}

export interface EngagementCheck {
  submissionId: string
  viewsCount: number
  likesCount: number
  commentsCount: number
  sharesCount: number
  engagementRatio: number
  isLowEngagement: boolean
  threshold: number
}

export interface FraudScore {
  total: number
  factors: {
    highVelocity: number
    lowEngagement: number
    suspiciousPattern: number
    accountAge: number
    historicalBehavior: number
  }
  riskLevel: 'low' | 'medium' | 'high' | 'critical'
}

export interface FraudAlert {
  id: string
  submissionId: string
  campaignId: string
  alertType: 'high_velocity' | 'low_engagement' | 'suspicious_drain' | 'high_fraud_score'
  severity: 'low' | 'medium' | 'high' | 'critical'
  description: string
  metadata: Record<string, any>
  isResolved: boolean
  resolvedAt?: Date
  resolvedBy?: string
  createdAt: Date
}

export interface VerificationResult {
  submissionId: string
  passed: boolean
  fraudScore: FraudScore
  velocityCheck: VelocityCheck | null
  engagementCheck: EngagementCheck | null
  flagged: boolean
  flagReason?: string
  alerts: FraudAlert[]
  timestamp: Date
}

export interface CampaignDrainCheck {
  campaignId: string
  totalPool: number
  remainingPool: number
  drainedAmount: number
  drainPercentage: number
  isSuspicious: boolean
  recentSubmissions: number
  flaggedSubmissions: number
}

export interface VerificationWorkerConfig {
  velocityThreshold: number // views gained in time period
  velocityTimeMinutes: number // time period in minutes
  engagementThreshold: number // minimum engagement ratio
  minViewsForEngagementCheck: number // minimum views to check engagement
  suspiciousDrainThreshold: number // pool amount threshold
  suspiciousDrainPercentage: number // percentage drained threshold
  fraudScoreThreshold: number // score above which to flag
}

export const DEFAULT_VERIFICATION_CONFIG: VerificationWorkerConfig = {
  velocityThreshold: 5000, // 5000+ views in 15 minutes is suspicious
  velocityTimeMinutes: 15,
  engagementThreshold: 0.005, // 0.5% minimum engagement
  minViewsForEngagementCheck: 10000,
  suspiciousDrainThreshold: 50000, // ₦50,000+
  suspiciousDrainPercentage: 50, // 50%+ drained
  fraudScoreThreshold: 70 // Flag if score >= 70
}

export function calculateFraudScore(
  velocityCheck: VelocityCheck | null,
  engagementCheck: EngagementCheck | null
): FraudScore {
  let total = 0
  const factors = {
    highVelocity: 0,
    lowEngagement: 0,
    suspiciousPattern: 0,
    accountAge: 0,
    historicalBehavior: 0
  }

  // High velocity check (up to 40 points)
  if (velocityCheck?.isHighVelocity) {
    const velocityScore = Math.min(40, (velocityCheck.viewsGained / 10000) * 40)
    factors.highVelocity = Math.round(velocityScore)
    total += factors.highVelocity
  }

  // Low engagement check (up to 35 points)
  if (engagementCheck?.isLowEngagement) {
    const engagementScore = Math.min(35, (0.005 - engagementCheck.engagementRatio) * 7000)
    factors.lowEngagement = Math.round(engagementScore)
    total += factors.lowEngagement
  }

  // Suspicious pattern detection (up to 25 points)
  if (velocityCheck?.isHighVelocity && engagementCheck?.isLowEngagement) {
    factors.suspiciousPattern = 25 // Both flags = very suspicious
    total += factors.suspiciousPattern
  }

  // Determine risk level
  let riskLevel: 'low' | 'medium' | 'high' | 'critical' = 'low'
  if (total >= 80) riskLevel = 'critical'
  else if (total >= 60) riskLevel = 'high'
  else if (total >= 30) riskLevel = 'medium'

  return {
    total: Math.min(100, total),
    factors,
    riskLevel
  }
}

export function getSeverityFromRiskLevel(riskLevel: string): 'low' | 'medium' | 'high' | 'critical' {
  if (riskLevel === 'critical') return 'critical'
  if (riskLevel === 'high') return 'high'
  if (riskLevel === 'medium') return 'medium'
  return 'low'
}
