# Campaign Wizard Guide - Flu Creators

Complete guide for the Brand Campaign Creation Wizard feature.

## Overview

The Campaign Wizard is a beautiful multi-step form that allows brands to create campaigns on Flu Creators. It features smooth animations, intuitive UI, and automatic calculations for budget management.

## Features Implemented

### 1. Multi-Step Form with Framer Motion Animations

**Location**: [app/brands/create-campaign/page.tsx](app/brands/create-campaign/page.tsx)

- 5-step wizard with smooth transitions
- Progress indicator showing current step
- Form validation at each step
- State management across all steps

**Steps**:
1. **Goal Selection** - Choose campaign objective
2. **Campaign Brief** - Provide campaign details
3. **Budgeting** - Set budget and see calculations
4. **Asset Library** - Upload brand assets
5. **Checkout Summary** - Review and pay

### 2. Step 1: Goal Selection

**Component**: [components/campaign-wizard/GoalSelection.tsx](components/campaign-wizard/GoalSelection.tsx)

Three beautiful card options:

#### The Viral Spark 🚀
- **Focus**: CPM - High Volume Views
- **CPM Rate**: ₦15 per 1,000 views
- **Best For**: Brand awareness campaigns
- **Color Theme**: Purple to Pink gradient

#### Product Review ⭐
- **Focus**: Engagement - Quality Content
- **CPM Rate**: ₦20 per 1,000 views
- **Best For**: Product showcases and reviews
- **Color Theme**: Blue to Cyan gradient

#### Sales Driver 💰
- **Focus**: Conversion - ROI Driven
- **CPM Rate**: ₦25 per 1,000 views
- **Best For**: Performance-based campaigns
- **Color Theme**: Green to Emerald gradient

**Features**:
- Interactive card selection with hover effects
- Animated selection indicator
- Feature lists for each goal type
- Helpful tips for choosing the right goal

### 3. Step 2: Campaign Brief

**Component**: [components/campaign-wizard/CampaignBrief.tsx](components/campaign-wizard/CampaignBrief.tsx)

**Fields**:
- **Campaign Title** (max 100 chars)
- **Description** (max 1000 chars)
- **Hashtag Requirements** (dynamic list)
- **Start Date** (date picker)
- **End Date** (date picker)

