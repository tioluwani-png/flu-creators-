export type CampaignGoal = 'viral-spark' | 'product-review' | 'sales-driver'

export interface CampaignGoalOption {
  id: CampaignGoal
  title: string
  description: string
  icon: string
  focus: string
  color: string
}

export interface CampaignWizardData {
  // Step 1: Goal Selection
  goal: CampaignGoal | null

  // Step 2: Campaign Brief
  title: string
  description: string
  hashtags: string[]
  startDate: Date | null
  endDate: Date | null

  // Step 3: Budgeting
  totalBudget: number
  managementFee: number
  finalPool: number
  cpmRate: number
  estimatedReach: number

  // Step 4: Assets
  assets: CampaignAsset[]
}

export interface CampaignAsset {
  id: string
  type: 'logo' | 'video' | 'image'
  name: string
  url: string
  file?: File
  size: number
}

export const CAMPAIGN_GOALS: CampaignGoalOption[] = [
  {
    id: 'viral-spark',
    title: 'The Viral Spark',
    description: 'Maximize views and brand awareness with CPM-focused campaigns',
    icon: '🚀',
    focus: 'CPM Focus - High Volume Views',
    color: 'from-purple-500 to-pink-500'
  },
  {
    id: 'product-review',
    title: 'Product Review',
    description: 'Get authentic reviews and detailed product showcases',
    icon: '⭐',
    focus: 'Engagement Focus - Quality Content',
    color: 'from-blue-500 to-cyan-500'
  },
  {
    id: 'sales-driver',
    title: 'Sales Driver',
    description: 'Drive conversions with performance-based campaigns',
    icon: '💰',
    focus: 'Conversion Focus - ROI Driven',
    color: 'from-green-500 to-emerald-500'
  }
]

export const MANAGEMENT_FEE_PERCENTAGE = 0.15 // 15%

export const CPM_RATES: Record<CampaignGoal, number> = {
  'viral-spark': 15.00,
  'product-review': 20.00,
  'sales-driver': 25.00
}

export function calculateCampaignFinancials(totalBudget: number, goal: CampaignGoal | null) {
  const managementFee = totalBudget * MANAGEMENT_FEE_PERCENTAGE
  const finalPool = totalBudget - managementFee
  const cpmRate = goal ? CPM_RATES[goal] : 15.00
  const estimatedReach = Math.floor((finalPool / cpmRate) * 1000)

  return {
    managementFee,
    finalPool,
    cpmRate,
    estimatedReach
  }
}
