import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'

/**
 * GET /api/admin/flagged-submissions
 * Fetch all flagged submissions with details
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = createServerClient()

    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const searchParams = request.nextUrl.searchParams
    const minScore = parseInt(searchParams.get('minScore') || '0')
    const limit = parseInt(searchParams.get('limit') || '50')

    const { data: submissions, error } = await supabase
      .from('submissions')
      .select(`
        *,
        profiles:creator_id (
          id,
          username,
          wallet_balance,
          tier_level
        ),
        campaigns:campaign_id (
          id,
          brand_name,
          cpm_rate,
          remaining_pool
        )
      `)
      .eq('is_flagged', true)
      .gte('fraud_score', minScore)
      .order('flagged_at', { ascending: false })
      .limit(limit)

    if (error) {
      throw error
    }

    // Get summary
    const { count: totalFlagged } = await supabase
      .from('submissions')
      .select('*', { count: 'exact', head: true })
      .eq('is_flagged', true)

    const { count: highRisk } = await supabase
      .from('submissions')
      .select('*', { count: 'exact', head: true })
      .eq('is_flagged', true)
      .gte('fraud_score', 70)

    return NextResponse.json({
      submissions,
      summary: {
        totalFlagged: totalFlagged || 0,
        highRisk: highRisk || 0
      }
    })
  } catch (error) {
    console.error('[API] Error fetching flagged submissions:', error)
    return NextResponse.json(
      { error: 'Failed to fetch submissions' },
      { status: 500 }
    )
  }
}

/**
 * PATCH /api/admin/flagged-submissions
 * Update flagged submission status
 */
export async function PATCH(request: NextRequest) {
  try {
    const supabase = createServerClient()

    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const { submissionId, action } = await request.json()

    if (!submissionId) {
      return NextResponse.json(
        { error: 'Submission ID required' },
        { status: 400 }
      )
    }

    if (action === 'unflag') {
      // Remove flag and reactivate
      const { error } = await supabase
        .from('submissions')
        .update({
          is_flagged: false,
          fraud_score: 0,
          flag_reason: null,
          status: 'active'
        })
        .eq('id', submissionId)

      if (error) throw error

      return NextResponse.json({
        success: true,
        message: 'Submission unflagged and reactivated'
      })
    }

    if (action === 'permanently_reject') {
      const { error } = await supabase
        .from('submissions')
        .update({
          status: 'rejected'
        })
        .eq('id', submissionId)

      if (error) throw error

      return NextResponse.json({
        success: true,
        message: 'Submission permanently rejected'
      })
    }

    return NextResponse.json(
      { error: 'Invalid action' },
      { status: 400 }
    )
  } catch (error) {
    console.error('[API] Error updating submission:', error)
    return NextResponse.json(
      { error: 'Failed to update submission' },
      { status: 500 }
    )
  }
}
