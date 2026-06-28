import { NextResponse } from 'next/server'
import { runPipeline } from '@/lib/pipeline'

export async function POST() {
  try {
    const result = await runPipeline()
    return NextResponse.json(result)
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 })
  }
}

export async function GET() {
  return NextResponse.json({ message: 'POST to this endpoint to trigger the pipeline' })
}
