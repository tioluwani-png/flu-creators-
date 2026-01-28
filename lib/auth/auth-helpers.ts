import { createBrowserClient } from '@/lib/supabase/client'

export interface PhoneAuthResult {
  success: boolean
  error?: string
}

export async function signInWithPhone(phoneNumber: string, channel: 'sms' | 'whatsapp' = 'sms'): Promise<PhoneAuthResult> {
  const supabase = createBrowserClient()

  try {
    console.log('[Auth Helper] Attempting to send OTP:', {
      phone: phoneNumber,
      channel,
      supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL
    })

    const { data, error } = await supabase.auth.signInWithOtp({
      phone: phoneNumber,
      options: {
        channel, // Use SMS by default, WhatsApp when configured
      }
    })

    if (error) {
      console.error('[Auth Helper] Supabase error:', {
        message: error.message,
        status: error.status,
        name: error.name
      })
      return { success: false, error: error.message }
    }

    console.log('[Auth Helper] OTP sent successfully:', data)
    return { success: true }
  } catch (err) {
    console.error('[Auth Helper] Unexpected error:', err)
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Failed to send verification code'
    }
  }
}

export async function verifyOTP(phoneNumber: string, token: string): Promise<PhoneAuthResult> {
  const supabase = createBrowserClient()

  try {
    const { data, error } = await supabase.auth.verifyOtp({
      phone: phoneNumber,
      token,
      type: 'sms'
    })

    console.log('verifyOtp session:', data?.session)
    console.log('[Auth Helper] Verify OTP Response:', {
      hasSession: !!data?.session,
      hasUser: !!data?.user,
      error
    })

    if (error) {
      return { success: false, error: error.message }
    }

    // Double check session is set
    const { data: sessionData } = await supabase.auth.getSession()
    console.log('[Auth Helper] Immediate Session Check:', !!sessionData.session)

    return { success: true }
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Failed to verify code'
    }
  }
}

export async function signOut(): Promise<PhoneAuthResult> {
  const supabase = createBrowserClient()

  try {
    const { error } = await supabase.auth.signOut()

    if (error) {
      return { success: false, error: error.message }
    }

    return { success: true }
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Failed to sign out'
    }
  }
}

export async function getCurrentUser() {
  const supabase = createBrowserClient()

  const { data: { user }, error } = await supabase.auth.getUser()

  if (error || !user) {
    return null
  }

  return user
}

export async function getUserProfile() {
  const supabase = createBrowserClient()

  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return null

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  if (error || !profile) {
    return null
  }

  return profile
}
