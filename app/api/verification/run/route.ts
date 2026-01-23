import { NextRequest, NextResponse } from 'next/server'
import { runVerificationWorker } from '@/lib/workers/verification-worker'

/**
 * API route to run verification worker
 * Can verify single submission or all active submissions
 */
export async function POST(request: NextRequest) {
  try {
    // Check for worker secret (security)
    const authHeader = request.headers.get('authorization')
    const workerSecret = process.env.VERIFICATION_WORKER_SECRET || 'dev-secret'

    if (authHeader !== `Bearer ${workerSecret}`) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const body = await request.json().catch(() => ({}))
    const { submissionId } = body

    console.log('[API] Running verification worker', { submissionId })

    const startTime = Date.now()
    const result = await runVerificationWorker(submissionId)
    const duration = Date.now() - startTime

    const summary = Array.isArray(result)
      ? {
          totalVerified: result.length,
          flagged: result.filter(r => r.flagged).length,
          passed: result.filter(r => r.passed).length,
          highRisk: result.filter(r => r.fraudScore.riskLevel === 'high' || r.fraudScore.riskLevel === 'critical').length,
          duration: `${duration}ms`
        }
      : {
          submissionId: result.submissionId,
          flagged: result.flagged,
          fraudScore: result.fraudScore.total,
          riskLevel: result.fraudScore.riskLevel,
          alerts: result.alerts.length,
          duration: `${duration}ms`
        }

    return NextResponse.json({
      success: true,
      summary,
      results: result
    })
  } catch (error) {
    console.error('[API] Verification worker error:', error)
    return NextResponse.json(
      {
        error: 'Verification failed',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

/**
 * GET endpoint to check worker status
 */
export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization')
  const workerSecret = process.env.VERIFICATION_WORKER_SECRET || 'dev-secret'

  if (authHeader !== `Bearer ${workerSecret}`) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    )
  }

  return NextResponse.json({
    status: 'operational',
    message: 'Verification worker is ready',
    endpoint: '/api/verification/run',
    method: 'POST',
    requiresAuth: true
  })
}
