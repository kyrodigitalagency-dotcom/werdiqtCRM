import { fetchAllRSSFeeds } from '@/lib/rss'
import { fetchNewsAPI } from '@/lib/newsapi'
import { deduplicateArticles, saveArticles } from '@/lib/dedup'
import { processUnanalysedArticles } from '@/lib/market-generator'
import { log } from '@/lib/logger'
import { PipelineJobResult } from '@/types'

let isRunning = false

export async function runPipeline(): Promise<PipelineJobResult> {
  if (isRunning) {
    return {
      success: false,
      articlesIngested: 0,
      duplicatesSkipped: 0,
      marketsGenerated: 0,
      marketsRejected: 0,
      errors: ['Pipeline already running'],
    }
  }

  isRunning = true
  const errors: string[] = []
  let articlesIngested = 0
  let duplicatesSkipped = 0
  let marketsGenerated = 0

  try {
    await log('INFO', '🚀 Starting ingestion pipeline')

    // Step 1: Fetch from all sources in parallel
    const [rssArticles, newsApiArticles] = await Promise.allSettled([
      fetchAllRSSFeeds(),
      fetchNewsAPI(),
    ]).then((results) => [
      results[0].status === 'fulfilled' ? results[0].value : [],
      results[1].status === 'fulfilled' ? results[1].value : [],
    ] as const)

    const allArticles = [...rssArticles, ...newsApiArticles]
    await log('INFO', `Fetched ${allArticles.length} raw articles from all sources`)

    // Step 2: Deduplicate
    const uniqueArticles = await deduplicateArticles(allArticles)
    duplicatesSkipped = allArticles.length - uniqueArticles.length

    await log('INFO', `Deduplication: ${uniqueArticles.length} new, ${duplicatesSkipped} duplicates skipped`)

    // Step 3: Save to DB
    if (uniqueArticles.length > 0) {
      const savedIds = await saveArticles(uniqueArticles)
      articlesIngested = savedIds.length
      await log('JOB_SUCCESS', `Saved ${articlesIngested} new articles to database`)
    }

    // Step 4: Process unanalysed articles through AI
    marketsGenerated = await processUnanalysedArticles()
    await log('JOB_SUCCESS', `AI pipeline: ${marketsGenerated} markets generated`)

    await log('JOB_SUCCESS', '✅ Pipeline complete', {
      articlesIngested,
      duplicatesSkipped,
      marketsGenerated,
    })

    return {
      success: true,
      articlesIngested,
      duplicatesSkipped,
      marketsGenerated,
      marketsRejected: 0,
      errors,
    }
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error)
    errors.push(msg)
    await log('JOB_FAILURE', `Pipeline failed: ${msg}`)

    return {
      success: false,
      articlesIngested,
      duplicatesSkipped,
      marketsGenerated,
      marketsRejected: 0,
      errors,
    }
  } finally {
    isRunning = false
  }
}
