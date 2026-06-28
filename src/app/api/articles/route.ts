import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const page = parseInt(searchParams.get('page') || '1', 10)
    const limit = parseInt(searchParams.get('limit') || '20', 10)
    const search = searchParams.get('search') || ''
    const category = searchParams.get('category') || ''
    const source = searchParams.get('source') || ''
    const period = searchParams.get('period') || ''

    const skip = (page - 1) * limit

    const where: Record<string, unknown> = {}

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { summary: { contains: search, mode: 'insensitive' } },
        { source: { contains: search, mode: 'insensitive' } },
      ]
    }

    if (category) where.category = { contains: category, mode: 'insensitive' }
    if (source) where.source = { contains: source, mode: 'insensitive' }

    if (period === 'today') {
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      where.importedAt = { gte: today }
    } else if (period === 'week') {
      const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
      where.importedAt = { gte: weekAgo }
    }

    const [articles, total] = await Promise.all([
      prisma.rawArticle.findMany({
        where,
        include: {
          analysis: true,
          _count: { select: { suggestedMarkets: true } },
        },
        orderBy: { publishedAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.rawArticle.count({ where }),
    ])

    return NextResponse.json({ articles, total, page, limit })
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 })
  }
}
