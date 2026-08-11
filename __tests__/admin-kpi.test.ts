/**
 * Tests for KPI calculations in admin page.
 * confirmedGuests in DB already includes the main guest (+1),
 * so the reduce should NOT add +1 again.
 */

import { describe, it, expect } from "vitest"
import { calcConfirmedPeople } from "@/lib/adminKpi"
import type { GuestData } from "@/types/guest"

function makeGuest(overrides: Partial<GuestData> = {}): GuestData {
  return {
    id: "g1",
    name: "Test",
    email: null,
    phone: null,
    status: "Confirmado",
    maxGuests: 0,
    confirmedGuests: 1,
    companionNames: [],
    confirmedCompanionNames: [],
    dietaryRestrictions: [],
    gift: null,
    giftLabel: null,
    responsable: null,
    ...overrides,
  }
}

describe("calcConfirmedPeople", () => {
  it("returns 0 for empty list", () => {
    expect(calcConfirmedPeople([])).toBe(0)
  })

  it("returns confirmedGuests directly without adding +1 (main guest already included)", () => {
    // A single guest who confirmed with 1 person total (just themselves)
    const guests = [makeGuest({ confirmedGuests: 1 })]
    expect(calcConfirmedPeople(guests)).toBe(1)
  })

  it("sums confirmedGuests across multiple confirmed guests", () => {
    const guests = [
      makeGuest({ confirmedGuests: 2 }), // guest + 1 companion
      makeGuest({ id: "g2", confirmedGuests: 3 }), // guest + 2 companions
    ]
    expect(calcConfirmedPeople(guests)).toBe(5)
  })

  it("treats null confirmedGuests as 0", () => {
    const guests = [makeGuest({ confirmedGuests: null })]
    expect(calcConfirmedPeople(guests)).toBe(0)
  })
})
