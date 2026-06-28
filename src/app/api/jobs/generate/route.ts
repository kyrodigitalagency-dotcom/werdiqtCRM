import { NextResponse } from 'next/server'
import { processUnanalysedArticles } from '@/lib/market-generator'

export async function POST() {
  try {
    const count = await processUnanalysedArticles()
    return NextResponse.json({ success: true, marketsGenerated: count })
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 })
  }
}
