import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'
import { MANAGEMENT_FEE_PERCENTAGE } from '@/lib/types/campaign-wizard'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      goal,
      title,
      description,
      hashtags,
      startDate,
      endDate,
      totalBudget,
      cpmRate,
      assets
    } = body

    // Validate required fields
    if (!goal || !title || !description || !startDate || !endDate || !totalBudget || !cpmRate) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    const supabase = createServerClient()

    // Check authentication
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Calculate management fee and final pool
    const managementFee = totalBudget * MANAGEMENT_FEE_PERCENTAGE
    const finalPool = totalBudget - managementFee

    // Validate budget
    if (totalBudget < 10000) {
      return NextResponse.json(
        { error: 'Minimum campaign budget is ₦10,000' },
        { status: 400 }
      )
    }

    // Prepare assets JSON
    const assetsJson = {
      goal,
      hashtags: hashtags || [],
      guidelines: description,
      assets: assets || [],
      dos: [
        'Create authentic and engaging content',
        'Include required hashtags',
        'Follow brand guidelines',
        'Ensure video quality is high'
      ],
      donts: [
        'Use competitor products',
        'Make false claims',
        'Include inappropriate content',
        'Ignore brand messaging'
      ]
    }

    // Create campaign in database
    const { data: campaign, error: campaignError } = await supabase
      .from('campaigns')
      .insert({
        brand_id: user.id, // Link campaign to brand user
        brand_name: title,
        total_pool: finalPool, // Store the pool after fee deduction
        remaining_pool: finalPool,
        cpm_rate: cpmRate,
        assets_json: assetsJson,
        status: 'active'
      })
      .select()
      .single()

    if (campaignError) {
      console.error('Campaign creation error:', campaignError)
      return NextResponse.json(
        { error: 'Failed to create campaign: ' + campaignError.message },
        { status: 500 }
      )
    }

    // In production, you would:
    // 1. Store the full payment details including management fee
    // 2. Create a payment transaction record
    // 3. Track the management fee separately for accounting

    // For now, return success
    return NextResponse.json({
      success: true,
      campaignId: campaign.id,
      totalBudget,
      managementFee,
      finalPool,
      message: 'Campaign created successfully'
    })
  } catch (error) {
    console.error('Campaign creation error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