**Features**:
- Character counters on inputs
- Dynamic hashtag management (add/remove)
- Automatic hashtag formatting (adds # if missing)
- Campaign duration calculator
- Enter key to add hashtags
- Form validation
- Helpful tips for campaign briefs

### 4. Step 3: Budgeting

**Component**: [components/campaign-wizard/Budgeting.tsx](components/campaign-wizard/Budgeting.tsx)

**Budget Slider**:
- Range: ₦10,000 - ₦5,000,000
- Step: ₦5,000
- Visual progress indicator
- Real-time updates

**Quick Select Presets**:
- ₦25,000
- ₦50,000
- ₦100,000
- ₦250,000
- ₦500,000
- ₦1,000,000

**Automatic Calculations**:

```typescript
Total Budget: [User Input]
Platform Fee (15%): -[Total × 0.15]
Campaign Pool: [Total - Fee]

Estimated Reach: (Campaign Pool / CPM Rate) × 1,000 views
```

**Example**:
```
Total Budget: ₦100,000
Platform Fee (15%): -₦15,000
Campaign Pool: ₦85,000

CPM Rate: ₦20 (Product Review)
Estimated Reach: (85,000 / 20) × 1,000 = 4,250,000 views
```

**Display Elements**:
- Budget breakdown card
- Management fee explanation
- Campaign pool (amount to creators)
- Estimated reach with visual emphasis
- Potential creators range
- Average views per creator
- Budget tips and recommendations

### 5. Step 4: Asset Library

**Component**: [components/campaign-wizard/AssetLibrary.tsx](components/campaign-wizard/AssetLibrary.tsx)

**Drag & Drop Features**:
- Click or drag to upload
- Multiple file support
- Real-time preview
- File size display
- Easy removal

**Supported Formats**:
- **Images**: PNG, JPG, JPEG, GIF, WebP
- **Videos**: MP4, MOV, AVI, WebM
- **Max Size**: 100MB per file

**Asset Types**:
1. **Logos** 🎨 - Brand logos with transparent backgrounds
2. **Product Images** 🖼️ - Product photos from multiple angles
3. **Hook Videos** 🎥 - Short 3-10 second video clips

**Features**:
- Interactive drag-and-drop zone
- Upload animation
- File preview (images show thumbnail, videos show icon)
- File information (name, size, type)
- Batch upload support
- Clear all option
- Individual file removal
- Asset guidelines display

### 6. Step 5: Checkout Summary

**Component**: [components/campaign-wizard/CheckoutSummary.tsx](components/campaign-wizard/CheckoutSummary.tsx)

**Summary Sections**:

#### Campaign Overview
- Selected goal with icon
- Campaign title and description
- Hashtags display
- Date range
- Campaign duration

#### Payment Breakdown
```
Campaign Budget:        ₦100,000
Platform Fee (15%):     -₦15,000
To Creators Pool:       ₦85,000
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Total to Pay:          ₦100,000
```

#### Campaign Metrics
- Estimated Views
- CPM Rate
- Number of Assets

#### Asset Preview
- Visual preview of uploaded assets
- Shows first 5 assets with +N indicator

**Paystack Integration** (Mock):
- Large green payment button
- Secure payment messaging
- Loading state during processing
- Error handling

### 7. API Route - Campaign Creation

**Endpoint**: `POST /api/campaigns/create`

**Location**: [app/api/campaigns/create/route.ts](app/api/campaigns/create/route.ts)

**Request Body**:
```typescript
{
  goal: 'viral-spark' | 'product-review' | 'sales-driver',
  title: string,
  description: string,
  hashtags: string[],
  startDate: Date,
  endDate: Date,
  totalBudget: number,
  cpmRate: number,
  assets: Array<{
    type: 'logo' | 'video' | 'image',
    name: string,
    url: string
  }>
}
```

**Process**:
1. Validate authentication
2. Validate required fields
3. Calculate management fee (15%)
4. Calculate final pool (total - fee)
5. Prepare assets JSON
6. Create campaign in database
7. Return success with campaign ID

**Management Fee Calculation**:
```typescript
const MANAGEMENT_FEE_PERCENTAGE = 0.15

const managementFee = totalBudget * MANAGEMENT_FEE_PERCENTAGE
const finalPool = totalBudget - managementFee

// Example:
// totalBudget = 100,000
// managementFee = 15,000
// finalPool = 85,000 (stored in campaigns.total_pool)
```

**Response**:
```typescript
{
  success: true,
  campaignId: string,
  totalBudget: number,
  managementFee: number,
  finalPool: number,
  message: 'Campaign created successfully'
}
```

### 8. Success Page

**Location**: [app/brands/campaigns/[id]/page.tsx](app/brands/campaigns/[id]/page.tsx)

**Features**:
- Animated success checkmark
- Campaign details summary
- Next steps guide
- Action buttons (Dashboard, View Campaign)
- Shareable campaign link with copy button

## File Structure

```
flu-creators/
├── app/
│   ├── brands/
│   │   ├── create-campaign/
│   │   │   └── page.tsx              # Main wizard page
│   │   └── campaigns/
│   │       └── [id]/
│   │           └── page.tsx          # Success page
│   └── api/
│       └── campaigns/
│           └── create/
│               └── route.ts          # Campaign creation API
├── components/
│   └── campaign-wizard/
│       ├── GoalSelection.tsx         # Step 1
│       ├── CampaignBrief.tsx         # Step 2
│       ├── Budgeting.tsx             # Step 3
│       ├── AssetLibrary.tsx          # Step 4
│       └── CheckoutSummary.tsx       # Step 5
└── lib/
    └── types/
        └── campaign-wizard.ts        # Types & utilities
```

## State Management

**Main State Object**:
```typescript
interface CampaignWizardData {
  // Step 1
  goal: CampaignGoal | null

  // Step 2
  title: string
  description: string
  hashtags: string[]
  startDate: Date | null
  endDate: Date | null

  // Step 3
  totalBudget: number
  managementFee: number
  finalPool: number
  cpmRate: number
  estimatedReach: number

  // Step 4
  assets: CampaignAsset[]
}
```

**State Updates**:
- Centralized state in main wizard page
- Props drilling to child components
- Callback functions for updates
- Automatic recalculation on budget/goal changes

## Validation Rules

### Step 1: Goal Selection
- ✓ Goal must be selected

### Step 2: Campaign Brief
- ✓ Title required (1-100 chars)
- ✓ Description required (1-1000 chars)
- ✓ Start date required (must be today or future)
- ✓ End date required (must be after start date)
- Optional: Hashtags

### Step 3: Budgeting
- ✓ Minimum budget: ₦10,000
- ✓ Maximum budget: ₦5,000,000

### Step 4: Asset Library
- ✓ At least one asset required
- ✓ Max file size: 100MB
- ✓ Supported formats only

## CPM Rate Structure

| Campaign Goal | CPM Rate | Use Case |
|--------------|----------|----------|
| Viral Spark | ₦15 | Brand awareness, maximum reach |
| Product Review | ₦20 | Product showcases, quality content |
| Sales Driver | ₦25 | Conversions, performance campaigns |

## Budget Calculations

### Formula
```
Management Fee = Total Budget × 0.15
Campaign Pool = Total Budget - Management Fee
Estimated Reach = (Campaign Pool / CPM Rate) × 1,000
```

### Example 1: Viral Spark
```
Total Budget: ₦50,000
Management Fee: ₦7,500 (15%)
Campaign Pool: ₦42,500
CPM Rate: ₦15
Estimated Reach: (42,500 / 15) × 1,000 = 2,833,333 views
```

### Example 2: Product Review
```
Total Budget: ₦100,000
Management Fee: ₦15,000 (15%)
Campaign Pool: ₦85,000
CPM Rate: ₦20
Estimated Reach: (85,000 / 20) × 1,000 = 4,250,000 views
```

### Example 3: Sales Driver
```
Total Budget: ₦250,000
Management Fee: ₦37,500 (15%)
Campaign Pool: ₦212,500
CPM Rate: ₦25
Estimated Reach: (212,500 / 25) × 1,000 = 8,500,000 views
```

## User Flow

```
1. Click "Create Campaign" from Dashboard
   ↓
2. Select Campaign Goal
   ↓
3. Fill Campaign Brief
   ↓
4. Set Budget & See Calculations
   ↓
5. Upload Brand Assets
   ↓
6. Review Summary
   ↓
7. Mock Paystack Payment
   ↓
8. Campaign Created & Live
   ↓
9. Success Page with Next Steps
```

## Integration with Existing System

### Database
- Creates record in `campaigns` table
- Stores `total_pool` as campaign budget minus 15% fee
- Sets `remaining_pool` equal to `total_pool`
- Status set to 'active' immediately

### Campaign Assets
Assets stored in `assets_json` JSONB field:
```json
{
  "goal": "product-review",
  "hashtags": ["#BrandName", "#ProductReview"],
  "guidelines": "Campaign description...",
  "assets": [
    {
      "type": "logo",
      "name": "brand-logo.png",
      "url": "storage-url"
    }
  ],
  "dos": ["Create authentic content", "Include hashtags"],
  "donts": ["Use competitor products", "Make false claims"]
}
```

## Future Enhancements

### Phase 1 - Immediate
- [ ] Real Paystack integration
- [ ] File upload to Supabase Storage
- [ ] Email notifications on campaign creation
- [ ] Campaign draft saving

### Phase 2 - Short Term
- [ ] Campaign editing
- [ ] Campaign pause/resume
- [ ] Submission review interface
- [ ] Analytics dashboard

### Phase 3 - Long Term
- [ ] A/B testing for campaigns
- [ ] Advanced targeting options
- [ ] Automated creator matching
- [ ] Performance predictions

## Testing Checklist

- [ ] Navigate through all 5 steps
- [ ] Test form validation on each step
- [ ] Try all three goal types
- [ ] Test budget slider and presets
- [ ] Upload different file types (images, videos)
- [ ] Remove uploaded assets
- [ ] Test hashtag add/remove
- [ ] Verify calculations are correct
- [ ] Check date validation
- [ ] Test back button navigation
- [ ] Submit campaign and verify database entry
- [ ] Check success page displays correctly

## Common Issues & Solutions

### Issue: "Missing required fields"
**Solution**: Ensure all required fields in Step 2 are filled

### Issue: File upload not working
**Solution**: Check file size (max 100MB) and format (images/videos only)

### Issue: Budget calculations incorrect
**Solution**: Verify CPM rate matches selected goal type

### Issue: Campaign not appearing in database
**Solution**: Check API route logs, verify authentication

## API Response Examples

### Success Response
```json
{
  "success": true,
  "campaignId": "uuid-here",
  "totalBudget": 100000,
  "managementFee": 15000,
  "finalPool": 85000,
  "message": "Campaign created successfully"
}
```

### Error Response
```json
{
  "error": "Missing required fields"
}
```

## Payment Flow (Production)

In production, implement Paystack:

```typescript
// Initialize Paystack
const paystack = PaystackPop.setup({
  key: 'your-public-key',
  email: user.email,
  amount: totalBudget * 100, // Paystack uses kobo
  currency: 'NGN',
  callback: (response) => {
    // Verify payment
    // Create campaign
  },
  onClose: () => {
    // Handle close
  }
})

paystack.openIframe()
```

## Tips for Brands

### Budget Recommendations
- **Minimum**: ₦50,000 for meaningful reach
- **Optimal**: ₦100,000 - ₦500,000 for best results
- **Enterprise**: ₦1,000,000+ for maximum impact

### Campaign Duration
- **Short**: 7-14 days for time-sensitive offers
- **Medium**: 30-60 days for product launches
- **Long**: 90+ days for brand building

### Asset Guidelines
- Upload high-quality logos (transparent PNG)
- Provide multiple product angles
- Hook videos should be 3-10 seconds
- Include clear brand colors and messaging

---

**The Campaign Wizard is now complete and ready for testing!** 🎉

All steps work seamlessly with beautiful animations and automatic calculations. The 15% management fee is properly deducted and the campaign is saved to the database ready for creators to discover.
