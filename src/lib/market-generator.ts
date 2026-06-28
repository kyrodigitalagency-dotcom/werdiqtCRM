import { prisma } from './prisma'
import { analyseArticle } from './ai'
import { log } from './logger'
import { AIAnalysisResult } from '@/types'

const MIN_CONFIDENCE = parseInt(process.env.MIN_CONFIDENCE_SCORE || '75', 10)

interface QualityFilterResult {
  passed: boolean
  reason?: string
}

function applyQualityFilter(
  market: AIAnalysisResult['markets'][0]
): QualityFilterResult {
  if (market.confidence < MIN_CONFIDENCE) {
    return { passed: false, reason: `Confidence too low: ${market.confidence} < ${MIN_CONFIDENCE}` }
  }

  if (!market.deadline) {
    return { passed: false, reason: 'Missing deadline' }
  }

  const deadline = new Date(market.deadline)
  if (isNaN(deadline.getTime())) {
    return { passed: false, reason: 'Invalid deadline date' }
  }

  if (deadline <= new Date()) {
    return { passed: false, reason: 'Deadline has already passed' }
  }

  if (!market.resolutionSource || market.resolutionSource.trim().length < 3) {
    return { passed: false, reason: 'No official resolution source' }
  }

  const subjectiveKeywords = ['feel', 'believe', 'think', 'best', 'worst', 'most popular', 'better than']
  const titleLower = market.title.toLowerCase()
  for (const kw of subjectiveKeywords) {
    if (titleLower.includes(kw)) {
      return { passed: false, reason: `Subjective wording detected: "${kw}"` }
    }
  }

  if (!market.title.trim().endsWith('?')) {
    return { passed: false, reason: 'Title is not a question' }
  }

  return { passed: true }
}

export async function processArticleForMarkets(articleId: string): Promise<number> {
  const article = await prisma.rawArticle.findUnique({
    where: { id: articleId },
    include: { analysis: true },
  })

  if (!article) return 0

  // Analyse article with AI
  const result = await analyseArticle(
    article.title,
    article.summary || '',
    article.fullContent || ''
  )

  if (!result) return 0

  // Save AI analysis
  await prisma.aIArticleAnalysis.upsert({
    where: { articleId },
    create: {
      articleId,
      importanceScore: result.importanceScore,
      category: result.category,
      eventType: result.eventType,
      marketPotential: result.marketPotential,
      reasoning: result.reasoning,
    },
    update: {
      importanceScore: result.importanceScore,
      category: result.category,
      eventType: result.eventType,
      marketPotential: result.marketPotential,
      reasoning: result.reasoning,
      processedAt: new Date(),
    },
  })

  if (result.marketPotential === 'Low' || result.markets.length === 0) {
    await log('INFO', `Article has low market potential: ${article.title}`)
    return 0
  }

  let marketsCreated = 0

  for (const market of result.markets) {
    const filterResult = applyQualityFilter(market)

    // Check for duplicate market titles
    const existingMarket = await prisma.suggestedMarket.findFirst({
      where: {
        title: {
          contains: market.title.slice(0, 50),
          mode: 'insensitive',
        },
      },
    })

    if (existingMarket) {
      await prisma.suggestedMarket.create({
        data: {
          articleId,
          title: market.title,
          description: market.description,
          category: market.category,
          deadline: market.deadline ? new Date(market.deadline) : null,
          resolutionCriteria: market.resolutionCriteria,
          resolutionSource: market.resolutionSource,
          confidence: market.confidence,
          expectedPopularity: market.expectedPopularity,
          reasoning: market.reasoning,
          status: 'REJECTED',
          rejectionReason: 'Duplicate of existing market',
        },
      })
      continue
    }

    if (!filterResult.passed) {
      await prisma.suggestedMarket.create({
        data: {
          articleId,
          title: market.title,
          description: market.description,
          category: market.category,
          deadline: market.deadline ? new Date(market.deadline) : null,
          resolutionCriteria: market.resolutionCriteria,
          resolutionSource: market.resolutionSource,
          confidence: market.confidence,
          expectedPopularity: market.expectedPopularity,
          reasoning: market.reasoning,
          status: 'REJECTED',
          rejectionReason: filterResult.reason,
        },
      })
      continue
    }

    // Passes all filters — store as PENDING
    await prisma.suggestedMarket.create({
      data: {
        articleId,
        title: market.title,
        description: market.description,
        category: market.category,
        deadline: market.deadline ? new Date(market.deadline) : null,
        resolutionCriteria: market.resolutionCriteria,
        resolutionSource: market.resolutionSource,
        confidence: market.confidence,
        expectedPopularity: market.expectedPopularity,
        reasoning: market.reasoning,
        status: 'PENDING',
      },
    })
    marketsCreated++
  }

  if (marketsCreated > 0) {
    await log('INFO', `Generated ${marketsCreated} markets for: ${article.title}`, {
      articleId,
      marketsCreated,
    })
  }

  return marketsCreated
}

export async function processUnanalysedArticles(): Promise<number> {
  // Find articles that haven't been analysed yet
  const unanalysed = await prisma.rawArticle.findMany({
    where: { analysis: null },
    orderBy: { importedAt: 'desc' },
    take: 50, // Process max 50 at a time to avoid rate limits
  })

  if (unanalysed.length === 0) return 0

  let total = 0
  for (const article of unanalysed) {
    try {
      const count = await processArticleForMarkets(article.id)
      total += count
      // 2s delay to avoid hammering the API and getting 429 Too Many Requests
      await new Promise((r) => setTimeout(r, 2000))
    } catch (error) {
      await log('AI_ERROR', `Failed to process article: ${article.title}`, { error: String(error) })
    }
  }

  return total
}
