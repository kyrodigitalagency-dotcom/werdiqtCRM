import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const page = parseInt(searchParams.get('page') || '1', 10)
    const limit = parseInt(searchParams.get('limit') || '20', 10)
    const search = searchParams.get('search') || ''
    const category = searchParams.get('category') || ''
    const status = searchParams.get('status') || ''
    const period = searchParams.get('period') || ''
    const minConfidence = parseFloat(searchParams.get('minConfidence') || '0')

    const skip = (page - 1) * limit

    const where: Record<string, unknown> = {}

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { resolutionSource: { contains: search, mode: 'insensitive' } },
      ]
    }

    if (category) where.category = { contains: category, mode: 'insensitive' }
    if (status) where.status = status
    if (minConfidence > 0) where.confidence = { gte: minConfidence }

    if (period === 'today') {
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      where.createdAt = { gte: today }
    } else if (period === 'week') {
      const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
      where.createdAt = { gte: weekAgo }
    }

    const [markets, total] = await Promise.all([
      prisma.suggestedMarket.findMany({
        where,
        include: {
          article: {
            select: { title: true, source: true, url: true, image: true },
          },
        },
        orderBy: [{ confidence: 'desc' }, { createdAt: 'desc' }],
        skip,
        take: limit,
      }),
      prisma.suggestedMarket.count({ where }),
    ])

    return NextResponse.json({ markets, total, page, limit })
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 })
  }
}
