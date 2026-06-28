import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const deletedMarkets = await prisma.suggestedMarket.deleteMany({});
    const deletedAnalysis = await prisma.aIArticleAnalysis.deleteMany({});

    return NextResponse.json({ success: true, deletedMarkets: deletedMarkets.count, deletedAnalysis: deletedAnalysis.count });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
