import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { subDays, format, startOfDay } from 'date-fns'

export async function GET() {
  try {
    const today = startOfDay(new Date())
    const thirtyDaysAgo = subDays(today, 30)

    const [
      totalArticlesToday,
      marketsGeneratedToday,
      marketsApprovedToday,
      marketsRejectedToday,
      pendingApproval,
      allSuggestedWithConfidence,
    ] = await Promise.all([
      prisma.rawArticle.count({ where: { importedAt: { gte: today } } }),
      prisma.suggestedMarket.count({ where: { createdAt: { gte: today } } }),
      prisma.suggestedMarket.count({ where: { status: 'APPROVED', updatedAt: { gte: today } } }),
      prisma.suggestedMarket.count({ where: { status: 'REJECTED', updatedAt: { gte: today } } }),
      prisma.suggestedMarket.count({ where: { status: 'PENDING' } }),
      prisma.suggestedMarket.findMany({
        select: { confidence: true },
        where: { status: { not: 'REJECTED' } },
      }),
    ])

    const avgConfidence =
      allSuggestedWithConfidence.length > 0
        ? allSuggestedWithConfidence.reduce((sum: number, m: { confidence: number }) => sum + m.confidence, 0) /
          allSuggestedWithConfidence.length
        : 0

    // Articles per day
    const articlesRaw = await prisma.rawArticle.findMany({
      where: { importedAt: { gte: thirtyDaysAgo } },
      select: { importedAt: true },
    })

    const articlesByDay: Record<string, number> = {}
    for (const a of articlesRaw) {
      const day = format(a.importedAt, 'yyyy-MM-dd')
      articlesByDay[day] = (articlesByDay[day] || 0) + 1
    }

    // Markets per day
    const marketsRaw = await prisma.suggestedMarket.findMany({
      where: { createdAt: { gte: thirtyDaysAgo } },
      select: { createdAt: true, status: true },
    })

    const marketsByDay: Record<string, { generated: number; approved: number; rejected: number }> = {}
    for (const m of marketsRaw) {
      const day = format(m.createdAt, 'yyyy-MM-dd')
      if (!marketsByDay[day]) marketsByDay[day] = { generated: 0, approved: 0, rejected: 0 }
      marketsByDay[day].generated++
      if (m.status === 'APPROVED') marketsByDay[day].approved++
      if (m.status === 'REJECTED') marketsByDay[day].rejected++
    }

    // Category breakdown
    const categories = await prisma.suggestedMarket.groupBy({
      by: ['category'],
      _count: { category: true },
      orderBy: { _count: { category: 'desc' } },
      take: 10,
    })

    // Confidence distribution
    const allConfidences = allSuggestedWithConfidence.map((m: { confidence: number }) => m.confidence)
    const confidenceDist = [
      { range: '0-25', count: allConfidences.filter((c: number) => c < 25).length },
      { range: '25-50', count: allConfidences.filter((c: number) => c >= 25 && c < 50).length },
      { range: '50-75', count: allConfidences.filter((c: number) => c >= 50 && c < 75).length },
      { range: '75-90', count: allConfidences.filter((c: number) => c >= 75 && c < 90).length },
      { range: '90-100', count: allConfidences.filter((c: number) => c >= 90).length },
    ]

    const totalApproved = await prisma.suggestedMarket.count({ where: { status: 'APPROVED' } })
    const totalSuggested = await prisma.suggestedMarket.count()
    const approvalRate = totalSuggested > 0 ? (totalApproved / totalSuggested) * 100 : 0

    // Recent logs
    const recentLogs = await prisma.systemLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 20,
    })

    // Top categories from articles
    const topCategories = await prisma.rawArticle.groupBy({
      by: ['category'],
      _count: { category: true },
      where: { category: { not: null } },
      orderBy: { _count: { category: 'desc' } },
      take: 6,
    })

    return NextResponse.json({
      stats: {
        totalArticlesToday,
        marketsGeneratedToday,
        marketsApprovedToday,
        marketsRejectedToday,
        pendingApproval,
        avgConfidence: Math.round(avgConfidence),
        topCategories: topCategories.map((c: { category: string | null; _count: { category: number } }) => ({
          category: c.category || 'Unknown',
          count: c._count.category,
        })),
      },
      charts: {
        articlesPerDay: fillDays(articlesByDay, 30),
        marketsPerDay: fillMarketDays(marketsByDay, 30),
        categoryBreakdown: categories.map((c: { category: string; _count: { category: number } }) => ({
          category: c.category,
          count: c._count.category,
        })),
        confidenceDistribution: confidenceDist,
        approvalRate: Math.round(approvalRate),
      },
      recentLogs,
    })
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 })
  }
}

function fillDays(data: Record<string, number>, days: number) {
  const result = []
  for (let i = days - 1; i >= 0; i--) {
    const date = format(subDays(new Date(), i), 'yyyy-MM-dd')
    result.push({ date, count: data[date] || 0 })
  }
  return result
}

function fillMarketDays(data: Record<string, { generated: number; approved: number; rejected: number }>, days: number) {
  const result = []
  for (let i = days - 1; i >= 0; i--) {
    const date = format(subDays(new Date(), i), 'yyyy-MM-dd')
    result.push({ date, ...(data[date] || { generated: 0, approved: 0, rejected: 0 }) })
  }
  return result
}
