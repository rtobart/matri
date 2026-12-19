import { createHmac, timingSafeEqual } from "node:crypto"

function equalHex(actual: string, expected: string): boolean {
  return /^[a-f0-9]{64}$/i.test(actual) &&
    timingSafeEqual(Buffer.from(actual, "hex"), Buffer.from(expected, "hex"))
}

export function verifyWebhookSignature(
  signature: string | null, requestId: string | null, paymentId: string, secret: string
): boolean {
  if (!signature || !paymentId) return false
  const parts = Object.fromEntries(signature.split(",").map((part) => {
    const index = part.indexOf("=")
    return [part.slice(0, index).trim(), part.slice(index + 1).trim()]
  }))
  if (!/^\d+$/.test(parts.ts ?? "") || !parts.v1) return false
  const id = paymentId.toLowerCase()
  const manifest = `id:${id};` + (requestId ? `request-id:${requestId};` : "") + `ts:${parts.ts};`
  const expected = createHmac("sha256", secret).update(manifest).digest("hex")
  return equalHex(parts.v1, expected)
}

// Bind new preferences to this application even when webhook signing is not configured.
export function paymentProof(guestId: string, amount: number, label?: string): string | null {
  const token = process.env.MERCADOPAGO_ACCESS_TOKEN
  if (!token) return null
  return createHmac("sha256", token)
    .update(JSON.stringify(["matri-payment", guestId, amount, label ?? null])).digest("hex")
}

export function verifyPaymentProof(proof: unknown, guestId: string, amount: number, label?: string): boolean {
  const expected = paymentProof(guestId, amount, label)
  return typeof proof === "string" && expected !== null && equalHex(proof, expected)
}
