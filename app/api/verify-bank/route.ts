import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'
import {
  resolveAccountNumber,
  getNigerianBanks,
  isValidAccountNumber,
  isValidBankCode
} from '@/lib/services/paystack'

/**
 * POST /api/verify-bank
 * Verify Nigerian bank account using Paystack
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = createServerClient()

    // Check authentication
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const { account_number, bank_code } = await request.json()

    // Validate inputs
    if (!account_number || !bank_code) {
      return NextResponse.json(
        { error: 'Account number and bank code are required' },
        { status: 400 }
      )
    }

    // Validate account number format
    if (!isValidAccountNumber(account_number)) {
      return NextResponse.json(
        { error: 'Invalid account number. Must be 10 digits' },
        { status: 400 }
      )
    }

    // Validate bank code format
    if (!isValidBankCode(bank_code)) {
      return NextResponse.json(
        { error: 'Invalid bank code' },
        { status: 400 }
      )
    }

    console.log('[API] Verifying bank account:', { account_number, bank_code })

    // Call Paystack API to resolve account
    const result = await resolveAccountNumber(account_number, bank_code)

    if (!result.status) {
      return NextResponse.json(
        { error: result.message || 'Could not verify account' },
        { status: 400 }
      )
    }

    return NextResponse.json({
      success: true,
      account_name: result.data.account_name,
      account_number: result.data.account_number,
      bank_id: result.data.bank_id
    })
  } catch (error) {
    console.error('[API] Bank verification error:', error)

    const errorMessage = error instanceof Error
      ? error.message
      : 'Failed to verify bank account'

    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    )
  }
}

/**
 * GET /api/verify-bank
 * Get list of Nigerian banks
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

    console.log('[API] Fetching Nigerian banks list')

    const banks = await getNigerianBanks()

    // Sort banks alphabetically
    const sortedBanks = banks
      .filter(bank => bank.active && bank.type === 'nuban')
      .sort((a, b) => a.name.localeCompare(b.name))

    return NextResponse.json({
      success: true,
      banks: sortedBanks
    })
  } catch (error) {
    console.error('[API] Error fetching banks:', error)

    return NextResponse.json(
      { error: 'Failed to fetch banks list' },
      { status: 500 }
    )
  }
}
