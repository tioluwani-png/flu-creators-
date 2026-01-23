import type { SocialMediaData } from '@/lib/types/verification-worker'

/**
 * Mock function to fetch social media data from video URL
 * In production, this would use actual APIs (TikTok, Instagram, YouTube, etc.)
 */
export async function fetchSocialMediaData(videoUrl: string): Promise<SocialMediaData> {
  const platform = detectPlatform(videoUrl)

  switch (platform) {
    case 'tiktok':
      return await fetchTikTokData(videoUrl)
    case 'instagram':
      return await fetchInstagramData(videoUrl)
    case 'youtube':
      return await fetchYouTubeData(videoUrl)
    case 'twitter':
      return await fetchTwitterData(videoUrl)
    default:
      throw new Error(`Unsupported platform: ${platform}`)
  }
}

/**
 * Detect social media platform from URL
 */
export function detectPlatform(url: string): 'tiktok' | 'instagram' | 'youtube' | 'twitter' {
  const urlLower = url.toLowerCase()

  if (urlLower.includes('tiktok.com')) return 'tiktok'
  if (urlLower.includes('instagram.com')) return 'instagram'
  if (urlLower.includes('youtube.com') || urlLower.includes('youtu.be')) return 'youtube'
  if (urlLower.includes('twitter.com') || urlLower.includes('x.com')) return 'twitter'

  throw new Error('Unknown platform')
}

/**
 * Mock TikTok data fetcher
 * In production, use TikTok Business API or scraping service
 */
async function fetchTikTokData(videoUrl: string): Promise<SocialMediaData> {
  // Simulate API delay
  await delay(500)

  // Mock data - In production, fetch from actual TikTok API
  const mockData = generateMockData('tiktok', videoUrl)

  return mockData
}

/**
 * Mock Instagram data fetcher
 * In production, use Instagram Graph API
 */
async function fetchInstagramData(videoUrl: string): Promise<SocialMediaData> {
  await delay(500)

  const mockData = generateMockData('instagram', videoUrl)

  return mockData
}

/**
 * Mock YouTube data fetcher
 * In production, use YouTube Data API v3
 */
async function fetchYouTubeData(videoUrl: string): Promise<SocialMediaData> {
  await delay(500)

  // Extract video ID for API call
  const videoId = extractYouTubeVideoId(videoUrl)

  if (!videoId) {
    throw new Error('Invalid YouTube URL')
  }

  // In production, make actual API call:
  // const response = await fetch(
  //   `https://www.googleapis.com/youtube/v3/videos?part=statistics&id=${videoId}&key=${API_KEY}`
  // )

  const mockData = generateMockData('youtube', videoUrl)

  return mockData
}

/**
 * Mock Twitter data fetcher
 * In production, use Twitter API v2
 */
async function fetchTwitterData(videoUrl: string): Promise<SocialMediaData> {
  await delay(500)

  const mockData = generateMockData('twitter', videoUrl)

  return mockData
}

/**
 * Generate mock social media data for testing
 */
function generateMockData(
  platform: 'tiktok' | 'instagram' | 'youtube' | 'twitter',
  videoUrl: string
): SocialMediaData {
  // Generate realistic but random data
  const baseViews = Math.floor(Math.random() * 50000) + 1000
  const engagementRate = Math.random() * 0.1 // 0-10%

  // Sometimes generate suspicious data (low engagement, high views)
  const isSuspicious = Math.random() > 0.8 // 20% chance of suspicious data

  let viewsCount = baseViews
  let likesCount = Math.floor(baseViews * (isSuspicious ? 0.002 : engagementRate))
  let commentsCount = Math.floor(likesCount * 0.1)
  let sharesCount = Math.floor(likesCount * 0.05)

  // Simulate high velocity scenarios occasionally
  if (Math.random() > 0.9) {
    viewsCount += 10000 // Sudden spike
  }

  const actualEngagementRate = viewsCount > 0 ? likesCount / viewsCount : 0

  return {
    videoUrl,
    platform,
    viewsCount,
    likesCount,
    commentsCount,
    sharesCount,
    engagementRate: actualEngagementRate,
    uploadDate: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000), // Random date within last week
    fetchedAt: new Date()
  }
}

