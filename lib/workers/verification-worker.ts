import { createAdminClient } from '@/lib/supabase/client'
import { fetchSocialMediaData } from '@/lib/services/social-media-parser'
import type {
  VerificationResult,
  VelocityCheck,
  EngagementCheck,
  FraudAlert,
  CampaignDrainCheck,
  VerificationWorkerConfig
} from '@/lib/types/verification-worker'
import {
  calculateFraudScore,
  getSeverityFromRiskLevel,
  DEFAULT_VERIFICATION_CONFIG
} from '@/lib/types/verification-worker'

/**
 * Main Verification Worker class
 * Runs fraud detection checks on submissions
 */
export class VerificationWorker {
  private config: VerificationWorkerConfig
  private supabase = createAdminClient()

  constructor(config?: Partial<VerificationWorkerConfig>) {
    this.config = { ...DEFAULT_VERIFICATION_CONFIG, ...config }
  }

  /**
   * Verify a single submission
   */
  async verifySubmission(submissionId: string): Promise<VerificationResult> {
    console.log(`[VerificationWorker] Starting verification for submission ${submissionId}`)

    try {
      // Get submission details
      const { data: submission, error } = await this.supabase
        .from('submissions')
        .select('*, campaigns(*)')
        .eq('id', submissionId)
        .single()

      if (error || !submission) {
        throw new Error(`Submission not found: ${submissionId}`)
      }

      // Only verify active submissions
      if (submission.status !== 'active') {
        console.log(`[VerificationWorker] Skipping non-active submission ${submissionId}`)
        return this.createSkippedResult(submissionId)
      }

      // Fetch current social media data
      const socialData = await fetchSocialMediaData(submission.video_url)

      // Update submission with latest data
      await this.updateSubmissionData(submissionId, socialData)

      // Run velocity check
      const velocityCheck = await this.checkVelocity(submissionId, socialData.viewsCount)

      // Run engagement check
      const engagementCheck = await this.checkEngagement(
        submissionId,
        socialData.viewsCount,
        socialData.likesCount,
        socialData.commentsCount,
        socialData.sharesCount
      )

      // Calculate fraud score
      const fraudScore = calculateFraudScore(velocityCheck, engagementCheck)

      // Determine if should be flagged
      const shouldFlag = fraudScore.total >= this.config.fraudScoreThreshold

      const alerts: FraudAlert[] = []

      // Flag submission if needed
      if (shouldFlag) {
        const flagReason = this.generateFlagReason(velocityCheck, engagementCheck, fraudScore)

        await this.flagSubmission(submissionId, fraudScore.total, flagReason)

        // Create alerts
        if (velocityCheck?.isHighVelocity) {
          const alert = await this.createAlert(
            submissionId,
            submission.campaign_id,
            'high_velocity',
            getSeverityFromRiskLevel(fraudScore.riskLevel),
            `High velocity detected: ${velocityCheck.viewsGained} views in ${velocityCheck.timePeriodMinutes} minutes`,
            { velocityCheck }
          )
          if (alert) alerts.push(alert)
        }

        if (engagementCheck?.isLowEngagement) {
          const alert = await this.createAlert(
            submissionId,
            submission.campaign_id,
            'low_engagement',
            getSeverityFromRiskLevel(fraudScore.riskLevel),
            `Low engagement: ${engagementCheck.likesCount} likes on ${engagementCheck.viewsCount} views (${(engagementCheck.engagementRatio * 100).toFixed(2)}%)`,
            { engagementCheck }
          )
          if (alert) alerts.push(alert)
        }

        if (fraudScore.total >= 70) {
          const alert = await this.createAlert(
            submissionId,
            submission.campaign_id,
            'high_fraud_score',
            'critical',
            `High fraud score: ${fraudScore.total}/100`,
            { fraudScore }
          )
          if (alert) alerts.push(alert)
        }

        console.log(`[VerificationWorker] Submission ${submissionId} FLAGGED with score ${fraudScore.total}`)
      }

      // Check for suspicious campaign drain
      await this.checkCampaignDrain(submission.campaign_id)

      // Record view history
      await this.recordViewHistory(submissionId, socialData)

      return {
        submissionId,
        passed: !shouldFlag,
        fraudScore,
        velocityCheck,
        engagementCheck,
        flagged: shouldFlag,
        flagReason: shouldFlag ? this.generateFlagReason(velocityCheck, engagementCheck, fraudScore) : undefined,
        alerts,
        timestamp: new Date()
      }
    } catch (error) {
      console.error(`[VerificationWorker] Error verifying submission ${submissionId}:`, error)
      throw error
    }
  }

