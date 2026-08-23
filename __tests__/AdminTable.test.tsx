/**
 * Tests for AdminTable gift link copy button.
 */

import { describe, it, expect, vi, beforeEach } from "vitest"
import { render, screen, fireEvent, waitFor } from "@testing-library/react"
import AdminTable from "@/app/admin/AdminTable"
import type { GuestData } from "@/types/guest"

const guests: GuestData[] = [
  {
    id: "abc-123",
    name: "María González",
    email: null,
    phone: null,
    status: "Confirmado",
    maxGuests: 2,
    confirmedGuests: 2,
    companionNames: [],
    confirmedCompanionNames: [],
    dietaryRestrictions: [],
    gift: null,
    giftLabel: null,
    responsable: null,
  },
]

describe("AdminTable - totalConfirmados counter", () => {
  it("shows 1 confirmado for a guest with no additional companions (confirmedGuests=1)", () => {
    const soloGuest: GuestData[] = [
      {
        id: "solo-1",
        name: "Pedro Pérez",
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
      },
    ]
    render(<AdminTable guests={soloGuest} />)
    expect(screen.getByText(/1 confirmados/i)).toBeInTheDocument()
  })
})

describe("AdminTable - copy gift link", () => {
  beforeEach(() => {
    Object.assign(navigator, {
      clipboard: { writeText: vi.fn().mockResolvedValue(undefined) },
    })
  })

  it("renders a 'Copiar link regalo' button for each guest", () => {
    render(<AdminTable guests={guests} />)
    expect(
      screen.getAllByRole("button", { name: /link regalo/i })[0]
    ).toBeInTheDocument()
  })

  it("copies the dedicated regalos URL when clicked", async () => {
    render(<AdminTable guests={guests} />)
    const btn = screen.getAllByRole("button", { name: /link regalo/i })[0]
    fireEvent.click(btn)

    await waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
        expect.stringContaining("/invitacion/abc-123")
      )
    })

    const url: string = (navigator.clipboard.writeText as ReturnType<typeof vi.fn>).mock.calls[0][0]
    expect(url).toContain("/invitacion/abc-123/regalos")
  })

  it("shows feedback after copying gift link", async () => {
    render(<AdminTable guests={guests} />)
    const btn = screen.getAllByRole("button", { name: /link regalo/i })[0]
    fireEvent.click(btn)

    await waitFor(() => {
      expect(screen.getAllByText(/copiado/i)[0]).toBeInTheDocument()
    })
  })
})
