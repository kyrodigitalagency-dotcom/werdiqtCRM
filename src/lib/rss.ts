import Parser from 'rss-parser'
import { NormalizedArticle, RSSFeedConfig, RSS_FEEDS } from '@/types'
import { log } from './logger'

type CustomItem = {
  mediaContent?: { $?: { url?: string } }
  mediaThumbnail?: { $?: { url?: string } }
  contentEncoded?: string
}

const parser = new Parser<Record<string, unknown>, CustomItem>({
  customFields: {
    item: [
      ['media:content', 'mediaContent'],
      ['media:thumbnail', 'mediaThumbnail'],
      ['content:encoded', 'contentEncoded'],
    ],
  },
})

export async function fetchRSSFeed(feed: RSSFeedConfig): Promise<NormalizedArticle[]> {
  try {
    const result = await parser.parseURL(feed.url)
    const articles: NormalizedArticle[] = []

    for (const item of result.items) {
      if (!item.title || !item.link) continue

      const image =
        item.mediaContent?.$?.url ||
        item.mediaThumbnail?.$?.url ||
        extractFirstImage(item.contentEncoded || null) ||
        null

      articles.push({
        title: item.title.trim(),
        summary: item.contentSnippet || item.summary || '',
        fullContent: item.contentEncoded || item.content || '',
        url: item.link,
        source: feed.name,
        category: feed.category,
        image: image ?? undefined,
        publishedAt: item.pubDate ? new Date(item.pubDate) : undefined,
      })
    }

    await log('JOB_SUCCESS', `RSS feed fetched: ${feed.name}`, { count: articles.length })
    return articles
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error)
    await log('RSS_ERROR', `Failed to fetch RSS feed: ${feed.name}`, { url: feed.url, error: msg })
    return []
  }
}

export async function fetchAllRSSFeeds(): Promise<NormalizedArticle[]> {
  const results = await Promise.allSettled(RSS_FEEDS.map(feed => fetchRSSFeed(feed)))
  const articles: NormalizedArticle[] = []

  for (const result of results) {
    if (result.status === 'fulfilled') {
      articles.push(...result.value)
    }
  }

  return articles
}

function extractFirstImage(html: string | null): string | null {
  if (!html) return null
  const match = html.match(/<img[^>]+src=["']([^"']+)["']/)
  return match ? match[1] : null
}