  /**
   * Check velocity: views gained in time period
   */
  private async checkVelocity(
    submissionId: string,
    currentViews: number
  ): Promise<VelocityCheck | null> {
    try {
      // Get view history from specified minutes ago
      const { data: history } = await this.supabase
        .from('view_history')
        .select('views_count, checked_at')
        .eq('submission_id', submissionId)
        .gte('checked_at', new Date(Date.now() - this.config.velocityTimeMinutes * 60 * 1000).toISOString())
        .order('checked_at', { ascending: true })
        .limit(1)
        .single()

      const previousViews = history?.views_count || 0
      const viewsGained = currentViews - previousViews
      const velocityPerHour = (viewsGained / this.config.velocityTimeMinutes) * 60

      const isHighVelocity = viewsGained > this.config.velocityThreshold

      return {
        submissionId,
        previousViews,
        currentViews,
        viewsGained,
        timePeriodMinutes: this.config.velocityTimeMinutes,
        velocityPerHour: Math.round(velocityPerHour),
        isHighVelocity,
        threshold: this.config.velocityThreshold
      }
    } catch (error) {
      console.error(`[VerificationWorker] Error checking velocity:`, error)
      return null
    }
  }

  /**
   * Check engagement ratio: likes / views
   */
  private async checkEngagement(
    submissionId: string,
    viewsCount: number,
    likesCount: number,
    commentsCount: number,
    sharesCount: number
  ): Promise<EngagementCheck | null> {
    try {
      const engagementRatio = viewsCount > 0 ? likesCount / viewsCount : 0

      const isLowEngagement =
        viewsCount >= this.config.minViewsForEngagementCheck &&
        engagementRatio < this.config.engagementThreshold

      return {
        submissionId,
        viewsCount,
        likesCount,
        commentsCount,
        sharesCount,
        engagementRatio,
        isLowEngagement,
        threshold: this.config.engagementThreshold
      }
    } catch (error) {
      console.error(`[VerificationWorker] Error checking engagement:`, error)
      return null
    }
  }

  /**
   * Flag submission and pause payout
   */
  private async flagSubmission(
    submissionId: string,
    fraudScore: number,
    flagReason: string
  ): Promise<void> {
    const { error } = await this.supabase.rpc('flag_submission', {
      p_submission_id: submissionId,
      p_fraud_score: fraudScore,
      p_flag_reason: flagReason
    })

    if (error) {
      console.error(`[VerificationWorker] Error flagging submission:`, error)
      throw error
    }

    console.log(`[VerificationWorker] Flagged submission ${submissionId}: ${flagReason}`)
  }

  /**
   * Create fraud alert
   */
  private async createAlert(
    submissionId: string,
    campaignId: string,
    alertType: 'high_velocity' | 'low_engagement' | 'suspicious_drain' | 'high_fraud_score',
    severity: 'low' | 'medium' | 'high' | 'critical',
    description: string,
    metadata: Record<string, any>
  ): Promise<FraudAlert | null> {
    try {
      const { data: alertId } = await this.supabase.rpc('create_fraud_alert', {
        p_submission_id: submissionId,
        p_campaign_id: campaignId,
        p_alert_type: alertType,
        p_severity: severity,
        p_description: description,
        p_metadata: metadata
      })

      if (!alertId) {
        return null
      }

      return {
        id: alertId,
        submissionId,
        campaignId,
        alertType,
        severity,
        description,
        metadata,
        isResolved: false,
        createdAt: new Date()
      }
    } catch (error) {
      console.error(`[VerificationWorker] Error creating alert:`, error)
      return null
    }
  }

