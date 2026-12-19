import { NextRequest, NextResponse } from "next/server"
import { getWeddingInfo, updateWeddingGiftOptions, listAllGuests } from "@/lib/notion"
import type { GiftOption } from "@/types/guest"
import { getGiftSoldCounts } from "@/lib/gift-options"

export async function GET() {
  const [wedding, guests] = await Promise.all([getWeddingInfo(), listAllGuests()])
  if (!wedding) {
    return NextResponse.json({ error: "Wedding info not found" }, { status: 404 })
  }

  const soldCounts = getGiftSoldCounts(wedding.montosRegalo, guests)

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
