import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const page = parseInt(searchParams.get('page') || '1', 10)
    const limit = parseInt(searchParams.get('limit') || '20', 10)
    const search = searchParams.get('search') || ''
    const category = searchParams.get('category') || ''
    const skip = (page - 1) * limit

    const where: Record<string, unknown> = {}
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { category: { contains: search, mode: 'insensitive' } },
      ]
    }
    if (category) where.category = { contains: category, mode: 'insensitive' }

    const [markets, total] = await Promise.all([
      prisma.market.findMany({
        where,
        orderBy: { publishedAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.market.count({ where }),
    ])

    return NextResponse.json({ markets, total, page, limit })
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json()
    const { id, ...updates } = body

    const market = await prisma.market.update({
      where: { id },
      data: {
        ...updates,
        deadline: updates.deadline ? new Date(updates.deadline) : undefined,
        updatedAt: new Date(),
      },
    })

    return NextResponse.json({ market })
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 })
  }
}