/**
 * Extract YouTube video ID from URL
 */
function extractYouTubeVideoId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&\s]+)/,
    /youtube\.com\/embed\/([^&\s]+)/,
  ]

  for (const pattern of patterns) {
    const match = url.match(pattern)
    if (match && match[1]) {
      return match[1]
    }
  }

  return null
}

/**
 * Utility function to simulate API delay
 */
function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}

/**
 * Parse TikTok video ID from URL
 */
export function parseTikTokVideoId(url: string): string | null {
  const patterns = [
    /tiktok\.com\/@[\w.-]+\/video\/(\d+)/,
    /tiktok\.com\/v\/(\d+)/,
    /vm\.tiktok\.com\/([\w-]+)/,
  ]

  for (const pattern of patterns) {
    const match = url.match(pattern)
    if (match && match[1]) {
      return match[1]
    }
  }

  return null
}

/**
 * Parse Instagram post ID from URL
 */
export function parseInstagramPostId(url: string): string | null {
  const patterns = [
    /instagram\.com\/p\/([\w-]+)/,
    /instagram\.com\/reel\/([\w-]+)/,
    /instagram\.com\/tv\/([\w-]+)/,
  ]

  for (const pattern of patterns) {
    const match = url.match(pattern)
    if (match && match[1]) {
      return match[1]
    }
  }

  return null
}

/**
 * Create realistic mock data with specific characteristics
 */
export function createMockDataWithCharacteristics(options: {
  platform: 'tiktok' | 'instagram' | 'youtube' | 'twitter'
  videoUrl: string
  highVelocity?: boolean
  lowEngagement?: boolean
  normalBehavior?: boolean
}): SocialMediaData {
  const { platform, videoUrl, highVelocity, lowEngagement, normalBehavior } = options

  let viewsCount: number
  let likesCount: number
  let commentsCount: number
  let sharesCount: number
  let engagementRate: number

  if (highVelocity) {
    // Simulate high velocity scenario
    viewsCount = 15000 // High views
    likesCount = 50 // Very low likes for the views
    commentsCount = 5
    sharesCount = 2
    engagementRate = likesCount / viewsCount
  } else if (lowEngagement) {
    // Simulate low engagement scenario
    viewsCount = 20000
    likesCount = 40 // < 0.005 ratio
    commentsCount = 10
    sharesCount = 3
    engagementRate = likesCount / viewsCount
  } else {
    // Normal behavior
    viewsCount = Math.floor(Math.random() * 10000) + 1000
    engagementRate = 0.03 + Math.random() * 0.05 // 3-8% engagement
    likesCount = Math.floor(viewsCount * engagementRate)
    commentsCount = Math.floor(likesCount * 0.15)
    sharesCount = Math.floor(likesCount * 0.08)
  }

  return {
    videoUrl,
    platform,
    viewsCount,
    likesCount,
    commentsCount,
    sharesCount,
    engagementRate,
    uploadDate: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000),
    fetchedAt: new Date()
  }
}

/**
 * Simulate fetching data from actual APIs (with realistic delays)
 */
export async function fetchWithRetry(
  url: string,
  maxRetries: number = 3
): Promise<SocialMediaData> {
  let lastError: Error | null = null

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await fetchSocialMediaData(url)
    } catch (error) {
      lastError = error instanceof Error ? error : new Error('Unknown error')

      if (attempt < maxRetries) {
        // Wait before retry (exponential backoff)
        await delay(Math.pow(2, attempt) * 1000)
      }
    }
  }

  throw new Error(`Failed to fetch data after ${maxRetries} attempts: ${lastError?.message}`)
}
