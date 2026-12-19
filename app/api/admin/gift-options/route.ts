import { NextRequest, NextResponse } from "next/server"
import { getWeddingInfo, updateWeddingGiftOptions, listAllGuests } from "@/lib/notion"
import type { GiftOption } from "@/types/guest"
import { CUSTOM_GIFT_LABEL, getGiftSoldCounts } from "@/lib/gift-options"
import { cookies } from "next/headers"
import { verifyAdminSession } from "@/lib/admin-session"

async function authorized() {
  return verifyAdminSession((await cookies()).get("admin_token")?.value)
}

export async function GET() {
  if (!(await authorized())) return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  const [wedding, guests] = await Promise.all([getWeddingInfo(), listAllGuests()])
  if (!wedding) {
    return NextResponse.json({ error: "Wedding info not found" }, { status: 404 })
  }

  const soldCounts = getGiftSoldCounts(wedding.montosRegalo, guests)

  return NextResponse.json({ options: wedding.montosRegalo, soldCounts })
}

export async function PUT(request: NextRequest) {
  if (!(await authorized())) return NextResponse.json({ error: "No autorizado" }, { status: 401 })
  let body
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 })
  }
  if (!body || !Array.isArray(body.options)) {
    return NextResponse.json({ error: "options array is required" }, { status: 400 })
  }
  const labels = new Set<string>()
  for (const option of body.options) {
    if (!option || !Number.isSafeInteger(option.amount) || option.amount <= 0 ||
        typeof option.label !== "string" || !option.label.trim() ||
        option.label !== option.label.trim() || option.label === CUSTOM_GIFT_LABEL ||
        /[;"“”‘’]/u.test(option.label) || labels.has(option.label) ||
        (option.stock !== undefined && (!Number.isSafeInteger(option.stock) || option.stock <= 0))) {
      return NextResponse.json({ error: "Opciones de regalo inválidas o etiquetas repetidas" }, { status: 400 })
    }
    labels.add(option.label)
  }
  const options: GiftOption[] = body.options
  await updateWeddingGiftOptions(options)
  return NextResponse.json({ ok: true })
}
