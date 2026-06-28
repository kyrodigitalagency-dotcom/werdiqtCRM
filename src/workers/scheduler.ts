import cron from 'node-cron'
import { runPipeline } from '@/lib/pipeline'

let schedulerStarted = false

export function startScheduler() {
  if (schedulerStarted) return
  schedulerStarted = true

  const intervalMinutes = parseInt(process.env.POLL_INTERVAL_MINUTES || '60', 10)
  // Ensure it's between 1 and 59 if using */minute syntax, else if 60, just do every hour
  const cronExpression = intervalMinutes === 60 ? '0 * * * *' : `*/${intervalMinutes} * * * *`

  console.log(`\n🕐 Werdiqt Scheduler starting — polling every ${intervalMinutes} minute(s)`)
  console.log(`   Cron: ${cronExpression}\n`)

  // Run immediately on start
  setTimeout(async () => {
    console.log('[Scheduler] Running initial pipeline...')
    await runPipeline()
  }, 5000) // Wait 5s for DB to be ready

  // Then run on schedule
  cron.schedule(cronExpression, async () => {
    console.log(`[Scheduler] Running scheduled pipeline at ${new Date().toISOString()}`)
    await runPipeline()
  })
}
