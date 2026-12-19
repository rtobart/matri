/**
 * Tests for GiftSection component - gift preset option display.
 */

import { describe, it, expect, vi } from "vitest"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { GiftSection } from "@/components/GiftSection"
import type { GiftOption } from "@/types/guest"

const baseProps = {
  guestId: "guest-1",
  currentGift: null,
}

describe("GiftSection availability display", () => {
  it("sends the selected label when another preset has the same amount", async () => {
    const fetchMock = vi.fn<(input: RequestInfo | URL, init?: RequestInit) => Promise<{ json: () => Promise<{ error: string }> }>>().mockResolvedValue({
      json: async () => ({ error: "test" }),
    })
    vi.stubGlobal("fetch", fetchMock)
    try {
      render(
        <GiftSection
          {...baseProps}
          montosRegalo={[
            { amount: 20000, label: "Copas", stock: 2 },
            { amount: 20000, label: "Toallas", stock: 1 },
          ]}
          soldCounts={{ Toallas: 1 }}
        />
      )
      expect(screen.getByRole("button", { name: /Copas/ })).toBeEnabled()
      expect(screen.getByRole("button", { name: /Toallas/ })).toBeDisabled()
      fireEvent.click(screen.getByRole("button", { name: "Regalar" }))
      await waitFor(() => expect(fetchMock).toHaveBeenCalled())
      const request = fetchMock.mock.calls[0][1] as RequestInit
      expect(JSON.parse(request.body as string)).toMatchObject({
        guestId: "guest-1", amount: 20000, label: "Copas",
      })
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it("renders presets with duplicate amounts without duplicate React keys", () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {})
    const options: GiftOption[] = [
      { amount: 20000, label: "Copas para brindar" },
      { amount: 20000, label: "Toallas para la casa" },
    ]

    try {
      render(
        <GiftSection
          {...baseProps}
          montosRegalo={options}
          soldCounts={{}}
        />
      )

      expect(screen.getByRole("button", { name: /Copas para brindar/ })).toBeInTheDocument()
      expect(screen.getByRole("button", { name: /Toallas para la casa/ })).toBeInTheDocument()
      expect(consoleError.mock.calls.flat().join(" ")).not.toContain(
        "Encountered two children with the same key"
      )
    } finally {
      consoleError.mockRestore()
    }
  })

  it("selects only one preset when multiple presets have the same amount", () => {
    const options: GiftOption[] = [
      { amount: 20000, label: "Copas para brindar" },
      { amount: 20000, label: "Toallas para la casa" },
    ]
    render(
      <GiftSection
        {...baseProps}
        montosRegalo={options}
        soldCounts={{}}
      />
    )

    const glasses = screen.getByRole("button", { name: /Copas para brindar/ })
    const towels = screen.getByRole("button", { name: /Toallas para la casa/ })

    expect(glasses).toHaveClass("border-[var(--sage-dark)]")
    expect(towels).not.toHaveClass("border-[var(--sage-dark)]")

    fireEvent.click(towels)

    expect(glasses).not.toHaveClass("border-[var(--sage-dark)]")
    expect(towels).toHaveClass("border-[var(--sage-dark)]")
    expect(screen.getByText(/Vas a regalar/)).toHaveTextContent("$20.000")
  })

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
