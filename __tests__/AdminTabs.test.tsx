/**
 * Tests for AdminTabs component - switching between Invitados and Regalos tabs.
 */

import { describe, it, expect, vi } from "vitest"
import { render, screen, fireEvent } from "@testing-library/react"
import AdminTabs from "@/app/admin/AdminTabs"
import type { GuestData } from "@/types/guest"

// Mock GiftOptionsTab fetch
global.fetch = vi.fn().mockResolvedValue({
  ok: true,
  json: async () => ({ options: [] }),
})

const guests: GuestData[] = [
  {
    id: "g1",
    name: "Juan Pérez",
    email: null,
    phone: null,
    status: "Confirmado",
    maxGuests: 1,
    confirmedGuests: 1,
    companionNames: [],
    confirmedCompanionNames: [],
    dietaryRestrictions: [],
    gift: null,
    giftLabel: null,
    responsable: null,
  },
]

describe("AdminTabs", () => {
  it("shows Invitados tab by default with the guest table", () => {
    render(<AdminTabs guests={guests} />)
    expect(screen.getAllByText("Juan Pérez")[0]).toBeInTheDocument()
  })

  it("renders Invitados and Regalos tab buttons", () => {
    render(<AdminTabs guests={guests} />)
    expect(screen.getByRole("tab", { name: /invitados/i })).toBeInTheDocument()
    expect(screen.getByRole("tab", { name: /regalos/i })).toBeInTheDocument()
  })

  it("switches to the Regalos tab when clicked", () => {
    render(<AdminTabs guests={guests} />)
    fireEvent.click(screen.getByRole("tab", { name: /regalos/i }))
    // Guest table should be hidden; gift options heading should appear
    expect(screen.queryByText("Juan Pérez")).not.toBeInTheDocument()
    expect(screen.getByText(/opciones de regalo/i)).toBeInTheDocument()
  })

  it("switches back to Invitados tab when clicked", () => {
    render(<AdminTabs guests={guests} />)
    fireEvent.click(screen.getByRole("tab", { name: /regalos/i }))
    fireEvent.click(screen.getByRole("tab", { name: /invitados/i }))
    expect(screen.getAllByText("Juan Pérez")[0]).toBeInTheDocument()
  })
})
