import { NextRequest, NextResponse } from 'next/server'
import { processArticleForMarkets } from '@/lib/market-generator'

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const count = await processArticleForMarkets(id)
    return NextResponse.json({ success: true, marketsGenerated: count })
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 })
  }
}
