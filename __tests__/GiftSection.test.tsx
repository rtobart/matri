/**
 * Tests for GiftSection component - gift preset option display.
 */

import { describe, it, expect } from "vitest"
import { render, screen } from "@testing-library/react"
import { GiftSection } from "@/components/GiftSection"
import type { GiftOption } from "@/types/guest"

const baseProps = {
  guestId: "guest-1",
  currentGift: null,
}

describe("GiftSection availability display", () => {
  it("shows remaining stock count when stock is defined and not sold out", () => {
    const options: GiftOption[] = [
      { amount: 10000, label: "Pequeño", stock: 5 },
    ]
    render(
      <GiftSection
        {...baseProps}
        montosRegalo={options}
        soldCounts={{ "Pequeño": 2 }}
      />
    )
    expect(screen.getByText("Quedan 3 disponibles")).toBeInTheDocument()
  })

  it("does not show availability text when stock is undefined", () => {
    const options: GiftOption[] = [
      { amount: 10000, label: "Pequeño" },
    ]
    render(
      <GiftSection
        {...baseProps}
        montosRegalo={options}
        soldCounts={{}}
      />
    )
    expect(screen.queryByText(/Quedan/)).not.toBeInTheDocument()
  })

  it("does not show availability text when option is sold out", () => {
    const options: GiftOption[] = [
      { amount: 10000, label: "Pequeño", stock: 2 },
    ]
    render(
      <GiftSection
        {...baseProps}
        montosRegalo={options}
        soldCounts={{ "Pequeño": 2 }}
      />
    )
    expect(screen.queryByText(/Quedan/)).not.toBeInTheDocument()
    expect(screen.getByText("Agotado")).toBeInTheDocument()
  })
})
