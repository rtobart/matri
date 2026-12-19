import { NextRequest, NextResponse } from "next/server"
import { MercadoPagoConfig, Payment } from "mercadopago"
import { getGuest, updateGuestGift } from "@/lib/notion"
import { verifyPaymentProof, verifyWebhookSignature } from "@/lib/payment-validation"
import { CUSTOM_GIFT_LABEL } from "@/lib/gift-options"

export async function POST(request: NextRequest) {
  let body
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 })
  }

  const bodyId = body?.data?.id == null ? "" : String(body.data.id)
  const queryId = new URL(request.url).searchParams.get("data.id") ?? ""
  if (!/^\d+$/.test(bodyId) || (queryId && queryId !== bodyId)) {
    return NextResponse.json({ error: "Pago inválido" }, { status: 400 })
  }

  const secret = process.env.MERCADOPAGO_WEBHOOK_SECRET
  if (secret && (!queryId || !verifyWebhookSignature(
    request.headers.get("x-signature"), request.headers.get("x-request-id"), queryId, secret
  ))) {
    return NextResponse.json({ error: "Firma inválida" }, { status: 401 })
  }

  const token = process.env.MERCADOPAGO_ACCESS_TOKEN
  if (!token) return NextResponse.json({ error: "Pagos no configurados" }, { status: 500 })

  try {
    const payment = await new Payment(new MercadoPagoConfig({ accessToken: token })).get({ id: bodyId })
    if (payment.status === "approved") {
      const guestId = payment.external_reference
      const amount = payment.transaction_amount
      const rawLabel = payment.metadata?.gift_label
      const label = typeof rawLabel === "string" ? rawLabel : undefined
      const proof = payment.metadata?.payment_proof
      if (!guestId || !amount || payment.currency_id !== "CLP" ||
          ((!secret || proof) && !verifyPaymentProof(proof, guestId, amount, label))) {
        return NextResponse.json({ error: "Pago no reconocido" }, { status: 400 })
      }
      const guest = await getGuest(guestId)
      if (!guest) return NextResponse.json({ error: "Invitación no encontrada" }, { status: 404 })
      await updateGuestGift(guest.id, amount, label ?? (proof ? CUSTOM_GIFT_LABEL : undefined))
    }
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("[webhook] Error:", error)
    return NextResponse.json({ error: "Error al procesar el webhook" }, { status: 500 })
  }
}
