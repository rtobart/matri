import { describe, it, expect, vi, beforeEach } from "vitest"

vi.mock("@/lib/notion", () => ({
  getGuest: vi.fn(),
  updateGuest: vi.fn().mockResolvedValue(undefined),
}))

import { getGuest, updateGuest } from "@/lib/notion"
import { PUT } from "@/app/api/confirm/route"

function request(body: unknown) {
  return new Request("http://localhost/api/confirm", {
    method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  }) as unknown as import("next/server").NextRequest
}

describe("PUT /api/confirm", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(getGuest).mockResolvedValue({
      id: "guest-1", name: "Ana", email: null, phone: null, status: "Pendiente",
      maxGuests: 2, confirmedGuests: null, companionNames: ["Luis", "Eva"],
      confirmedCompanionNames: [], dietaryRestrictions: [], gift: null, giftLabel: null, responsable: null,
    })
  })

  it("counts selected people once, including the principal guest", async () => {
    const response = await PUT(request({
      guestId: "guest-1", status: "Confirmado", confirmedCompanionNames: ["Ana", "Luis"],
    }))
    expect(response.status).toBe(200)
    expect(updateGuest).toHaveBeenCalledWith("guest-1", {
      status: "Confirmado", confirmedGuests: 2, confirmedCompanionNames: ["Ana", "Luis"],
    })
  })

  it("saves restrictions without changing attendance", async () => {
    await PUT(request({ guestId: "guest-1", dietaryRestrictions: ["Sin gluten"] }))
    expect(updateGuest).toHaveBeenCalledWith("guest-1", { dietaryRestrictions: ["Sin gluten"] })
  })

  it("clears attendance on decline", async () => {
    await PUT(request({ guestId: "guest-1", status: "Declinado" }))
    expect(updateGuest).toHaveBeenCalledWith("guest-1", {
      status: "Declinado", confirmedGuests: 0, confirmedCompanionNames: [],
    })
  })

  it("rejects unknown invitations and unauthorized companions", async () => {
    const invalid = await PUT(request({
      guestId: "guest-1", status: "Confirmado", confirmedCompanionNames: ["Desconocido"],
    }))
    expect(invalid.status).toBe(400)
    vi.mocked(getGuest).mockResolvedValueOnce(null)
    expect((await PUT(request({ guestId: "unknown", status: "Declinado" }))).status).toBe(404)
    expect(updateGuest).not.toHaveBeenCalled()
  })
})
