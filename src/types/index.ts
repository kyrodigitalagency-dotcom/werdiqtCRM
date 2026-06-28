// TypeScript types for the entire Werdiqt Editorial CRM

export type ArticleSource = 'rss' | 'newsapi'

export interface NormalizedArticle {
  title: string
  summary: string
  fullContent?: string
  url: string
  source: string
  category?: string
  image?: string
  publishedAt?: Date
}

export interface MarketSuggestion {
  title: string
  description: string
  category: string
  deadline: string | null
  resolutionCriteria: string
  resolutionSource: string
  confidence: number
  expectedPopularity: number
  reasoning: string
}

export interface AIAnalysisResult {
  marketPotential: 'High' | 'Medium' | 'Low'
  importanceScore: number
  eventType: string
  category: string
  reasoning: string
  markets: MarketSuggestion[]
}

export interface DashboardStats {
  totalArticlesToday: number
  marketsGeneratedToday: number
  marketsApprovedToday: number
  marketsRejectedToday: number
  pendingApproval: number
  avgConfidence: number
  topCategories: { category: string; count: number }[]
}

export interface AnalyticsData {
  articlesPerDay: { date: string; count: number }[]
  marketsPerDay: { date: string; generated: number; approved: number; rejected: number }[]
  categoryBreakdown: { category: string; count: number }[]
  confidenceDistribution: { range: string; count: number }[]
  approvalRate: number
}

export type SuggestedStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'EDITED'
export type MarketStatus = 'OPEN' | 'CLOSED' | 'RESOLVED' | 'CANCELLED'
export type LogType =
  | 'RSS_ERROR'
  | 'NEWSAPI_ERROR'
  | 'AI_ERROR'
  | 'DUPLICATE_DETECTED'
  | 'MARKET_PUBLISHED'
  | 'JOB_SUCCESS'
  | 'JOB_FAILURE'
  | 'MARKET_APPROVED'
  | 'MARKET_REJECTED'
  | 'INFO'

export interface PipelineJobResult {
  success: boolean
  articlesIngested: number
  duplicatesSkipped: number
  marketsGenerated: number
  marketsRejected: number
  errors: string[]
}

export interface RSSFeedConfig {
  url: string
  name: string
  category: string
}

export const RSS_FEEDS: RSSFeedConfig[] = [
  { url: process.env.RSS_FEED_CNN_POLITICS || 'https://rss.app/feeds/0xirp6MvR29pV2rO.xml', name: 'CNN Politics', category: 'Politics' },
  { url: process.env.RSS_FEED_GENERAL || 'https://rss.app/feeds/W0aId82ygNMpdJA2.xml', name: 'Polymarket', category: 'Prediction Markets' },
  { url: process.env.RSS_FEED_SPORTS || 'https://rss.app/feeds/OUMG5aZLnKEBvBID.xml', name: 'Sports', category: 'Sports' },
  { url: process.env.RSS_FEED_BUSINESS || 'https://rss.app/feeds/pAi3kYkKzrMr4xTn.xml', name: 'Business', category: 'Business' },
  { url: process.env.RSS_FEED_WORLD || 'https://rss.app/feeds/7mzWaxlB7uICnHlt.xml', name: 'CNN World', category: 'World' },
]
