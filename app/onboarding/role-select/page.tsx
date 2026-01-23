'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { createBrowserClient } from '@/lib/supabase/client'
import { checkUserRole, updateUserRole } from '@/lib/auth/role-checker'

type UserRole = 'creator' | 'brand'

export default function RoleSelectPage() {
  const router = useRouter()
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [checkingExistingRole, setCheckingExistingRole] = useState(true)

  // Check if user already has a role on mount
  useEffect(() => {
    const checkExistingRole = async () => {
      try {
        const result = await checkUserRole()

        if (result.hasRole && result.redirectPath) {
          // User already has a role, redirect to their dashboard
          console.log('[Role Select] User has role, redirecting to:', result.redirectPath)
          router.push(result.redirectPath)
        } else if (!result.hasRole && result.redirectPath === '/auth/login') {
          // Not authenticated, redirect to login
          //console.log('[Role Select] Not authenticated, redirecting to login')
          //router.push('/auth/login')
          console.log('[Role Select] User has role, redirecting to:', result.redirectPath)
          router.push(result.redirectPath)
        } else {
          // No role, show role selection
          console.log('[Role Select] No role found, showing role selection')
          setCheckingExistingRole(false)
        }
      } catch (err) {
        console.error('[Role Select] Error checking role:', err)
        setCheckingExistingRole(false)
      }
    }

    checkExistingRole()
  }, [router])

  const handleContinue = async () => {
    if (!selectedRole) return

    setLoading(true)
    setError('')

    try {
      console.log('[Role Select] Setting role to:', selectedRole)

      // Update user role using helper
      const result = await updateUserRole(selectedRole)

      if (!result.success) {
        throw new Error(result.error || 'Failed to update role')
      }

      console.log('[Role Select] ✓ Role updated successfully')

      // Redirect based on role
      if (selectedRole === 'brand') {
        console.log('[Role Select] Redirecting to brand dashboard')
        router.push('/brands/dashboard')
      } else {
        console.log('[Role Select] Redirecting to creator dashboard')
        router.push('/dashboard')
      }
    } catch (err) {
      console.error('[Role Select] ✗ Error setting role:', err)
      setError(err instanceof Error ? err.message : 'Failed to set role')
      setLoading(false)
    }
  }

  const roles = [
    {
      id: 'creator' as UserRole,
      title: 'Creator',
      subtitle: 'The Hustler',
      icon: '🎬',
      description: 'Turn your social media views into instant Naira',
      features: [
        'Earn ₦15-25 per 1000 views',
        'Instant wallet credits',
        'Unlock higher CPMs with tiers',
        'Zero upfront costs'
      ],
      color: 'from-purple-600 to-pink-600'
    },
    {
      id: 'brand' as UserRole,
      title: 'Brand',
      subtitle: 'The Strategist',
      icon: '🚀',
      description: 'Launch viral campaigns with surgical precision',
      features: [
        'Real-time analytics dashboard',
        'AI fraud protection',
        'Pay only for verified views',
        'Scale from ₦50k to ₦5M'
      ],
      color: 'from-blue-600 to-cyan-600'
    }
  ]

  // Show loading state while checking for existing role
  if (checkingExistingRole) {
    return (
      <div className="min-h-screen overflow-x-hidden">
        {/* Animated Background */}
        <div className="absolute inset-0">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#8B5CF6]/20 rounded-full blur-3xl animate-float"></div>
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-[#00FF88]/10 rounded-full blur-3xl animate-float" style={{ animationDelay: '1s' }}></div>
        </div>

        <div className="relative z-10 min-h-screen flex items-center justify-center p-4">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#00FF88] mx-auto mb-4"></div>
            <p className="text-white/60">Setting up your account...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen overflow-x-hidden">
      {/* Animated Background */}
      <div className="absolute inset-0">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#8B5CF6]/20 rounded-full blur-3xl animate-float"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-[#00FF88]/10 rounded-full blur-3xl animate-float" style={{ animationDelay: '1s' }}></div>
      </div>

      <div className="relative z-10 min-h-screen flex items-center justify-center p-4">
        <div className="max-w-5xl w-full">
          {/* Header */}
          <div className="text-center mb-12">
            <motion.h1
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-5xl font-bold gradient-text mb-4"
            >
              Choose Your Path
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-white/60 text-lg"
            >
              Select how you want to use Flu Creators
            </motion.p>
          </div>

          {/* Role Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
            {roles.map((role, index) => (
              <motion.button
                key={role.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                onClick={() => setSelectedRole(role.id)}
                className={`relative p-8 rounded-2xl border-2 transition-all text-left ${
                  selectedRole === role.id
                    ? 'border-[#00FF88] bg-[#00FF88]/10 shadow-lg ring-4 ring-[#00FF88]/30 scale-105'
                    : 'border-white/20 hover:border-white/40 hover:bg-white/5'
                }`}
              >
                {/* Selected Indicator */}
                {selectedRole === role.id && (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="absolute top-6 right-6 w-10 h-10 bg-[#00FF88] rounded-full flex items-center justify-center text-[#0A0A0A] font-bold text-xl"
                  >
                    ✓
                  </motion.div>
                )}

                {/* Gradient Background */}
                <div className={`absolute inset-0 bg-gradient-to-br ${role.color} opacity-10 rounded-2xl`} />

                {/* Content */}
                <div className="relative">
                  {/* Icon */}
                  <div className="text-6xl mb-4">{role.icon}</div>

                  {/* Title */}
                  <h3 className="text-3xl font-bold mb-1">{role.title}</h3>
                  <p className="text-sm neon-purple mb-4">{role.subtitle}</p>

                  {/* Description */}
                  <p className="text-white/60 mb-6">{role.description}</p>

                  {/* Features */}
                  <ul className="space-y-2">
                    {role.features.map((feature, i) => (
                      <li key={i} className="flex items-center gap-2 text-sm text-white/70">
                        <span className="neon-green">✓</span>
                        {feature}
                      </li>
                    ))}
                  </ul>
                </div>
              </motion.button>
            ))}
          </div>

          {/* Error Message */}
          {error && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="mb-6 p-4 glass border-2 border-red-500/30 bg-red-500/10 text-center"
            >
              <p className="text-red-400 text-sm">{error}</p>
            </motion.div>
          )}

          {/* Continue Button */}
          <motion.button
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            onClick={handleContinue}
            disabled={!selectedRole || loading}
            className="w-full btn-primary py-4 text-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-[#0A0A0A]"></div>
                Setting up your account...
              </span>
            ) : (
              `Continue as ${selectedRole ? roles.find(r => r.id === selectedRole)?.title : '...'}`
            )}
          </motion.button>
        </div>
      </div>
    </div>
  )
}
