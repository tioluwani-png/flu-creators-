'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { formatViewCount, formatEarnings } from '@/lib/services/view-tracker'

interface LiveViewsCounterProps {
  initialViews: number
  initialEarnings: number
  isLive?: boolean
}

export default function LiveViewsCounter({
  initialViews,
  initialEarnings,
  isLive = true
}: LiveViewsCounterProps) {
  const [views, setViews] = useState(initialViews)
  const [earnings, setEarnings] = useState(initialEarnings)
  const [viewsIncrement, setViewsIncrement] = useState(0)
  const [earningsIncrement, setEarningsIncrement] = useState(0)

  // Simulate live view ticking
  useEffect(() => {
    if (!isLive) return

    const interval = setInterval(() => {
      // Random increment between 1 and 5 views per tick
      const newViews = Math.floor(Math.random() * 5) + 1
      const newEarnings = (newViews * 0.02) // Assuming avg ₦20 CPM

      setViews(prev => prev + newViews)
      setEarnings(prev => prev + newEarnings)
      setViewsIncrement(newViews)
      setEarningsIncrement(newEarnings)

      // Clear increment after animation
      setTimeout(() => {
        setViewsIncrement(0)
        setEarningsIncrement(0)
      }, 1000)
    }, 3000) // Update every 3 seconds

    return () => clearInterval(interval)
  }, [isLive])

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {/* Live Views Counter */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="glass p-6 relative overflow-hidden"
      >
        {/* Green glow background */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-[#00FF88]/20 rounded-full blur-3xl animate-pulse"></div>

        <div className="relative z-10">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-white/60">Live Views</p>
            {isLive && (
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-[#00FF88] rounded-full animate-pulse"></div>
                <span className="text-xs neon-green font-semibold">LIVE</span>
              </div>
            )}
          </div>

          {/* Views Counter */}
          <div className="relative">
            <motion.p
              key={views}
              initial={{ scale: 1.1, color: '#00FF88' }}
              animate={{ scale: 1, color: '#FFFFFF' }}
              transition={{ duration: 0.3 }}
              className="text-5xl font-bold mb-1"
            >
              {formatViewCount(views)}
            </motion.p>

            {/* Increment indicator */}
            <AnimatePresence>
              {viewsIncrement > 0 && (
                <motion.span
                  initial={{ opacity: 1, y: 0 }}
                  animate={{ opacity: 0, y: -20 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 1 }}
                  className="absolute top-0 right-0 text-sm font-bold neon-green"
                >
                  +{viewsIncrement}
                </motion.span>
              )}
            </AnimatePresence>
          </div>

          <p className="text-xs text-white/40">Total views across all campaigns</p>

          {/* Pulse effect */}
          <motion.div
            animate={{
              boxShadow: [
                '0 0 20px rgba(0, 255, 136, 0)',
                '0 0 30px rgba(0, 255, 136, 0.3)',
                '0 0 20px rgba(0, 255, 136, 0)'
              ]
            }}
            transition={{ duration: 2, repeat: Infinity }}
            className="absolute inset-0 rounded-xl pointer-events-none"
          />
        </div>
      </motion.div>

      {/* Real-time Earnings Counter */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.1 }}
        className="glass p-6 relative overflow-hidden"
      >
        {/* Green glow background */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-[#00FF88]/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: '0.5s' }}></div>

        <div className="relative z-10">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm text-white/60">Real-time Earnings</p>
            {isLive && (
              <div className="flex items-center gap-1">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                  className="text-[#00FF88] text-sm"
                >
                  ⟳
                </motion.div>
                <span className="text-xs neon-green font-semibold">COUNTING</span>
              </div>
            )}
          </div>

          {/* Earnings Counter */}
          <div className="relative">
            <motion.p
              key={earnings.toFixed(2)}
              initial={{ scale: 1.1, color: '#00FF88' }}
              animate={{ scale: 1, color: '#00FF88' }}
              transition={{ duration: 0.3 }}
              className="text-5xl font-bold mb-1 naira-pulse"
            >
              {formatEarnings(earnings)}
            </motion.p>

            {/* Increment indicator */}
            <AnimatePresence>
              {earningsIncrement > 0 && (
                <motion.span
                  initial={{ opacity: 1, y: 0 }}
                  animate={{ opacity: 0, y: -20 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 1 }}
                  className="absolute top-0 right-0 text-sm font-bold neon-green"
                >
                  +₦{earningsIncrement.toFixed(2)}
                </motion.span>
              )}
            </AnimatePresence>
          </div>

          <p className="text-xs text-white/40">Automatically credited to your wallet</p>

          {/* Pulse effect with different color */}
          <motion.div
            animate={{
              boxShadow: [
                '0 0 20px rgba(0, 255, 136, 0)',
                '0 0 30px rgba(0, 255, 136, 0.4)',
                '0 0 20px rgba(0, 255, 136, 0)'
              ]
            }}
            transition={{ duration: 2, repeat: Infinity, delay: 0.5 }}
            className="absolute inset-0 rounded-xl pointer-events-none"
          />
        </div>
      </motion.div>
    </div>
  )
}
