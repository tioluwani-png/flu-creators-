import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/client'
import {
  createTransferRecipient,
  initiateTransfer,
  calculateWithdrawalFee,
  formatNaira
} from '@/lib/services/paystack'

/**
 * POST /api/withdraw
 * Process withdrawal request with Paystack integration
 */
export async function POST(request: NextRequest) {
  const adminClient = createAdminClient()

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

    const {
      amount,
      bank_name,
      account_number,
      account_name,
      bank_code
    } = await request.json()

    // Validate inputs
    if (!amount || !bank_name || !account_number || !account_name || !bank_code) {
      return NextResponse.json(
        { error: 'All fields are required' },
        { status: 400 }
      )
    }

    if (amount <= 0) {
      return NextResponse.json(
        { error: 'Amount must be greater than zero' },
        { status: 400 }
      )
    }

    console.log('[API] Processing withdrawal request:', {
      userId: user.id,
      amount,
      bank_name
    })

    // Step 1: Check fraud status
    const { data: flaggedSubmissions } = await adminClient
      .from('submissions')
      .select('id')
      .eq('creator_id', user.id)
      .eq('is_flagged', true)
      .limit(1)

    if (flaggedSubmissions && flaggedSubmissions.length > 0) {
      return NextResponse.json(
        {
          error: 'Withdrawal blocked',
          message: 'Your account has been flagged for review. Please contact support.'
        },
        { status: 403 }
      )
    }

    // Step 2: Process withdrawal in database (creates transaction, checks balance, deducts amount)
    const { data: transactionId, error: withdrawalError } = await adminClient.rpc(
      'process_withdrawal',
      {
        p_user_id: user.id,
        p_amount: amount,
        p_bank_name: bank_name,
        p_account_number: account_number,
        p_account_name: account_name,
        p_bank_code: bank_code
      }
    )

    if (withdrawalError) {
      console.error('[API] Withdrawal processing error:', withdrawalError)
      return NextResponse.json(
        { error: withdrawalError.message || 'Withdrawal validation failed' },
        { status: 400 }
      )
    }

    console.log('[API] Transaction created:', transactionId)

    // Step 3: Update transaction status to processing
    await adminClient.rpc('update_transaction_status', {
      p_transaction_id: transactionId,
      p_status: 'processing'
    })

    // Step 4: Create Paystack transfer recipient
    let recipientCode: string

    try {
      const recipientResponse = await createTransferRecipient(
        account_name,
        account_number,
        bank_code
      )

      recipientCode = recipientResponse.data.recipient_code

      console.log('[API] Paystack recipient created:', recipientCode)
    } catch (error) {
      console.error('[API] Failed to create recipient:', error)

      // Mark transaction as failed
      await adminClient.rpc('update_transaction_status', {
        p_transaction_id: transactionId,
        p_status: 'failed',
        p_failure_reason: 'Failed to create transfer recipient'
      })

      return NextResponse.json(
        {
          error: 'Failed to process withdrawal',
          message: 'Could not create transfer recipient. Your funds have been refunded.'
        },
        { status: 500 }
      )
    }

    // Step 5: Calculate net amount (after fee)
    const fee = calculateWithdrawalFee(amount)
    const netAmount = amount - fee

    // Step 6: Initiate Paystack transfer
    let transferResponse

    try {
      transferResponse = await initiateTransfer(
        recipientCode,
        netAmount,
        `Withdrawal from Flu Creators`
      )

      console.log('[API] Transfer initiated:', transferResponse.data.transfer_code)

      // Update transaction with Paystack details
      await adminClient.rpc('update_transaction_status', {
        p_transaction_id: transactionId,
        p_status: 'success',
        p_paystack_transfer_code: transferResponse.data.transfer_code,
        p_paystack_reference: transferResponse.data.reference,
        p_paystack_response: transferResponse.data
      })

      // Update transaction with recipient code
      await adminClient
        .from('transactions')
        .update({ paystack_recipient_code: recipientCode })
        .eq('id', transactionId)

      return NextResponse.json({
        success: true,
        message: 'Withdrawal processed successfully',
        transaction: {
          id: transactionId,
          amount,
          fee,
          net_amount: netAmount,
          reference: transferResponse.data.reference,
          status: 'success'
        }
      })
    } catch (error) {
      console.error('[API] Transfer initiation failed:', error)

      // Mark transaction as failed
      const failureReason = error instanceof Error
        ? error.message
        : 'Transfer initiation failed'

      await adminClient.rpc('update_transaction_status', {
        p_transaction_id: transactionId,
        p_status: 'failed',
        p_failure_reason: failureReason
      })

      return NextResponse.json(
        {
          error: 'Transfer failed',
          message: 'Could not complete the transfer. Your funds have been refunded.',
          details: failureReason
        },
        { status: 500 }
      )
    }
  } catch (error) {
    console.error('[API] Withdrawal error:', error)

    const errorMessage = error instanceof Error
      ? error.message
      : 'Withdrawal processing failed'

    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    )
  }
}

/**
 * GET /api/withdraw/fee
 * Calculate withdrawal fee for an amount
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const amount = parseFloat(searchParams.get('amount') || '0')

    if (amount <= 0) {
      return NextResponse.json(
        { error: 'Invalid amount' },
        { status: 400 }
      )
    }

    const fee = calculateWithdrawalFee(amount)
    const netAmount = amount - fee

    return NextResponse.json({
      amount,
      fee,
      net_amount: netAmount,
      formatted: {
        amount: formatNaira(amount),
        fee: formatNaira(fee),
        net_amount: formatNaira(netAmount)
      }
    })
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to calculate fee' },
      { status: 500 }
    )
  }
}
