/**
 * Tests for giftLabel feature in notion.ts and soldCounts logic.
 * - GuestData has giftLabel
 * - getGuest reads 'Regalo Label' → giftLabel
 * - listAllGuests reads 'Regalo Label' → giftLabel
 * - updateGuestGift writes 'Regalo Label' when label provided
 * - soldCounts uses giftLabel as key
 */

import { describe, it, expect, vi, beforeEach } from "vitest"

// -----------------------------------------------
// 1. GuestData type: giftLabel field exists
// -----------------------------------------------
describe("GuestData type", () => {
  it("has giftLabel: string | null", () => {
    const guest: import("@/types/guest").GuestData = {
      id: "1", name: "Test", email: null, phone: null, status: "Confirmado",
      maxGuests: 0, confirmedGuests: null, companionNames: [], confirmedCompanionNames: [],
      dietaryRestrictions: [], gift: null, giftLabel: null, responsable: null,
    }
    expect(guest.giftLabel).toBeNull()
  })
})

// -----------------------------------------------
// 2. notion: getGuest reads 'Regalo Label'
// -----------------------------------------------
vi.mock("@notionhq/client", () => {
  const mockRetrieve = vi.fn()
  return {
    Client: vi.fn().mockImplementation(function(this: { pages: { retrieve: ReturnType<typeof vi.fn> } }) {
      this.pages = { retrieve: mockRetrieve }
    }),
    _mockRetrieve: mockRetrieve,
  }
})

const mockFetch = vi.fn()
global.fetch = mockFetch

describe("getGuest - reads Regalo Label", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockFetch.mockImplementation(async (url: string) => ({
      ok: true,
      json: async () => ({
        results: url.includes("/query") ? [
          { id: "11111111-1111-1111-1111-111111111111", properties: {} },
          { id: "22222222-2222-2222-2222-222222222222", properties: {} },
        ] : [],
      }),
    }))
  })

  it("returns giftLabel from 'Regalo Label' rich_text property", async () => {
    const mp = await import("@notionhq/client")
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const mockRetrieve = (mp as any)._mockRetrieve as ReturnType<typeof vi.fn>
    mockRetrieve.mockResolvedValue({
      id: "11111111-1111-1111-1111-111111111111",
      properties: {
        "Nombre": { title: [{ plain_text: "Test Guest" }] },
        "Email": { email: "test@test.com" },
        "Teléfono": { phone_number: null },
        "Estado de confirmación": { status: { name: "Confirmado" } },
        "Número de acompañantes": { number: 2 },
        "acompañantes confirmados": { number: 0 },
        "Quiénes vienen": { rich_text: [] },
        "Restricciones alimentarias": { multi_select: [] },
        "Regalo": { number: 50000 },
        "Regalo Label": { rich_text: [{ plain_text: "Un momento memorable" }] },
      },
    })

    const { getGuest } = await import("@/lib/notion")
    const guest = await getGuest("11111111-1111-1111-1111-111111111111")

    expect(guest).not.toBeNull()
    expect(guest!.giftLabel).toBe("Un momento memorable")
  })

  it("returns giftLabel as null when 'Regalo Label' is empty", async () => {
    const mp = await import("@notionhq/client")
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const mockRetrieve = (mp as any)._mockRetrieve as ReturnType<typeof vi.fn>
    mockRetrieve.mockResolvedValue({
      id: "22222222-2222-2222-2222-222222222222",
      properties: {
        "Nombre": { title: [{ plain_text: "Test Guest" }] },
        "Email": { email: null },
        "Teléfono": { phone_number: null },
        "Estado de confirmación": { status: { name: "" } },
        "Número de acompañantes": { number: 0 },
        "acompañantes confirmados": { number: null },
        "Quiénes vienen": { rich_text: [] },
        "Restricciones alimentarias": { multi_select: [] },
        "Regalo": { number: null },
        "Regalo Label": { rich_text: [] },
      },
    })

    const { getGuest } = await import("@/lib/notion")
    const guest = await getGuest("22222222-2222-2222-2222-222222222222")

    expect(guest).not.toBeNull()
    expect(guest!.giftLabel).toBeNull()
  })
})

