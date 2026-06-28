import axios from 'axios'
import { NormalizedArticle } from '@/types'
import { log } from './logger'

const NEWSAPI_KEY = process.env.NEWSAPI_KEY || ''
const NEWSAPI_BASE = 'https://newsapi.org/v2'

const CATEGORIES = ['general', 'business', 'technology', 'sports', 'science', 'entertainment']

interface NewsAPIArticle {
  title: string
  description: string | null
  content: string | null
  url: string
  source: { name: string }
  urlToImage: string | null
  publishedAt: string
}

export async function fetchNewsAPI(): Promise<NormalizedArticle[]> {
  if (!NEWSAPI_KEY) {
    await log('NEWSAPI_ERROR', 'NewsAPI key not configured')
    return []
  }

  const allArticles: NormalizedArticle[] = []

  const fetchPromises = CATEGORIES.map(async (category) => {
    try {
      const response = await axios.get<{ articles: NewsAPIArticle[] }>(`${NEWSAPI_BASE}/top-headlines`, {
        params: {
          category,
          language: 'en',
          pageSize: 20,
          apiKey: NEWSAPI_KEY,
        },
        timeout: 10000,
      })

      const articles = response.data.articles
        .filter((a) => a.title && a.url && a.title !== '[Removed]')
        .map((a) => ({
          title: a.title.trim(),
          summary: a.description || '',
          fullContent: a.content || '',
          url: a.url,
          source: `NewsAPI - ${a.source.name}`,
          category: category.charAt(0).toUpperCase() + category.slice(1),
          image: a.urlToImage || undefined,
          publishedAt: a.publishedAt ? new Date(a.publishedAt) : undefined,
        }))

      return articles
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error)
      await log('NEWSAPI_ERROR', `Failed to fetch NewsAPI category: ${category}`, { error: msg })
      return []
    }
  })

  const results = await Promise.allSettled(fetchPromises)
  for (const result of results) {
    if (result.status === 'fulfilled') {
      allArticles.push(...result.value)
    }
  }

  await log('JOB_SUCCESS', 'NewsAPI fetch completed', { count: allArticles.length })
  return allArticles
}
