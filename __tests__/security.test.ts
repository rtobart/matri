import { afterEach, describe, expect, it, vi } from "vitest"
import { createHmac } from "node:crypto"
import { createAdminSession, verifyAdminPassword, verifyAdminSession } from "@/lib/admin-session"
import { paymentProof, verifyPaymentProof, verifyWebhookSignature } from "@/lib/payment-validation"

afterEach(() => vi.unstubAllEnvs())

describe("admin sessions", () => {
  it("rejects forged, expired and unconfigured sessions", () => {
    vi.stubEnv("ADMIN_PASSWORD", "test-password")
    const token = createAdminSession(1000)!
    expect(verifyAdminPassword("test-password")).toBe(true)
    expect(verifyAdminSession(token, 1000)).toBe(true)
    expect(verifyAdminSession("authenticated", 1000)).toBe(false)
    expect(verifyAdminSession(token.slice(0, -1) + (token.endsWith("0") ? "1" : "0"), 1000)).toBe(false)
    expect(verifyAdminSession(token, 1000 + 8 * 60 * 60 * 1000)).toBe(false)
    vi.stubEnv("ADMIN_PASSWORD", "")
    expect(createAdminSession()).toBeNull()
    expect(verifyAdminSession(token, 1000)).toBe(false)
  })
})

describe("payment validation", () => {
  it("validates the Mercado Pago manifest and rejects missing signatures", () => {
    const hash = createHmac("sha256", "secret").update("id:123;request-id:req;ts:456;").digest("hex")
    expect(verifyWebhookSignature(`ts=456,v1=${hash}`, "req", "123", "secret")).toBe(true)
    expect(verifyWebhookSignature(null, "req", "123", "secret")).toBe(false)
    expect(verifyWebhookSignature(`ts=456,v1=${hash}`, "req", "124", "secret")).toBe(false)
  })

  it("binds the payment proof to the guest, amount and label", () => {
    vi.stubEnv("MERCADOPAGO_ACCESS_TOKEN", "test-token")
    const proof = paymentProof("guest", 20000, "Copas")
    expect(verifyPaymentProof(proof, "guest", 20000, "Copas")).toBe(true)
    expect(verifyPaymentProof(proof, "guest", 50000, "Copas")).toBe(false)
    expect(verifyPaymentProof(proof, "other", 20000, "Copas")).toBe(false)
  })
})
