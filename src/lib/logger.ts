import { prisma } from './prisma'
import { LogType } from '@/types'

export async function log(type: LogType, message: string, metadata?: Record<string, unknown>) {
  try {
    await prisma.systemLog.create({
      data: {
        type,
        message,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        metadata: (metadata as any) ?? undefined,
      },
    })
  } catch {
    // Never let logging crash the app
    console.error('[Logger] Failed to write log:', message)
  }

  // Always echo to console with color coding
  const prefix = getPrefix(type)
  console.log(`${prefix} ${message}`, metadata ? JSON.stringify(metadata) : '')
}

function getPrefix(type: LogType): string {
  const prefixes: Record<LogType, string> = {
    RSS_ERROR: '🔴 [RSS]',
    NEWSAPI_ERROR: '🔴 [NEWSAPI]',
    AI_ERROR: '🔴 [AI]',
    DUPLICATE_DETECTED: '🟡 [DEDUP]',
    MARKET_PUBLISHED: '🟢 [MARKET]',
    JOB_SUCCESS: '🟢 [JOB]',
    JOB_FAILURE: '🔴 [JOB]',
    MARKET_APPROVED: '🟢 [APPROVE]',
    MARKET_REJECTED: '🟡 [REJECT]',
    INFO: '🔵 [INFO]',
  }
  return prefixes[type] ?? '[LOG]'
}