  /**
   * Check for suspicious campaign drain
   */
  private async checkCampaignDrain(campaignId: string): Promise<CampaignDrainCheck | null> {
    try {
      const { data: drainCheck } = await this.supabase.rpc('check_suspicious_drain', {
        p_campaign_id: campaignId,
        p_hours: 24
      })

      if (!drainCheck || drainCheck.length === 0) {
        return null
      }

      const result = drainCheck[0]

      if (result.is_suspicious) {
        // Get recent submissions count
        const { count: recentCount } = await this.supabase
          .from('submissions')
          .select('*', { count: 'exact', head: true })
          .eq('campaign_id', campaignId)
          .gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())

        const { count: flaggedCount } = await this.supabase
          .from('submissions')
          .select('*', { count: 'exact', head: true })
          .eq('campaign_id', campaignId)
          .eq('is_flagged', true)

        const drainResult: CampaignDrainCheck = {
          campaignId: result.campaign_id,
          totalPool: result.total_pool,
          remainingPool: result.remaining_pool,
          drainedAmount: result.drained_amount,
          drainPercentage: result.drain_percentage,
          isSuspicious: result.is_suspicious,
          recentSubmissions: recentCount || 0,
          flaggedSubmissions: flaggedCount || 0
        }

        // Create alert for suspicious drain
        await this.createAlert(
          campaignId,
          campaignId,
          'suspicious_drain',
          'critical',
          `Campaign pool draining suspiciously fast: ${result.drain_percentage}% of ₦${result.total_pool} drained`,
          drainResult
        )

        console.log(`[VerificationWorker] Suspicious drain detected for campaign ${campaignId}`)

        return drainResult
      }

      return null
    } catch (error) {
      console.error(`[VerificationWorker] Error checking campaign drain:`, error)
      return null
    }
  }

  /**
   * Update submission with latest social media data
   */
  private async updateSubmissionData(
    submissionId: string,
    socialData: any
  ): Promise<void> {
    await this.supabase
      .from('submissions')
      .update({
        views_count: socialData.viewsCount,
        likes_count: socialData.likesCount,
        comments_count: socialData.commentsCount,
        shares_count: socialData.sharesCount,
        last_view_count: socialData.viewsCount,
        last_view_check_at: new Date().toISOString()
      })
      .eq('id', submissionId)
  }

  /**
   * Record view history for velocity tracking
   */
  private async recordViewHistory(submissionId: string, socialData: any): Promise<void> {
    await this.supabase
      .from('view_history')
      .insert({
        submission_id: submissionId,
        views_count: socialData.viewsCount,
        likes_count: socialData.likesCount,
        comments_count: socialData.commentsCount,
        shares_count: socialData.sharesCount,
        checked_at: new Date().toISOString()
      })
  }

  /**
   * Generate flag reason from checks
   */
  private generateFlagReason(
    velocityCheck: VelocityCheck | null,
    engagementCheck: EngagementCheck | null,
    fraudScore: any
  ): string {
    const reasons: string[] = []

    if (velocityCheck?.isHighVelocity) {
      reasons.push(
        `High velocity: ${velocityCheck.viewsGained} views in ${velocityCheck.timePeriodMinutes} minutes (${velocityCheck.velocityPerHour}/hour)`
      )
    }

    if (engagementCheck?.isLowEngagement) {
      reasons.push(
        `Low engagement: ${engagementCheck.likesCount} likes on ${engagementCheck.viewsCount} views (${(engagementCheck.engagementRatio * 100).toFixed(3)}%)`
      )
    }

    reasons.push(`Fraud score: ${fraudScore.total}/100 (${fraudScore.riskLevel})`)

    return reasons.join('; ')
  }

  /**
   * Create skipped result for non-active submissions
   */
  private createSkippedResult(submissionId: string): VerificationResult {
    return {
      submissionId,
      passed: true,
      fraudScore: {
        total: 0,
        factors: {
          highVelocity: 0,
          lowEngagement: 0,
          suspiciousPattern: 0,
          accountAge: 0,
          historicalBehavior: 0
        },
        riskLevel: 'low'
      },
      velocityCheck: null,
      engagementCheck: null,
      flagged: false,
      alerts: [],
      timestamp: new Date()
    }
  }

  /**
   * Verify all active submissions
   */
  async verifyAllActiveSubmissions(): Promise<VerificationResult[]> {
    console.log('[VerificationWorker] Starting bulk verification of active submissions')

    const { data: submissions } = await this.supabase
      .from('submissions')
      .select('id')
      .eq('status', 'active')

    if (!submissions || submissions.length === 0) {
      console.log('[VerificationWorker] No active submissions to verify')
      return []
    }

    console.log(`[VerificationWorker] Found ${submissions.length} active submissions to verify`)

    const results: VerificationResult[] = []

    for (const submission of submissions) {
      try {
        const result = await this.verifySubmission(submission.id)
        results.push(result)

        // Small delay to avoid overwhelming the system
        await new Promise(resolve => setTimeout(resolve, 1000))
      } catch (error) {
        console.error(`[VerificationWorker] Error verifying ${submission.id}:`, error)
      }
    }

    console.log(`[VerificationWorker] Bulk verification complete: ${results.length} submissions verified`)

    return results
  }
}

/**
 * Create and run verification worker
 */
export async function runVerificationWorker(
  submissionId?: string
): Promise<VerificationResult | VerificationResult[]> {
  const worker = new VerificationWorker()

  if (submissionId) {
    return await worker.verifySubmission(submissionId)
  } else {
    return await worker.verifyAllActiveSubmissions()
  }
}
