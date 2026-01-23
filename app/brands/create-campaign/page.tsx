'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import type { CampaignWizardData, CampaignGoal } from '@/lib/types/campaign-wizard'
import { calculateCampaignFinancials } from '@/lib/types/campaign-wizard'
import GoalSelection from '@/components/campaign-wizard/GoalSelection'
import CampaignBrief from '@/components/campaign-wizard/CampaignBrief'
import Budgeting from '@/components/campaign-wizard/Budgeting'
import AssetLibrary from '@/components/campaign-wizard/AssetLibrary'
import CheckoutSummary from '@/components/campaign-wizard/CheckoutSummary'

const STEPS = [
  { id: 1, name: 'Goal Selection' },
  { id: 2, name: 'Campaign Brief' },
  { id: 3, name: 'Budgeting' },
  { id: 4, name: 'Asset Library' },
  { id: 5, name: 'Checkout' }
]

export default function CreateCampaignPage() {
  const router = useRouter()
  const [currentStep, setCurrentStep] = useState(1)
  const [wizardData, setWizardData] = useState<CampaignWizardData>({
    goal: null,
    title: '',
    description: '',
    hashtags: [],
    startDate: null,
    endDate: null,
    totalBudget: 50000,
    managementFee: 0,
    finalPool: 0,
    cpmRate: 15,
    estimatedReach: 0,
    assets: []
  })

  const updateWizardData = (data: Partial<CampaignWizardData>) => {
    setWizardData(prev => {
      const updated = { ...prev, ...data }

      if (data.totalBudget !== undefined || data.goal !== undefined) {
        const financials = calculateCampaignFinancials(
          data.totalBudget ?? updated.totalBudget,
          data.goal ?? updated.goal
        )
        return { ...updated, ...financials }
      }

      return updated
    })
  }

  const nextStep = () => {
    if (currentStep < STEPS.length) {
      setCurrentStep(prev => prev + 1)
    }
  }

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(prev => prev - 1)
    }
  }

  const canProceed = () => {
    switch (currentStep) {
      case 1:
        return wizardData.goal !== null
      case 2:
        return wizardData.title && wizardData.description && wizardData.startDate && wizardData.endDate
      case 3:
        return wizardData.totalBudget >= 10000
      case 4:
        return wizardData.assets.length > 0
      default:
        return true
    }
  }

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <GoalSelection
            selectedGoal={wizardData.goal}
            onSelectGoal={(goal) => updateWizardData({ goal })}
          />
        )
      case 2:
        return (
          <CampaignBrief
            data={wizardData}
            onUpdate={updateWizardData}
          />
        )
      case 3:
        return (
          <Budgeting
            data={wizardData}
            onUpdate={updateWizardData}
          />
        )
      case 4:
        return (
          <AssetLibrary
            assets={wizardData.assets}
            onUpdate={(assets) => updateWizardData({ assets })}
          />
        )
      case 5:
        return (
          <CheckoutSummary
            data={wizardData}
            onBack={prevStep}
          />
        )
      default:
        return null
    }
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
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold gradient-text">Create Campaign</h1>
              <p className="text-sm text-white/60 mt-1">
                Step {currentStep} of {STEPS.length}: {STEPS[currentStep - 1].name}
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
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            {STEPS.map((step, index) => (
              <div key={step.id} className="flex items-center flex-1">
                <div className="flex items-center relative">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold transition-all ${
                      currentStep > step.id
                        ? 'bg-[#00FF88] text-[#0A0A0A]'
                        : currentStep === step.id
                        ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white ring-4 ring-purple-600/30'
                        : 'bg-white/10 text-white/40'
                    }`}
                  >
                    {currentStep > step.id ? '✓' : step.id}
                  </div>
                  <span
                    className={`ml-3 text-sm font-medium hidden md:block ${
                      currentStep >= step.id ? 'text-white' : 'text-white/40'
                    }`}
                  >
                    {step.name}
                  </span>
                </div>
                {index < STEPS.length - 1 && (
                  <div
                    className={`flex-1 h-1 mx-4 rounded transition-all ${
                      currentStep > step.id ? 'bg-[#00FF88]' : 'bg-white/10'
                    }`}
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Step Content */}
      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
          >
            {renderStep()}
          </motion.div>
        </AnimatePresence>

        {/* Navigation Buttons */}
        {currentStep < 5 && (
          <div className="flex justify-between mt-8">
            <button
              onClick={prevStep}
              disabled={currentStep === 1}
              className="btn-glass px-6 py-3 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Back
            </button>
            <button
              onClick={nextStep}
              disabled={!canProceed()}
              className="btn-secondary px-6 py-3 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
            >
              {currentStep === 4 ? 'Review & Pay' : 'Next Step'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
