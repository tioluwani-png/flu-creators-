import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'

/**
 * GET /api/admin/fraud-alerts
 * Fetch all unresolved fraud alerts
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = createServerClient()

    // Check authentication (in production, verify admin role)
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Get query parameters
    const searchParams = request.nextUrl.searchParams
    const resolved = searchParams.get('resolved') === 'true'
    const severity = searchParams.get('severity')
    const limit = parseInt(searchParams.get('limit') || '50')

    // Build query
    let query = supabase
      .from('fraud_alerts')
      .select(`
        *,
        submissions:submission_id (
          id,
          video_url,
          views_count,
          likes_count,
          fraud_score,
          creator_id,
          profiles:creator_id (
            id,
            username
          )
        ),
        campaigns:campaign_id (
          id,
          brand_name,
          total_pool,
          remaining_pool
        )
      `)
      .order('created_at', { ascending: false })
      .limit(limit)

    if (!resolved) {
      query = query.eq('is_resolved', false)
    }

    if (severity) {
      query = query.eq('severity', severity)
    }

    const { data: alerts, error } = await query

    if (error) {
      throw error
    }

    // Get summary statistics
    const { count: totalUnresolved } = await supabase
      .from('fraud_alerts')
      .select('*', { count: 'exact', head: true })
      .eq('is_resolved', false)

    const { count: criticalCount } = await supabase
      .from('fraud_alerts')
      .select('*', { count: 'exact', head: true })
      .eq('is_resolved', false)
      .eq('severity', 'critical')

    const { count: highCount } = await supabase
      .from('fraud_alerts')
      .select('*', { count: 'exact', head: true })
      .eq('is_resolved', false)
      .eq('severity', 'high')

    return NextResponse.json({
      alerts,
      summary: {
        totalUnresolved: totalUnresolved || 0,
        critical: criticalCount || 0,
        high: highCount || 0
      }
    })
  } catch (error) {
    console.error('[API] Error fetching fraud alerts:', error)
    return NextResponse.json(
      { error: 'Failed to fetch alerts' },
      { status: 500 }
    )
  }
}

/**
 * PATCH /api/admin/fraud-alerts
 * Resolve a fraud alert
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

    const { alertId, action } = await request.json()

    if (!alertId) {
      return NextResponse.json(
        { error: 'Alert ID required' },
        { status: 400 }
      )
    }

    if (action === 'resolve') {
      const { error } = await supabase
        .from('fraud_alerts')
        .update({
          is_resolved: true,
          resolved_at: new Date().toISOString(),
          resolved_by: user.id
        })
        .eq('id', alertId)

      if (error) throw error

      return NextResponse.json({
        success: true,
        message: 'Alert resolved'
      })
    }

    return NextResponse.json(
      { error: 'Invalid action' },
      { status: 400 }
    )
  } catch (error) {
    console.error('[API] Error updating alert:', error)
    return NextResponse.json(
      { error: 'Failed to update alert' },
      { status: 500 }
    )
  }
}
