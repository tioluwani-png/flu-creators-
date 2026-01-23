import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/client'

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { views_added } = await request.json()
    const submissionId = params.id

    if (!views_added || views_added <= 0) {
      return NextResponse.json(
        { error: 'Invalid views count' },
        { status: 400 }
      )
    }

    const supabase = createServerClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const adminClient = createAdminClient()

    const { data, error } = await adminClient.rpc('release_funds_to_creator', {
      p_submission_id: submissionId,
      p_views_added: views_added
    })

    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      )
    }

    const result = data[0]

    return NextResponse.json({
      success: result.success,
      amount_released: result.amount_released,
      views_added
    })
  } catch (error) {
    console.error('View verification error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
