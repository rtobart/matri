import { NextRequest, NextResponse } from "next/server"
import { createPreference } from "@/lib/mercadopago"
import { getGuest, getWeddingInfo, listAllGuests } from "@/lib/notion"
import { DEFAULT_GIFT_OPTIONS, getGiftSoldCounts } from "@/lib/gift-options"

export async function POST(request: NextRequest) {
  let body
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 })
  }
  const { guestId, amount, label, isCustom } = body ?? {}

  if (typeof guestId !== "string" || !guestId || typeof amount !== "number" ||
      !Number.isSafeInteger(amount) || amount <= 0 ||
      (label !== undefined && (typeof label !== "string" || label.length > 200)) ||
      (isCustom !== undefined && typeof isCustom !== "boolean")) {
    return NextResponse.json(
      { error: "guestId y amount (mayor a 0) son requeridos" },
      { status: 400 }
    )
  }

  try {
    if (!(await getGuest(guestId))) {
      return NextResponse.json({ error: "Invitación no encontrada" }, { status: 404 })
    }
    const [wedding, guests] = await Promise.all([getWeddingInfo(), listAllGuests()])
    if (!wedding) return NextResponse.json({ error: "Lista de regalos no disponible" }, { status: 503 })
    const options = wedding.montosRegalo.length ? wedding.montosRegalo : DEFAULT_GIFT_OPTIONS
    const matches = options.filter((o) =>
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
      const soldCount = getGiftSoldCounts(options, guests)[option.label] ?? 0
      if (soldCount >= option.stock) {
        return NextResponse.json({ error: "gift_sold_out" }, { status: 400 })
      }
    }
  } catch {
    return NextResponse.json({ error: "No se pudo verificar la disponibilidad" }, { status: 503 })
  }

  try {
    const initPoint = await createPreference(guestId, amount, isCustom ? undefined : label as string | undefined)
    return NextResponse.json({ initPoint })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Error desconocido"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
