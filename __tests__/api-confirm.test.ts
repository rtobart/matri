/**
 * Tests for PUT /api/confirm – confirmedGuests is total (guest + companions).
 */

import { describe, it, expect, vi } from "vitest"

vi.mock("@/lib/notion", () => ({
  updateGuest: vi.fn().mockResolvedValue(undefined),
}))

import { updateGuest } from "@/lib/notion"
import { PUT } from "@/app/api/confirm/route"

const mockUpdateGuest = vi.mocked(updateGuest)

function makeRequest(body: unknown) {
  return new Request("http://localhost/api/confirm", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }) as unknown as import("next/server").NextRequest
}

describe("PUT /api/confirm – confirmedGuests total calculation", () => {
  it("stores confirmedGuests=1 when confirmedCompanionNames is empty (no companions)", async () => {
    await PUT(makeRequest({
      guestId: "guest-1",
      status: "Confirmado",
      confirmedCompanionNames: [],
    }))
    expect(mockUpdateGuest).toHaveBeenCalledWith(
      "guest-1",
      expect.objectContaining({ confirmedGuests: 1 })
    )
  })

  it("stores confirmedGuests=3 when confirmedCompanionNames has 2 companions", async () => {
    await PUT(makeRequest({
      guestId: "guest-2",
      status: "Confirmado",
      confirmedCompanionNames: ["Ana", "Luis"],
    }))
    expect(mockUpdateGuest).toHaveBeenCalledWith(
      "guest-2",
      expect.objectContaining({ confirmedGuests: 3 })
    )
  })
})
