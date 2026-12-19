/**
 * Tests for createPreference - label parameter
 */

import { describe, it, expect, vi, beforeEach } from "vitest"

const mockCreate = vi.fn()

vi.mock("mercadopago", () => ({
  MercadoPagoConfig: vi.fn(),
  Preference: vi.fn().mockImplementation(function(this: { create: ReturnType<typeof vi.fn> }) { this.create = mockCreate }),
}))

describe("createPreference - label in metadata and title", () => {
  beforeEach(() => {
    mockCreate.mockReset()
    mockCreate.mockResolvedValue({ init_point: "http://mp.url", sandbox_init_point: "http://sb.url" })
    process.env.MERCADOPAGO_ACCESS_TOKEN = "test-token"
    process.env.MERCADOPAGO_SANDBOX = "true"
  })

  it("puts label in metadata.gift_label when label provided", async () => {
    const { createPreference } = await import("@/lib/mercadopago")
    await createPreference("guest-1", 50000, "Una aventura juntos")

    expect(mockCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        body: expect.objectContaining({
          metadata: expect.objectContaining({ gift_label: "Una aventura juntos" }),
        }),
      })
    )
  })

  it("puts label in items[0].title when label provided", async () => {
    const { createPreference } = await import("@/lib/mercadopago")
    await createPreference("guest-1", 50000, "Una aventura juntos")

    const callBody = mockCreate.mock.calls[0][0].body
    expect(callBody.items[0].title).toBe("Una aventura juntos")
  })

  it("uses default title when no label provided", async () => {
    const { createPreference } = await import("@/lib/mercadopago")
    await createPreference("guest-1", 50000)

    const callBody = mockCreate.mock.calls[0][0].body
    expect(callBody.items[0].title).toBe("Regalo de matrimonio")
    expect(callBody.metadata.gift_label).toBeUndefined()
    expect(callBody.metadata.payment_proof).toEqual(expect.any(String))
  })
})
