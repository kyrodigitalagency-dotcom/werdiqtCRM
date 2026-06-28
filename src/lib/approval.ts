import { prisma } from './prisma'
import { log } from './logger'
import { updateMemoryOnApprove, updateMemoryOnReject } from './ai-memory'

export async function approveSuggestedMarket(suggestedId: string): Promise<string> {
  const suggested = await prisma.suggestedMarket.findUnique({
    where: { id: suggestedId },
  })

  if (!suggested) throw new Error('Suggested market not found')
  if (suggested.status === 'APPROVED') throw new Error('Market already approved')

  // Create the final market
  const market = await prisma.market.create({
    data: {
      title: suggested.title,
      description: suggested.description,
      rules: suggested.resolutionCriteria || '',
      deadline: suggested.deadline,
      category: suggested.category,
      resolutionSource: suggested.resolutionSource,
      sourceMarketId: suggested.id,
      status: 'OPEN',
    },
  })

  // Mark suggested as approved
  await prisma.suggestedMarket.update({
    where: { id: suggestedId },
    data: { status: 'APPROVED' },
  })

  // Update AI memory
  await updateMemoryOnApprove(suggested.category, suggested.resolutionSource || '')

  await log('MARKET_APPROVED', `Market approved: ${suggested.title}`, {
    marketId: market.id,
    suggestedId,
  })

  return market.id
}

export async function rejectSuggestedMarket(suggestedId: string, reason?: string): Promise<void> {
  const suggested = await prisma.suggestedMarket.findUnique({
    where: { id: suggestedId },
  })

  if (!suggested) throw new Error('Suggested market not found')

  await prisma.suggestedMarket.update({
    where: { id: suggestedId },
    data: {
      status: 'REJECTED',
      rejectionReason: reason || 'Manually rejected',
    },
  })

  // Update AI memory
  await updateMemoryOnReject(suggested.category)

  await log('MARKET_REJECTED', `Market rejected: ${suggested.title}`, {
    suggestedId,
    reason,
  })
}

export async function editSuggestedMarket(
  suggestedId: string,
  updates: {
    title?: string
    description?: string
    deadline?: string
    resolutionSource?: string
    resolutionCriteria?: string
    category?: string
  }
): Promise<void> {
  await prisma.suggestedMarket.update({
    where: { id: suggestedId },
    data: {
      ...updates,
      deadline: updates.deadline ? new Date(updates.deadline) : undefined,
      status: 'EDITED',
    },
  })
}

export async function unrejectMarket(suggestedId: string): Promise<void> {
  await prisma.suggestedMarket.update({
    where: { id: suggestedId },
    data: {
      status: 'PENDING',
      rejectionReason: null,
    },
  })
}
