import { NextRequest, NextResponse } from "next/server"
import { createPreference } from "@/lib/mercadopago"
import { getWeddingInfo, listAllGuests } from "@/lib/notion"

export async function POST(request: NextRequest) {
  const { guestId, amount, label } = await request.json()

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
      const option = wedding.montosRegalo.find((o) => o.amount === amount)
      if (option && option.stock !== undefined && option.stock > 0) {
        const soldCount = guests.filter((g) => g.gift === amount).length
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
