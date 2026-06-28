import { NextRequest, NextResponse } from 'next/server'
import { approveSuggestedMarket, rejectSuggestedMarket, editSuggestedMarket, unrejectMarket } from '@/lib/approval'

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await req.json()
    const { action, reason, updates } = body as {
      action: 'approve' | 'reject' | 'edit' | 'unreject'
      reason?: string
      updates?: Record<string, string>
    }

    switch (action) {
      case 'approve': {
        const marketId = await approveSuggestedMarket(id)
        return NextResponse.json({ success: true, marketId })
      }
      case 'reject':
        await rejectSuggestedMarket(id, reason)
        return NextResponse.json({ success: true })
      case 'edit':
        await editSuggestedMarket(id, updates || {})
        return NextResponse.json({ success: true })
      case 'unreject':
        await unrejectMarket(id)
        return NextResponse.json({ success: true })
      default:
        return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
    }
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 })
  }
}
