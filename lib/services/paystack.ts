/**
 * Paystack API Integration for Flu Creators
 * Handles bank verification and transfers
 */

const PAYSTACK_SECRET_KEY = process.env.PAYSTACK_SECRET_KEY || ''
const PAYSTACK_BASE_URL = 'https://api.paystack.co'

export interface PaystackBank {
  id: number
  name: string
  slug: string
  code: string
  active: boolean
  country: string
  currency: string
  type: string
}

export interface ResolveAccountResponse {
  status: boolean
  message: string
  data: {
    account_number: string
    account_name: string
    bank_id: number
  }
}

export interface CreateRecipientResponse {
  status: boolean
  message: string
  data: {
    recipient_code: string
    type: string
    name: string
    details: {
      account_number: string
      account_name: string
      bank_code: string
      bank_name: string
    }
  }
}

export interface InitiateTransferResponse {
  status: boolean
  message: string
  data: {
    transfer_code: string
    reference: string
    amount: number
    currency: string
    recipient: string
    status: string
    reason: string
  }
}

/**
 * Get list of Nigerian banks from Paystack
 */
export async function getNigerianBanks(): Promise<PaystackBank[]> {
  try {
    const response = await fetch(
      `${PAYSTACK_BASE_URL}/bank?country=nigeria&currency=NGN`,
      {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${PAYSTACK_SECRET_KEY}`,
          'Content-Type': 'application/json'
        }
      }
    )

    const result = await response.json()

    if (!result.status) {
      throw new Error(result.message || 'Failed to fetch banks')
    }

    return result.data
  } catch (error) {
    console.error('[Paystack] Error fetching banks:', error)
    throw new Error('Failed to fetch banks from Paystack')
  }
}

/**
 * Resolve bank account details (Verify Account)
 */
export async function resolveAccountNumber(
  accountNumber: string,
  bankCode: string
): Promise<ResolveAccountResponse> {
  try {
    // Remove any spaces or special characters
    const cleanAccountNumber = accountNumber.replace(/[^0-9]/g, '')

    if (cleanAccountNumber.length !== 10) {
      throw new Error('Account number must be 10 digits')
    }

    const response = await fetch(
      `${PAYSTACK_BASE_URL}/bank/resolve?account_number=${cleanAccountNumber}&bank_code=${bankCode}`,
      {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${PAYSTACK_SECRET_KEY}`,
          'Content-Type': 'application/json'
        }
      }
    )

    const result = await response.json()

    if (!result.status) {
      throw new Error(result.message || 'Could not verify account details')
    }

    return result
  } catch (error) {
    console.error('[Paystack] Error resolving account:', error)

    if (error instanceof Error) {
      throw error
    }

    throw new Error('Failed to verify account details')
  }
}

/**
 * Create a transfer recipient
 */
export async function createTransferRecipient(
  accountName: string,
  accountNumber: string,
  bankCode: string
): Promise<CreateRecipientResponse> {
  try {
    const response = await fetch(
      `${PAYSTACK_BASE_URL}/transferrecipient`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${PAYSTACK_SECRET_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          type: 'nuban',
          name: accountName,
          account_number: accountNumber,
          bank_code: bankCode,
          currency: 'NGN'
        })
      }
    )

    const result = await response.json()

    if (!result.status) {
      throw new Error(result.message || 'Failed to create transfer recipient')
    }

    return result
  } catch (error) {
    console.error('[Paystack] Error creating recipient:', error)

    if (error instanceof Error) {
      throw error
    }

    throw new Error('Failed to create transfer recipient')
  }
}

/**
 * Initiate a transfer to a recipient
 */
export async function initiateTransfer(
  recipientCode: string,
  amount: number,
  reason: string = 'Withdrawal from Flu Creators'
): Promise<InitiateTransferResponse> {
  try {
    // Paystack expects amount in kobo (multiply by 100)
    const amountInKobo = Math.round(amount * 100)

    const response = await fetch(
      `${PAYSTACK_BASE_URL}/transfer`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${PAYSTACK_SECRET_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          source: 'balance',
          amount: amountInKobo,
          recipient: recipientCode,
          reason: reason
        })
      }
    )

    const result = await response.json()

    if (!result.status) {
      throw new Error(result.message || 'Transfer initiation failed')
    }

    return result
  } catch (error) {
    console.error('[Paystack] Error initiating transfer:', error)

    if (error instanceof Error) {
      throw error
    }

    throw new Error('Failed to initiate transfer')
  }
}

/**
 * Verify a transfer status
 */
export async function verifyTransfer(transferCode: string): Promise<any> {
  try {
    const response = await fetch(
      `${PAYSTACK_BASE_URL}/transfer/${transferCode}`,
      {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${PAYSTACK_SECRET_KEY}`,
          'Content-Type': 'application/json'
        }
      }
    )

    const result = await response.json()

    if (!result.status) {
      throw new Error(result.message || 'Failed to verify transfer')
    }

    return result.data
  } catch (error) {
    console.error('[Paystack] Error verifying transfer:', error)

    if (error instanceof Error) {
      throw error
    }

    throw new Error('Failed to verify transfer status')
  }
}

/**
 * Get Paystack balance
 */
export async function getPaystackBalance(): Promise<number> {
  try {
    const response = await fetch(
      `${PAYSTACK_BASE_URL}/balance`,
      {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${PAYSTACK_SECRET_KEY}`,
          'Content-Type': 'application/json'
        }
      }
    )

    const result = await response.json()

    if (!result.status) {
      throw new Error('Failed to fetch balance')
    }

    // Convert from kobo to naira
    return result.data[0].balance / 100
  } catch (error) {
    console.error('[Paystack] Error fetching balance:', error)
    throw new Error('Failed to fetch Paystack balance')
  }
}

/**
 * Format amount for display (Naira)
 */
export function formatNaira(amount: number): string {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(amount)
}

/**
 * Calculate withdrawal fee
 */
export function calculateWithdrawalFee(amount: number): number {
  if (amount <= 5000) return 25
  if (amount <= 50000) return 50
  return 100
}

/**
 * Validate Nigerian account number
 */
export function isValidAccountNumber(accountNumber: string): boolean {
  const cleaned = accountNumber.replace(/[^0-9]/g, '')
  return cleaned.length === 10 && /^\d+$/.test(cleaned)
}

/**
 * Validate Nigerian bank code
 */
export function isValidBankCode(bankCode: string): boolean {
  return /^\d{3}$/.test(bankCode)
}
