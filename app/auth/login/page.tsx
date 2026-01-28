'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import PhoneInput from 'react-phone-number-input'
import 'react-phone-number-input/style.css'
import '../phone-input-styles.css'
import { signInWithPhone, verifyOTP } from '@/lib/auth/auth-helpers'
import { createBrowserClient } from '@/lib/supabase/client'

export default function LoginPage() {
  const router = useRouter()
  const [phoneNumber, setPhoneNumber] = useState('')
  const [otp, setOtp] = useState('')
  const [step, setStep] = useState<'phone' | 'otp'>('phone')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSendOTP = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    console.log('[Auth] Sending OTP to:', phoneNumber)
    console.log('[Auth] Phone format check:', {
      length: phoneNumber.length,
      startsWithPlus: phoneNumber.startsWith('+'),
      formatted: phoneNumber
    })

    // Use SMS by default. Change to 'whatsapp' after configuring Twilio WhatsApp
    const result = await signInWithPhone(phoneNumber, 'sms')

    console.log('[Auth] OTP send result:', result)

    if (result.success) {
      console.log('[Auth] ✓ OTP sent successfully')
      setStep('otp')
    } else {
      console.error('[Auth] ✗ OTP send failed:', result.error)
      setError(result.error || 'Failed to send verification code')
    }

    setLoading(false)
  }

  const handleVerifyOTP = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      console.log('[Auth] Verifying OTP...')
      const result = await verifyOTP(phoneNumber, otp)

      if (result.success) {
        console.log('[Auth] ✓ OTP verified successfully')

        // Debug: Check if we have a session
        const supabase = createBrowserClient()
        const { data: { session } } = await supabase.auth.getSession()
        console.log('[LoginPage] Post-verify session check:', session ? 'Active Session' : 'No Session')

        // Always redirect to role selection for new users
        // The role selection page will handle checking if user already has a role
        console.log('[Auth] Redirecting to role selection...')
        router.push('/onboarding/role-select')
      } else {
        console.error('[Auth] ✗ OTP verification failed:', result.error)
        setError(result.error || 'Failed to verify code')
      }
    } catch (err) {
      console.error('[Auth] ✗ Unexpected error during verification:', err)
      setError('An error occurred during verification')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen overflow-x-hidden">
      {/* Animated Background */}
      <div className="absolute inset-0">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#8B5CF6]/20 rounded-full blur-3xl animate-float"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-[#00FF88]/10 rounded-full blur-3xl animate-float" style={{ animationDelay: '1s' }}></div>
      </div>

      <div className="relative z-10 min-h-screen flex items-center justify-center p-4">
        <div className="max-w-md w-full glass p-8">
          {/* Logo / Header */}
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold gradient-text mb-2">
              Flu Creators
            </h1>
            <p className="text-white/60">
              {step === 'phone'
                ? 'Enter your phone number to get started'
                : 'Enter the verification code sent to your phone'}
            </p>
          </div>

          {error && (
            <div className="mb-4 p-4 glass border-2 border-red-500/30 bg-red-500/10">
              <p className="text-red-400 text-sm">{error}</p>
            </div>
          )}

          {step === 'phone' ? (
            <form onSubmit={handleSendOTP} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-white/80 mb-2">
                  Phone Number
                </label>
                <div className="relative">
                  <PhoneInput
                    international
                    defaultCountry="NG"
                    value={phoneNumber}
                    onChange={(value) => {
                      console.log('[Auth] Phone number changed:', value)
                      setPhoneNumber(value || '')
                    }}
                    className="phone-input-container"
                    placeholder="Enter phone number"
                    numberInputProps={{
                      className: 'w-full px-4 py-3 glass border border-white/20 rounded-xl focus:ring-2 focus:ring-[#00FF88] focus:border-[#00FF88] text-white text-base bg-white/5'
                    }}
                  />
                </div>
                <p className="mt-2 text-xs text-white/40">
                  We'll send a verification code via SMS
                </p>
                {phoneNumber && (
                  <p className="mt-1 text-xs neon-green">
                    ✓ Phone: {phoneNumber}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={!phoneNumber || phoneNumber.length < 10 || loading}
                className="w-full btn-primary py-4 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-[#0A0A0A]"></div>
                    Sending...
                  </span>
                ) : (
                  'Send Verification Code'
                )}
              </button>

              {phoneNumber && phoneNumber.length < 10 && (
                <p className="text-xs text-yellow-400 mt-2">
                  Please enter a complete phone number
                </p>
              )}
            </form>
          ) : (
            <form onSubmit={handleVerifyOTP} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-white/80 mb-2">
                  Verification Code
                </label>
                <input
                  type="text"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder="Enter 6-digit code"
                  maxLength={6}
                  className="w-full px-4 py-3 glass border border-white/20 rounded-xl focus:ring-2 focus:ring-[#00FF88] focus:border-[#00FF88] text-white text-center text-2xl tracking-widest bg-white/5"
                />
              </div>

              <button
                type="submit"
                disabled={otp.length !== 6 || loading}
                className="w-full btn-primary py-4 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-[#0A0A0A]"></div>
                    Verifying...
                  </span>
                ) : (
                  'Verify & Continue'
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setStep('phone')
                  setOtp('')
                  setError('')
                }}
                className="w-full btn-glass py-3"
              >
                Change Phone Number
              </button>
            </form>
          )}

          <div className="mt-8 pt-6 border-t border-white/10">
            <p className="text-xs text-white/40 text-center">
              By continuing, you agree to our Terms of Service and Privacy Policy
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
