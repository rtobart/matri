import { NextRequest, NextResponse } from "next/server"
import { getWeddingInfo, updateWeddingGiftOptions, listAllGuests } from "@/lib/notion"
import type { GiftOption } from "@/types/guest"

export async function GET() {
  const [wedding, guests] = await Promise.all([getWeddingInfo(), listAllGuests()])
  if (!wedding) {
    return NextResponse.json({ error: "Wedding info not found" }, { status: 404 })
  }

  // Build soldCounts: { [label or amount]: count }
  const soldCounts: Record<string, number> = {}
  for (const guest of guests) {
    if (guest.gift != null) {
      const key = guest.giftLabel ?? String(guest.gift)
      soldCounts[key] = (soldCounts[key] ?? 0) + 1
    }
  }

  return NextResponse.json({ options: wedding.montosRegalo, soldCounts })
}

export async function PUT(request: NextRequest) {
  const body = await request.json()
  if (!body.options || !Array.isArray(body.options)) {
    return NextResponse.json({ error: "options array is required" }, { status: 400 })
  }
  const options: GiftOption[] = body.options
  await updateWeddingGiftOptions(options)
  return NextResponse.json({ ok: true })
}
