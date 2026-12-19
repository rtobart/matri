/**
 * Tests for POST /api/gift – stock validation.
 */

import { describe, it, expect, vi, beforeEach } from "vitest"

vi.mock("@/lib/mercadopago", () => ({
  createPreference: vi.fn(),
}))

vi.mock("@/lib/notion", () => ({
  getGuest: vi.fn(async (id: string) => ({ id })),
  getWeddingInfo: vi.fn(),
  listAllGuests: vi.fn(),
}))

import { createPreference } from "@/lib/mercadopago"
import { getWeddingInfo, listAllGuests } from "@/lib/notion"
import { POST } from "@/app/api/gift/route"

const mockCreatePreference = vi.mocked(createPreference)
const mockGetWeddingInfo = vi.mocked(getWeddingInfo)
const mockListAllGuests = vi.mocked(listAllGuests)

function makeRequest(body: unknown) {
  return new Request("http://localhost/api/gift", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }) as unknown as import("next/server").NextRequest
}

const baseWedding = {
  nombreNovio: "", nombreNovia: "", fecha: null, hora: "", lugar: "",
  direccion: "", vestimenta: "", alojamientoTransporte: "", horarios: "",
  mensaje: "", urlMapa: null, fotoPortada: null,
  montosRegalo: [
    { amount: 10000, label: "Chico", stock: 2 },
    { amount: 50000, label: "Grande" },
  ],
}

describe("POST /api/gift - stock validation", () => {
  beforeEach(() => vi.clearAllMocks())

  it("allows purchase when stock not defined (unlimited)", async () => {
    mockGetWeddingInfo.mockResolvedValue(baseWedding)
    mockListAllGuests.mockResolvedValue([])
    mockCreatePreference.mockResolvedValue("http://mp.url")

    const res = await POST(makeRequest({ guestId: "g1", amount: 50000 }))
    expect(res.status).toBe(200)
    const data = await res.json()
    expect(data.initPoint).toBe("http://mp.url")
  })

  it("allows purchase when soldCount < stock", async () => {
    mockGetWeddingInfo.mockResolvedValue(baseWedding)
    mockListAllGuests.mockResolvedValue([
      { id: "g0", name: "", email: null, phone: null, status: "", maxGuests: 1, confirmedGuests: null, companionNames: [], confirmedCompanionNames: [], dietaryRestrictions: [], gift: 10000, giftLabel: null, responsable: null },
    ])
    mockCreatePreference.mockResolvedValue("http://mp.url")

    const res = await POST(makeRequest({ guestId: "g1", amount: 10000 }))
    expect(res.status).toBe(200)
  })

  it("returns 400 gift_sold_out when soldCount >= stock", async () => {
    mockGetWeddingInfo.mockResolvedValue(baseWedding)
    mockListAllGuests.mockResolvedValue([
      { id: "g0", name: "", email: null, phone: null, status: "", maxGuests: 1, confirmedGuests: null, companionNames: [], confirmedCompanionNames: [], dietaryRestrictions: [], gift: 10000, giftLabel: null, responsable: null },
      { id: "g2", name: "", email: null, phone: null, status: "", maxGuests: 1, confirmedGuests: null, companionNames: [], confirmedCompanionNames: [], dietaryRestrictions: [], gift: 10000, giftLabel: null, responsable: null },
    ])

    const res = await POST(makeRequest({ guestId: "g1", amount: 10000 }))
    expect(res.status).toBe(400)
    const data = await res.json()
    expect(data.error).toBe("gift_sold_out")
  })

  it("allows purchase for unknown amount (not in options list)", async () => {
    mockGetWeddingInfo.mockResolvedValue(baseWedding)
    mockListAllGuests.mockResolvedValue([])
    mockCreatePreference.mockResolvedValue("http://mp.url")

    const res = await POST(makeRequest({ guestId: "g1", amount: 25000 }))
    expect(res.status).toBe(200)
  })
})

describe("POST /api/gift - passes label to createPreference", () => {
  beforeEach(() => vi.clearAllMocks())

  it("passes label to createPreference when provided", async () => {
    mockGetWeddingInfo.mockResolvedValue(baseWedding)
    mockListAllGuests.mockResolvedValue([])
    mockCreatePreference.mockResolvedValue("http://mp.url")

    await POST(makeRequest({ guestId: "g1", amount: 50000, label: "Grande" }))

    expect(mockCreatePreference).toHaveBeenCalledWith("g1", 50000, "Grande")
  })

  it("calls createPreference without label when label not in request", async () => {
    mockGetWeddingInfo.mockResolvedValue(baseWedding)
    mockListAllGuests.mockResolvedValue([])
    mockCreatePreference.mockResolvedValue("http://mp.url")

    await POST(makeRequest({ guestId: "g1", amount: 50000 }))

    expect(mockCreatePreference).toHaveBeenCalledWith("g1", 50000, undefined)
  })
})

describe("POST /api/gift - presets with the same amount", () => {
  const options = [
    { amount: 20000, label: "Copas", stock: 2 },
    { amount: 20000, label: "Toallas", stock: 1 },
  ]

  beforeEach(() => {
    vi.clearAllMocks()
    mockGetWeddingInfo.mockResolvedValue({ ...baseWedding, montosRegalo: options })
    mockListAllGuests.mockResolvedValue([
      { id: "g0", name: "", email: null, phone: null, status: "", maxGuests: 0,
        confirmedGuests: null, companionNames: [], confirmedCompanionNames: [],
        dietaryRestrictions: [], gift: 20000, giftLabel: "Toallas", responsable: null },
    ])
    mockCreatePreference.mockResolvedValue("http://mp.url")
  })

  it("allows the available preset even if another with the same amount is sold out", async () => {
    const res = await POST(makeRequest({ guestId: "g1", amount: 20000, label: "Copas" }))
    expect(res.status).toBe(200)
    expect(mockCreatePreference).toHaveBeenCalledWith("g1", 20000, "Copas")
  })

  it("rejects the sold-out preset", async () => {
    const res = await POST(makeRequest({ guestId: "g1", amount: 20000, label: "Toallas" }))
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: "gift_sold_out" })
    expect(mockCreatePreference).not.toHaveBeenCalled()
  })

  it("allows a custom contribution without assigning a preset", async () => {
    const res = await POST(makeRequest({ guestId: "g1", amount: 20000, isCustom: true }))
    expect(res.status).toBe(200)
    expect(mockCreatePreference).toHaveBeenCalledWith("g1", 20000, undefined)
  })
})
