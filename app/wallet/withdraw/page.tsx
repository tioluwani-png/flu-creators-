'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import Link from 'next/link'
import { createBrowserClient } from '@/lib/supabase/client'

interface Bank {
  id: number
  name: string
  code: string
}

interface WithdrawalStep {
  step: 1 | 2 | 3 | 4
  title: string
}

const STEPS: WithdrawalStep[] = [
  { step: 1, title: 'Amount' },
  { step: 2, title: 'Bank Details' },
  { step: 3, title: 'Confirm' },
  { step: 4, title: 'Success' }
]

export default function WithdrawPage() {
  const router = useRouter()
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3 | 4>(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // User data
  const [walletBalance, setWalletBalance] = useState(0)

  // Form data
  const [amount, setAmount] = useState('')
  const [selectedBank, setSelectedBank] = useState<Bank | null>(null)
  const [accountNumber, setAccountNumber] = useState('')
  const [accountName, setAccountName] = useState('')
  const [verifying, setVerifying] = useState(false)

  // Banks list
  const [banks, setBanks] = useState<Bank[]>([])
  const [bankSearch, setBankSearch] = useState('')

  // Fee calculation
  const [fee, setFee] = useState(0)
  const [netAmount, setNetAmount] = useState(0)

  // Success data
  const [transactionReference, setTransactionReference] = useState('')

  useEffect(() => {
    loadUserData()
    loadBanks()
  }, [])

  useEffect(() => {
    if (amount) {
      calculateFee()
    }
  }, [amount])

  const loadUserData = async () => {
    const supabase = createBrowserClient()

    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      router.push('/auth/login')
      return
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('wallet_balance')
      .eq('id', user.id)
      .single()

    if (profile) {
      setWalletBalance(profile.wallet_balance)
    }
  }

  const loadBanks = async () => {
    try {
      const response = await fetch('/api/verify-bank')
      const data = await response.json()

      if (data.success) {
        setBanks(data.banks)
      }
    } catch (error) {
      console.error('Error loading banks:', error)
    }
  }

  const calculateFee = async () => {
    try {
      const response = await fetch(`/api/withdraw/fee?amount=${amount}`)
      const data = await response.json()

      setFee(data.fee)
      setNetAmount(data.net_amount)
    } catch (error) {
      console.error('Error calculating fee:', error)
    }
  }

  const verifyAccount = async () => {
    if (!selectedBank || !accountNumber) {
      setError('Please select a bank and enter account number')
      return
    }

    setVerifying(true)
    setError('')

    try {
      const response = await fetch('/api/verify-bank', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          account_number: accountNumber,
          bank_code: selectedBank.code
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Verification failed')
      }

      setAccountName(data.account_name)
      setCurrentStep(3)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to verify account')
    } finally {
      setVerifying(false)
    }
  }

  const processWithdrawal = async () => {
    setLoading(true)
    setError('')

    try {
      const response = await fetch('/api/withdraw', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: parseFloat(amount),
          bank_name: selectedBank?.name,
          account_number: accountNumber,
          account_name: accountName,
          bank_code: selectedBank?.code
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || data.message || 'Withdrawal failed')
      }

      setTransactionReference(data.transaction.reference)
      setCurrentStep(4)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Withdrawal failed')
    } finally {
      setLoading(false)
    }
  }

  const filteredBanks = banks.filter(bank =>
    bank.name.toLowerCase().includes(bankSearch.toLowerCase())
  )

  const canProceedStep1 = () => {
    const amountNum = parseFloat(amount)
    return amountNum > 0 && amountNum <= walletBalance && netAmount >= 100
  }

  const canProceedStep2 = () => {
    return selectedBank && accountNumber.length === 10
  }

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 0
    }).format(value)
  }

  return (
    <div className="min-h-screen">
      {/* Animated Background */}
      <div className="absolute inset-0">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#8B5CF6]/20 rounded-full blur-3xl animate-float"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-[#00FF88]/10 rounded-full blur-3xl animate-float" style={{ animationDelay: '1s' }}></div>
      </div>

      {/* Header */}
      <nav className="relative z-10 glass border-b border-white/10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold gradient-text">Withdraw Funds</h1>
              <p className="text-sm text-white/60 mt-1">
                Step {currentStep} of 4: {STEPS[currentStep - 1].title}
              </p>
            </div>
            <Link
              href="/dashboard"
              className="btn-glass text-sm"
            >
              Cancel
            </Link>
          </div>
        </div>
      </nav>

      {/* Progress Bar */}
      <div className="relative z-10 glass border-b border-white/10">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            {STEPS.map((step, index) => (
              <div key={step.step} className="flex items-center flex-1">
                <div className="flex items-center relative">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold transition-all ${
                      currentStep > step.step
                        ? 'bg-[#00FF88] text-[#0A0A0A]'
                        : currentStep === step.step
                        ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white ring-4 ring-purple-600/30'
                        : 'bg-white/10 text-white/40'
                    }`}
                  >
                    {currentStep > step.step ? '✓' : step.step}
                  </div>
                  <span
                    className={`ml-3 text-sm font-medium ${
                      currentStep >= step.step ? 'text-white' : 'text-white/40'
                    }`}
                  >
                    {step.title}
                  </span>
                </div>
                {index < STEPS.length - 1 && (
                  <div
                    className={`flex-1 h-1 mx-4 rounded transition-all ${
                      currentStep > step.step ? 'bg-[#00FF88]' : 'bg-white/10'
                    }`}
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="relative z-10 max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <AnimatePresence mode="wait">
          {/* Step 1: Amount */}
          {currentStep === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="glass p-8"
            >
              <h2 className="text-2xl font-bold mb-6">
                How much would you like to withdraw?
              </h2>

              {/* Wallet Balance Card */}
              <div className="relative p-6 rounded-xl bg-gradient-to-r from-[#6B21A8] to-[#6366F1] overflow-hidden mb-6">
                <div className="absolute top-0 right-0 w-32 h-32 bg-[#00FF88]/10 rounded-full blur-2xl"></div>
                <div className="relative z-10">
                  <p className="text-white/80 text-sm mb-1">Available Balance</p>
                  <p className="text-4xl font-bold naira-pulse">
                    {formatCurrency(walletBalance)}
                  </p>
                </div>
              </div>

              {/* Amount Input */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-white/80 mb-2">
                  Withdrawal Amount
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 neon-green text-lg">
                    ₦
                  </span>
                  <input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0"
                    className="w-full pl-10 pr-4 py-4 text-2xl glass border border-white/20 rounded-xl focus:ring-2 focus:ring-[#00FF88] focus:border-[#00FF88] text-white bg-white/5"
                  />
                </div>
                <div className="flex justify-between mt-2">
                  <p className="text-xs text-white/40">Minimum: ₦100</p>
                  <button
                    onClick={() => setAmount(walletBalance.toString())}
                    className="text-xs neon-green hover:text-[#00D4AA] font-medium transition"
                  >
                    Withdraw All
                  </button>
                </div>
              </div>

              {/* Fee Breakdown */}
              {amount && parseFloat(amount) > 0 && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="glass-hover p-4 mb-6"
                >
                  <h3 className="font-semibold mb-3">Breakdown</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-white/60">Withdrawal Amount</span>
                      <span className="font-medium text-white">{formatCurrency(parseFloat(amount))}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-white/60">Transaction Fee</span>
                      <span className="font-medium text-red-400">-{formatCurrency(fee)}</span>
                    </div>
                    <div className="border-t border-white/10 pt-2 flex justify-between">
                      <span className="font-semibold text-white">You'll Receive</span>
                      <span className="font-bold neon-green text-lg">
                        {formatCurrency(netAmount)}
                      </span>
                    </div>
                  </div>
                </motion.div>
              )}

              {error && (
                <div className="mb-4 p-4 glass border-2 border-red-500/30 bg-red-500/10">
                  <p className="text-red-400 text-sm">{error}</p>
                </div>
              )}

              <button
                onClick={() => setCurrentStep(2)}
                disabled={!canProceedStep1()}
                className="w-full btn-primary py-4 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 text-lg"
              >
                Continue
              </button>
            </motion.div>
          )}

          {/* Step 2: Bank Details */}
          {currentStep === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="glass p-8"
            >
              <h2 className="text-2xl font-bold mb-6">
                Enter Bank Details
              </h2>

              {/* Bank Selection */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-white/80 mb-2">
                  Select Bank
                </label>
                <input
                  type="text"
                  value={bankSearch}
                  onChange={(e) => setBankSearch(e.target.value)}
                  placeholder="Search banks..."
                  className="w-full px-4 py-3 glass border border-white/20 rounded-xl focus:ring-2 focus:ring-[#00FF88] focus:border-[#00FF88] text-white bg-white/5 mb-2"
                />
                <div className="max-h-48 overflow-y-auto glass border border-white/10 rounded-xl">
                  {filteredBanks.map((bank) => (
                    <button
                      key={bank.id}
                      onClick={() => {
                        setSelectedBank(bank)
                        setBankSearch('')
                      }}
                      className={`w-full text-left px-4 py-3 hover:bg-white/10 transition ${
                        selectedBank?.id === bank.id ? 'bg-[#00FF88]/20 border-l-4 border-[#00FF88]' : ''
                      }`}
                    >
                      {bank.name}
                    </button>
                  ))}
                </div>
                {selectedBank && (
                  <p className="mt-2 text-sm neon-green">
                    ✓ Selected: {selectedBank.name}
                  </p>
                )}
              </div>

              {/* Account Number */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-white/80 mb-2">
                  Account Number
                </label>
                <input
                  type="text"
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="0000000000"
                  maxLength={10}
                  className="w-full px-4 py-3 glass border border-white/20 rounded-xl focus:ring-2 focus:ring-[#00FF88] focus:border-[#00FF88] text-white bg-white/5 text-center text-lg tracking-widest"
                />
                <p className="mt-1 text-xs text-white/40 text-center">
                  {accountNumber.length}/10 digits
                </p>
              </div>

              {error && (
                <div className="mb-4 p-4 glass border-2 border-red-500/30 bg-red-500/10">
                  <p className="text-red-400 text-sm">{error}</p>
                </div>
              )}

              <div className="flex gap-4">
                <button
                  onClick={() => setCurrentStep(1)}
                  className="flex-1 btn-glass py-3"
                >
                  Back
                </button>
                <button
                  onClick={verifyAccount}
                  disabled={!canProceedStep2() || verifying}
                  className="flex-1 btn-primary py-3 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                >
                  {verifying ? 'Verifying...' : 'Verify Account'}
                </button>
              </div>
            </motion.div>
          )}

          {/* Step 3: Confirmation */}
          {currentStep === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="glass p-8"
            >
              <h2 className="text-2xl font-bold mb-6">
                Confirm Withdrawal
              </h2>

              <div className="space-y-4 mb-6">
                <div className="glass-hover p-4">
                  <p className="text-sm text-white/60 mb-1">Amount to Withdraw</p>
                  <p className="text-2xl font-bold">
                    {formatCurrency(parseFloat(amount))}
                  </p>
                </div>

                <div className="glass-hover p-4">
                  <p className="text-sm text-white/60 mb-2">Bank Details</p>
                  <p className="font-semibold">{accountName}</p>
                  <p className="text-sm text-white/60">{selectedBank?.name}</p>
                  <p className="text-sm text-white/60">{accountNumber}</p>
                </div>

                <div className="relative p-4 rounded-xl bg-gradient-to-r from-[#6B21A8]/30 to-[#6366F1]/30 border border-purple-500/30">
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-white/60">Transaction Fee</span>
                    <span className="font-medium text-red-400">{formatCurrency(fee)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-semibold">You'll Receive</span>
                    <span className="font-bold neon-green text-lg">
                      {formatCurrency(netAmount)}
                    </span>
                  </div>
                </div>
              </div>

              {error && (
                <div className="mb-4 p-4 glass border-2 border-red-500/30 bg-red-500/10">
                  <p className="text-red-400 text-sm">{error}</p>
                </div>
              )}

              <div className="flex gap-4">
                <button
                  onClick={() => setCurrentStep(2)}
                  disabled={loading}
                  className="flex-1 btn-glass py-3 disabled:opacity-50"
                >
                  Back
                </button>
                <button
                  onClick={processWithdrawal}
                  disabled={loading}
                  className="flex-1 btn-primary py-3 disabled:opacity-50 disabled:hover:scale-100"
                >
                  {loading ? 'Processing...' : 'Confirm Withdrawal'}
                </button>
              </div>
            </motion.div>
          )}

          {/* Step 4: Success with Confetti */}
          {currentStep === 4 && (
            <motion.div
              key="step4"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="receipt-card text-center"
            >
              {/* Success Icon */}
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.2, type: 'spring' }}
                className="inline-flex items-center justify-center w-24 h-24 bg-[#00FF88]/20 rounded-full mb-6 border-2 border-[#00FF88]"
              >
                <span className="text-5xl">✓</span>
              </motion.div>

              <h2 className="text-3xl font-bold gradient-text mb-3">
                Withdrawal Successful!
              </h2>
              <p className="text-white/60 mb-6">
                Your funds will be sent to your bank account within 24 hours
              </p>

              {/* Transaction Reference Card */}
              <div className="glass-hover p-6 mb-6">
                <p className="text-sm text-white/60 mb-2">Transaction Reference</p>
                <p className="font-mono text-lg font-semibold neon-green">
                  {transactionReference}
                </p>
              </div>

              {/* Success Amount Display */}
              <div className="mb-6">
                <p className="text-white/60 text-sm mb-2">Amount Sent</p>
                <p className="text-4xl font-bold naira-pulse">
                  {formatCurrency(netAmount)}
                </p>
              </div>

              <div className="space-y-3">
                <Link
                  href="/wallet/transactions"
                  className="btn-secondary w-full block text-center py-3"
                >
                  View Transaction History
                </Link>
                <Link
                  href="/dashboard"
                  className="btn-glass w-full block text-center py-3"
                >
                  Back to Dashboard
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
