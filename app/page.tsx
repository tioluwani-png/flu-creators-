'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { createBrowserClient } from '@/lib/supabase/client'

export default function HomePage() {
  const router = useRouter()
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    checkAuth()
  }, [])

  const checkAuth = async () => {
    const supabase = createBrowserClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (user) {
      router.push('/dashboard')
    } else {
      setChecking(false)
    }
  }

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-[#00FF88]"></div>
      </div>
    )
  }

  const livePayouts = [
    'Chidi just withdrew ₦15,000',
    'Amina hit Diamond Tier',
    'Opay Quest Pool at 80%',
    'Tunde earned ₦50K this month',
    'New Quest: ₦2M Pool Available',
    'MTN Campaign trending',
  ]

  return (
    <div className="min-h-screen overflow-x-hidden">
      {/* Hero Section - Split Screen */}
      <div className="relative min-h-screen flex items-center">
        {/* Animated Background */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#8B5CF6]/20 rounded-full blur-3xl animate-float"></div>
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-[#00FF88]/10 rounded-full blur-3xl animate-float" style={{ animationDelay: '1s' }}></div>
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Left: Kinetic Typography */}
            <div>
              <h1 className="text-6xl md:text-8xl font-extrabold mb-6 kinetic-text">
                Turn Your
                <br />
                <span className="gradient-naira">Views</span>
                <br />
                into
                <br />
                <span className="neon-purple">Value</span>
              </h1>

              <p className="text-xl text-white/80 mb-8 max-w-lg">
                Join Nigeria's premier creator marketplace. Get paid instantly for authentic engagement.
              </p>

              <div className="flex flex-col sm:flex-row gap-4">
                <Link href="/auth/login" className="btn-primary text-lg px-8 py-4 text-center">
                  🎬 Start Creating
                </Link>
                <Link href="/brands/create-campaign" className="btn-secondary text-lg px-8 py-4 text-center">
                  🚀 Launch Campaign
                </Link>
              </div>

              {/* Stats */}
              <div className="mt-12 grid grid-cols-3 gap-6">
                <div>
                  <div className="text-3xl font-bold gradient-naira">₦15-25</div>
                  <div className="text-sm text-white/60">CPM Rate</div>
                </div>
                <div>
                  <div className="text-3xl font-bold neon-purple">100%</div>
                  <div className="text-sm text-white/60">Verified</div>
                </div>
                <div>
                  <div className="text-3xl font-bold neon-green">Instant</div>
                  <div className="text-sm text-white/60">Payouts</div>
                </div>
              </div>
            </div>

            {/* Right: 3D iPhone Mockup */}
            <div className="relative">
              <div className="glass p-8 rounded-3xl">
                {/* Wallet Card Preview */}
                <div className="relative p-8 rounded-2xl bg-gradient-to-r from-[#6B21A8] to-[#6366F1] overflow-hidden wallet-pulse">
                  <div className="absolute top-0 right-0 w-48 h-48 bg-[#00FF88]/10 rounded-full blur-3xl"></div>
                  <div className="relative z-10">
                    <p className="text-white/80 text-sm mb-2">Wallet Balance</p>
                    <p className="text-5xl font-bold naira-pulse mb-6">
                      ₦47,250
                    </p>
                    <div className="btn-primary inline-block">
                      Withdraw Now →
                    </div>
                  </div>
                </div>

                {/* Live Activity */}
                <div className="mt-6 space-y-3">
                  {[
                    { text: '+12,450 views', color: 'neon-purple' },
                    { text: '+₦5,680 earned', color: 'neon-green' },
                    { text: 'Quest completed', color: 'text-yellow-400' },
                  ].map((item, i) => (
                    <div key={i} className="glass-hover p-4 flex items-center gap-3 animate-float" style={{ animationDelay: `${i * 0.3}s` }}>
                      <div className="w-2 h-2 rounded-full bg-[#00FF88] animate-pulse"></div>
                      <span className={`text-sm font-semibold ${item.color}`}>{item.text}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Live Payouts Ticker */}
      <div className="relative overflow-hidden bg-[#00FF88]/10 border-y border-[#00FF88]/30 py-4">
        <div className="flex gap-12 marquee whitespace-nowrap">
          {[...livePayouts, ...livePayouts].map((payout, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-[#00FF88]"></div>
              <span className="text-white font-semibold">{payout}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Features Section */}
      <div className="py-24 px-4">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-5xl font-bold text-center mb-16 gradient-text">
            The Power Platform
          </h2>

          <div className="grid md:grid-cols-3 gap-8">
            {/* For Creators */}
            <div className="glass-hover p-8">
              <div className="text-5xl mb-6">💰</div>
              <h3 className="text-2xl font-bold mb-4">Earn Money</h3>
              <p className="text-white/70 mb-6">
                Get paid based on verified views. Withdraw instantly to your Nigerian bank account via Paystack.
              </p>
              <Link href="/auth/login" className="neon-green hover:text-[#00D4AA] font-semibold">
                Start Earning →
              </Link>
            </div>

            {/* For Brands */}
            <div className="glass-hover p-8">
              <div className="text-5xl mb-6">🎯</div>
              <h3 className="text-2xl font-bold mb-4">Reach Millions</h3>
              <p className="text-white/70 mb-6">
                Launch campaigns with CPM-based pricing. Only pay for real, verified views from authentic creators.
              </p>
              <Link href="/brands/create-campaign" className="neon-purple hover:text-purple-400 font-semibold">
                Launch Campaign →
              </Link>
            </div>

            {/* Security */}
            <div className="glass-hover p-8">
              <div className="text-5xl mb-6">🔒</div>
              <h3 className="text-2xl font-bold mb-4">Fraud Detection</h3>
              <p className="text-white/70 mb-6">
                Advanced AI-powered fraud detection ensures all engagement is authentic and valuable.
              </p>
              <Link href="/admin/fraud-detection" className="text-red-400 hover:text-red-300 font-semibold">
                View Security →
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* How It Works */}
      <div className="py-24 px-4 bg-white/5">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-5xl font-bold text-center mb-16">
            How It <span className="gradient-naira">Works</span>
          </h2>

          <div className="grid lg:grid-cols-2 gap-16">
            {/* For Creators */}
            <div>
              <h3 className="text-3xl font-bold mb-8 flex items-center gap-3">
                <span>🎬</span>
                <span className="neon-green">For Creators</span>
              </h3>

              <div className="space-y-6">
                {[
                  {
                    num: '1',
                    title: 'Sign Up',
                    desc: 'Quick phone authentication. No email needed.',
                  },
                  {
                    num: '2',
                    title: 'Browse Quests',
                    desc: 'Find campaigns matching your style.',
                  },
                  {
                    num: '3',
                    title: 'Create & Submit',
                    desc: 'Make your video and submit the link.',
                  },
                  {
                    num: '4',
                    title: 'Get Paid',
                    desc: 'Earn as views get verified. Withdraw anytime.',
                  },
                ].map((step) => (
                  <div key={step.num} className="flex gap-4 glass-hover p-4 rounded-xl">
                    <div className="flex-shrink-0 w-12 h-12 rounded-full bg-gradient-to-r from-[#00FF88] to-[#00D4AA] flex items-center justify-center text-[#0A0A0A] font-bold text-lg">
                      {step.num}
                    </div>
                    <div>
                      <h4 className="font-bold mb-1">{step.title}</h4>
                      <p className="text-sm text-white/60">{step.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* For Brands */}
            <div>
              <h3 className="text-3xl font-bold mb-8 flex items-center gap-3">
                <span>🚀</span>
                <span className="neon-purple">For Brands</span>
              </h3>

              <div className="space-y-6">
                {[
                  {
                    num: '1',
                    title: 'Choose Campaign Type',
                    desc: 'Viral Spark, Product Review, or Sales Driver.',
                  },
                  {
                    num: '2',
                    title: 'Set Your Budget',
                    desc: 'Automatic 15% platform fee calculation.',
                  },
                  {
                    num: '3',
                    title: 'Upload Assets',
                    desc: 'Add logos, hooks, and requirements.',
                  },
                  {
                    num: '4',
                    title: 'Track Results',
                    desc: 'Monitor submissions and engagement in real-time.',
                  },
                ].map((step) => (
                  <div key={step.num} className="flex gap-4 glass-hover p-4 rounded-xl">
                    <div className="flex-shrink-0 w-12 h-12 rounded-full bg-gradient-to-r from-purple-600 to-blue-600 flex items-center justify-center text-white font-bold text-lg">
                      {step.num}
                    </div>
                    <div>
                      <h4 className="font-bold mb-1">{step.title}</h4>
                      <p className="text-sm text-white/60">{step.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* CTA */}
          <div className="text-center mt-16">
            <Link href="/auth/login" className="btn-primary text-lg px-12 py-5 inline-block">
              Get Started Now →
            </Link>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="glass border-t border-white/10 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-3 gap-8 mb-8">
            <div>
              <h3 className="text-xl font-bold gradient-text mb-4">Flu Creators</h3>
              <p className="text-white/60">
                Connecting Nigerian creators with brands through authentic engagement.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Quick Links</h4>
              <ul className="space-y-2 text-white/60">
                <li><Link href="/auth/login" className="hover:text-[#00FF88] transition">Creator Login</Link></li>
                <li><Link href="/brands/create-campaign" className="hover:text-[#00FF88] transition">Create Campaign</Link></li>
                <li><Link href="/campaigns" className="hover:text-[#00FF88] transition">Browse Campaigns</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Platform</h4>
              <ul className="space-y-2 text-white/60">
                <li><Link href="/dashboard" className="hover:text-[#00FF88] transition">Dashboard</Link></li>
                <li><Link href="/wallet/withdraw" className="hover:text-[#00FF88] transition">Withdraw</Link></li>
                <li><Link href="/admin/fraud-detection" className="hover:text-[#00FF88] transition">Admin</Link></li>
              </ul>
            </div>
          </div>
          <div className="pt-8 border-t border-white/10 text-center text-white/40 text-sm">
            <p>&copy; 2024 Flu Creators. Powered by Cyber-Luxe Design System.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
