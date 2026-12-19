import { NextRequest, NextResponse } from "next/server"
import { createPreference } from "@/lib/mercadopago"
import { getWeddingInfo, listAllGuests } from "@/lib/notion"
import { getGiftSoldCounts } from "@/lib/gift-options"

export async function POST(request: NextRequest) {
  const { guestId, amount, label, isCustom } = await request.json()

  if (!guestId || !amount || amount <= 0) {
    return NextResponse.json(
      { error: "guestId y amount (mayor a 0) son requeridos" },
      { status: 400 }
    )
  }

  // Stock validation
  try {
    const [wedding, guests] = await Promise.all([getWeddingInfo(), listAllGuests()])
    if (wedding) {
      const matches = wedding.montosRegalo.filter((o) =>
        o.amount === amount && (label === undefined || o.label === label)
      )
      const option = isCustom ? undefined : matches.length === 1 ? matches[0] : undefined
      if (!isCustom && label === undefined && matches.length > 1) {
        return NextResponse.json({ error: "gift_option_ambiguous" }, { status: 400 })
      }
      if (!isCustom && label !== undefined && !option) {
        return NextResponse.json({ error: "gift_option_invalid" }, { status: 400 })
      }
      if (option && option.stock !== undefined && option.stock > 0) {
        const soldCount = getGiftSoldCounts(wedding.montosRegalo, guests)[option.label] ?? 0
        if (soldCount >= option.stock) {
          return NextResponse.json({ error: "gift_sold_out" }, { status: 400 })
        }
      }
    }
  } catch {
    // If stock check fails, proceed (don't block payment)
  }

  try {
    const initPoint = await createPreference(guestId, amount, label as string | undefined)
    return NextResponse.json({ initPoint })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Error desconocido"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
