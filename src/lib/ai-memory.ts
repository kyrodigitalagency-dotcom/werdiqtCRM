import { prisma } from './prisma'
import { log } from './logger'

/**
 * AI Memory System — learns from approve/reject patterns
 * and generates a feedback string for the AI prompt.
 */

export async function updateMemoryOnApprove(category: string, resolutionSource: string) {
  try {
    await prisma.aIMemory.upsert({
      where: { category },
      create: {
        category,
        approvedCount: 1,
        preferredSources: [resolutionSource].filter(Boolean),
      },
      update: {
        approvedCount: { increment: 1 },
      },
    })
  } catch (error) {
    await log('AI_ERROR', 'Failed to update AI memory on approve', { error: String(error) })
  }
}

export async function updateMemoryOnReject(category: string) {
  try {
    await prisma.aIMemory.upsert({
      where: { category },
      create: {
        category,
        rejectedCount: 1,
      },
      update: {
        rejectedCount: { increment: 1 },
      },
    })
  } catch (error) {
    await log('AI_ERROR', 'Failed to update AI memory on reject', { error: String(error) })
  }
}

export async function generateMemoryContext(): Promise<string> {
  try {
    const memories = await prisma.aIMemory.findMany({ orderBy: { updatedAt: 'desc' } })

    if (memories.length === 0) return ''

    const approved = memories
      .filter((m: { approvedCount: number; rejectedCount: number }) => m.approvedCount > m.rejectedCount)
      .map((m: { category: string }) => m.category)

    const rejected = memories
      .filter((m: { approvedCount: number; rejectedCount: number }) => m.rejectedCount > m.approvedCount)
      .map((m: { category: string }) => m.category)

    const preferredSources = [...new Set(memories.flatMap((m: { preferredSources: string[] }) => m.preferredSources))]

    let context = '\n\n--- EDITOR PREFERENCE MEMORY ---\n'

    if (approved.length > 0) {
      context += `The editor frequently approves markets in these categories: ${approved.join(', ')}. Prioritize these.\n`
    }
    if (rejected.length > 0) {
      context += `The editor frequently rejects markets in these categories: ${rejected.join(', ')}. Avoid generating these unless the event is exceptionally significant.\n`
    }
    if (preferredSources.length > 0) {
      context += `Preferred resolution sources: ${preferredSources.slice(0, 8).join(', ')}.\n`
    }

    return context
  } catch {
    return ''
  }
}
