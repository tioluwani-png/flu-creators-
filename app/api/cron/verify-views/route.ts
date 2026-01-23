import { NextRequest, NextResponse } from 'next/server'
import { trackAllActiveSubmissions } from '@/lib/services/view-tracker'

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization')

  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    )
  }

  try {
    const results = await trackAllActiveSubmissions()

    const summary = {
      total_submissions: results.length,
      successful: results.filter(r => r.success).length,
      failed: results.filter(r => !r.success).length,
      total_views_added: results.reduce((sum, r) => sum + r.viewsAdded, 0),
      total_amount_released: results.reduce((sum, r) => sum + r.amountReleased, 0),
      results: results.map(r => ({
        submissionId: r.submissionId,
        viewsAdded: r.viewsAdded,
        amountReleased: r.amountReleased,
        success: r.success,
        error: r.error
      }))
    }

    console.log('View verification summary:', summary)

    return NextResponse.json(summary)
  } catch (error) {
    console.error('Cron job error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