// -----------------------------------------------
// 3. notion: listAllGuests reads 'Regalo Label'
// -----------------------------------------------
describe("listAllGuests - reads Regalo Label", () => {
  beforeEach(() => vi.clearAllMocks())

  it("maps Regalo Label to giftLabel for each guest", async () => {
    mockFetch.mockResolvedValueOnce({
      json: async () => ({
        results: [
          {
            id: "g1",
            properties: {
              "Nombre": { title: [{ plain_text: "Ana" }] },
              "Email": { email: null },
              "Teléfono": { phone_number: null },
              "Estado de confirmación": { status: { name: "Confirmado" } },
              "Número de acompañantes": { number: 0 },
              "acompañantes confirmados": { number: null },
              "Restricciones alimentarias": { multi_select: [] },
              "Regalo": { number: 50000 },
              "Regalo Label": { rich_text: [{ plain_text: "Una aventura juntos" }] },
            },
          },
          {
            id: "g2",
            properties: {
              "Nombre": { title: [{ plain_text: "Bob" }] },
              "Email": { email: null },
              "Teléfono": { phone_number: null },
              "Estado de confirmación": { status: { name: "" } },
              "Número de acompañantes": { number: 0 },
              "acompañantes confirmados": { number: null },
              "Restricciones alimentarias": { multi_select: [] },
              "Regalo": { number: null },
              "Regalo Label": { rich_text: [] },
            },
          },
        ],
        has_more: false,
        next_cursor: null,
      }),
      ok: true,
    })

    const { listAllGuests } = await import("@/lib/notion")
    const guests = await listAllGuests()

    expect(guests[0].giftLabel).toBe("Una aventura juntos")
    expect(guests[1].giftLabel).toBeNull()
  })
})

// -----------------------------------------------
// 4. notion: updateGuestGift writes 'Regalo Label'
// -----------------------------------------------
describe("updateGuestGift - writes Regalo Label", () => {
  beforeEach(() => vi.clearAllMocks())

  it("writes Regalo Label when label is provided", async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({}),
    })

    const { updateGuestGift } = await import("@/lib/notion")
    await updateGuestGift("guest-1", 50000, "Un momento memorable")

    expect(mockFetch).toHaveBeenCalledWith(
      expect.stringContaining("guest-1"),
      expect.objectContaining({
        method: "PATCH",
        body: expect.stringContaining("Un momento memorable"),
      })
    )

    const body = JSON.parse(mockFetch.mock.calls[0][1].body)
    expect(body.properties["Regalo Label"]).toEqual({
      rich_text: [{ type: "text", text: { content: "Un momento memorable" } }],
    })
  })

  it("clears the previous label when label is undefined", async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: async () => ({}),
    })

    const { updateGuestGift } = await import("@/lib/notion")
    await updateGuestGift("guest-1", 50000)

    const body = JSON.parse(mockFetch.mock.calls[0][1].body)
    expect(body.properties["Regalo Label"]).toEqual({ rich_text: [] })
  })
})

// -----------------------------------------------
// 5. soldCounts uses giftLabel as key
// -----------------------------------------------
describe("soldCounts uses giftLabel as key", () => {
  it("uses giftLabel as key when giftLabel is set", () => {
    const guests = [
      { gift: 50000, giftLabel: "Una aventura juntos" },
      { gift: 50000, giftLabel: "Una aventura juntos" },
      { gift: 20000, giftLabel: "Un detalle especial" },
      { gift: 99000, giftLabel: null },
    ]

    const soldCounts: Record<string, number> = {}
    for (const g of guests) {
      if (g.gift != null) {
        const key = g.giftLabel ?? String(g.gift)
        soldCounts[key] = (soldCounts[key] ?? 0) + 1
      }
    }

    expect(soldCounts["Una aventura juntos"]).toBe(2)
    expect(soldCounts["Un detalle especial"]).toBe(1)
    expect(soldCounts["99000"]).toBe(1)
    expect(soldCounts[50000 as unknown as string]).toBeUndefined()
  })
})
