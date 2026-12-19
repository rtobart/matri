/**
 * Tests for the admin gift-options API route.
 * GET returns current gift options; PUT updates them.
 */

import { describe, it, expect, vi, beforeEach } from "vitest"

vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => ({ value: "test-session" }) }),
}))
vi.mock("@/lib/admin-session", () => ({ verifyAdminSession: (token: string) => token === "test-session" }))

// Mock notion lib
vi.mock("@/lib/notion", () => ({
  getWeddingInfo: vi.fn(),
  updateWeddingGiftOptions: vi.fn(),
  listAllGuests: vi.fn(),
}))

import { getWeddingInfo, updateWeddingGiftOptions, listAllGuests } from "@/lib/notion"
import { GET, PUT } from "@/app/api/admin/gift-options/route"

const mockGetWeddingInfo = vi.mocked(getWeddingInfo)
const mockUpdateWeddingGiftOptions = vi.mocked(updateWeddingGiftOptions)
const mockListAllGuests = vi.mocked(listAllGuests)

function makeRequest(method: string, body?: unknown) {
  return new Request("http://localhost/api/admin/gift-options", {
    method,
    headers: body ? { "Content-Type": "application/json" } : {},
    body: body ? JSON.stringify(body) : undefined,
  })
}

describe("GET /api/admin/gift-options", () => {
  beforeEach(() => vi.clearAllMocks())

  it("returns gift options from wedding info", async () => {
    mockGetWeddingInfo.mockResolvedValue({
      nombreNovio: "", nombreNovia: "", fecha: null, hora: "", lugar: "",
      direccion: "", vestimenta: "", alojamientoTransporte: "", horarios: "",
      mensaje: "", urlMapa: null, fotoPortada: null,
      montosRegalo: [
        { amount: 10000, label: "Pequeño" },
        { amount: 50000, label: "Grande" },
      ],
    })
    mockListAllGuests.mockResolvedValue([])

    const response = await GET()
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.options).toEqual([
      { amount: 10000, label: "Pequeño" },
      { amount: 50000, label: "Grande" },
    ])
  })

  it("returns soldCounts map: count of guests per gift amount", async () => {
    mockGetWeddingInfo.mockResolvedValue({
      nombreNovio: "", nombreNovia: "", fecha: null, hora: "", lugar: "",
      direccion: "", vestimenta: "", alojamientoTransporte: "", horarios: "",
      mensaje: "", urlMapa: null, fotoPortada: null,
      montosRegalo: [
        { amount: 10000, label: "Pequeño", stock: 3 },
        { amount: 50000, label: "Grande" },
      ],
    })
    mockListAllGuests.mockResolvedValue([
      { id: "1", name: "A", email: null, phone: null, status: "", maxGuests: 1, confirmedGuests: null, companionNames: [], confirmedCompanionNames: [], dietaryRestrictions: [], gift: 10000, giftLabel: "Pequeño", responsable: null },
      { id: "2", name: "B", email: null, phone: null, status: "", maxGuests: 1, confirmedGuests: null, companionNames: [], confirmedCompanionNames: [], dietaryRestrictions: [], gift: 10000, giftLabel: "Pequeño", responsable: null },
      { id: "3", name: "C", email: null, phone: null, status: "", maxGuests: 1, confirmedGuests: null, companionNames: [], confirmedCompanionNames: [], dietaryRestrictions: [], gift: 50000, giftLabel: "Grande", responsable: null },
      { id: "4", name: "D", email: null, phone: null, status: "", maxGuests: 1, confirmedGuests: null, companionNames: [], confirmedCompanionNames: [], dietaryRestrictions: [], gift: null, giftLabel: null, responsable: null },
    ])

    const response = await GET()
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.soldCounts).toEqual({ "Pequeño": 2, "Grande": 1 })
  })

  it("returns 404 when wedding info is null", async () => {
    mockGetWeddingInfo.mockResolvedValue(null)

    const response = await GET()
    expect(response.status).toBe(404)
  })
})

describe("PUT /api/admin/gift-options", () => {
  beforeEach(() => vi.clearAllMocks())

  it("updates gift options and returns 200", async () => {
    mockUpdateWeddingGiftOptions.mockResolvedValue(undefined)

    const req = makeRequest("PUT", {
      options: [
        { amount: 10000, label: "Chico" },
        { amount: 30000, label: "Mediano" },
      ],
    })

    const response = await PUT(req as unknown as import("next/server").NextRequest)
    expect(response.status).toBe(200)
    expect(mockUpdateWeddingGiftOptions).toHaveBeenCalledWith([
      { amount: 10000, label: "Chico" },
      { amount: 30000, label: "Mediano" },
    ])
  })

  it("returns 400 when options is missing", async () => {
    const req = makeRequest("PUT", {})
    const response = await PUT(req as unknown as import("next/server").NextRequest)
    expect(response.status).toBe(400)
  })

  it("returns 400 when options is not an array", async () => {
    const req = makeRequest("PUT", { options: "invalid" })
    const response = await PUT(req as unknown as import("next/server").NextRequest)
    expect(response.status).toBe(400)
  })
})
