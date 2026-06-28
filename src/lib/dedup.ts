import { prisma } from './prisma'
import { NormalizedArticle } from '@/types'
import { log } from './logger'

/**
 * Levenshtein distance for title similarity detection
 */
function levenshtein(a: string, b: string): number {
  const m = a.length
  const n = b.length
  const dp: number[][] = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  )

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1]
      } else {
        dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1])
      }
    }
  }
  return dp[m][n]
}

function titleSimilarity(a: string, b: string): number {
  const la = a.toLowerCase().trim()
  const lb = b.toLowerCase().trim()
  if (la === lb) return 1.0
  const maxLen = Math.max(la.length, lb.length)
  if (maxLen === 0) return 1.0
  return 1 - levenshtein(la, lb) / maxLen
}

/**
 * Filter articles down to only genuinely new ones.
 * Uses: URL exact match → title similarity → timestamp window
 */
export async function deduplicateArticles(articles: NormalizedArticle[]): Promise<NormalizedArticle[]> {
  if (articles.length === 0) return []

  // 1. Deduplicate within the batch itself (by URL)
  const seenUrls = new Set<string>()
  const uniqueBatch = articles.filter((a) => {
    if (seenUrls.has(a.url)) return false
    seenUrls.add(a.url)
    return true
  })

  // 2. Check against existing articles in DB by URL
  const existingByUrl = await prisma.rawArticle.findMany({
    where: { url: { in: uniqueBatch.map((a) => a.url) } },
    select: { url: true },
  })
  const existingUrls = new Set(existingByUrl.map((a: { url: string }) => a.url))

  const urlFiltered = uniqueBatch.filter((a) => !existingUrls.has(a.url))

  // 3. Title similarity against articles from last 48 hours
  const since = new Date(Date.now() - 48 * 60 * 60 * 1000)
  const recentArticles = await prisma.rawArticle.findMany({
    where: { importedAt: { gte: since } },
    select: { title: true, url: true },
  })

  const newArticles: NormalizedArticle[] = []
  let duplicatesDetected = 0

  for (const article of urlFiltered) {
    let isDuplicate = false

    for (const existing of recentArticles) {
      const similarity = titleSimilarity(article.title, existing.title)
      if (similarity >= 0.85) {
        isDuplicate = true
        duplicatesDetected++
        await log('DUPLICATE_DETECTED', `Duplicate detected: "${article.title}"`, {
          similarity: Math.round(similarity * 100),
          matchedUrl: existing.url,
        })
        break
      }
    }

    if (!isDuplicate) {
      newArticles.push(article)
    }
  }

  return newArticles
}

/**
 * Save deduplicated articles to the database
 */
export async function saveArticles(articles: NormalizedArticle[]): Promise<string[]> {
  const ids: string[] = []

  for (const article of articles) {
    try {
      const saved = await prisma.rawArticle.create({
        data: {
          title: article.title,
          summary: article.summary || '',
          fullContent: article.fullContent || '',
          url: article.url,
          source: article.source,
          category: article.category || 'General',
          image: article.image || null,
          publishedAt: article.publishedAt || new Date(),
          duplicateScore: 0,
        },
      })
      ids.push(saved.id)
    } catch {
      // Skip duplicate URL conflicts (race condition)
    }
  }

  return ids
}
