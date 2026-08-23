/**
 * Tests for GiftOptionsTab admin component.
 * CRUD UI for managing gift preset amounts.
 */

import { describe, it, expect, vi, beforeEach } from "vitest"
import { render, screen, fireEvent, waitFor } from "@testing-library/react"
import GiftOptionsTab from "@/app/admin/GiftOptionsTab"
import type { GiftOption } from "@/types/guest"
import { PointerSensor, TouchSensor } from "@dnd-kit/core"
import { arrayMove } from "@dnd-kit/sortable"

// Mock fetch
const mockFetch = vi.fn()
global.fetch = mockFetch

// Capture useSensor calls to verify sensor configuration
const capturedSensorCalls: Array<{ sensor: unknown; options: unknown }> = []
vi.mock("@dnd-kit/core", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@dnd-kit/core")>()
  return {
    ...actual,
    useSensor: vi.fn((sensor: unknown, options?: unknown) => {
      capturedSensorCalls.push({ sensor, options })
      return actual.useSensor(sensor as Parameters<typeof actual.useSensor>[0], options as Parameters<typeof actual.useSensor>[1])
    }),
  }
})

const initialOptions: GiftOption[] = [
  { amount: 10000, label: "Pequeño" },
  { amount: 50000, label: "Grande" },
]

function setupFetchOk(options = initialOptions) {
  mockFetch.mockResolvedValue({
    ok: true,
    json: async () => ({ options }),
  })
}

describe("GiftOptionsTab", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setupFetchOk()
  })

  it("loads and displays existing gift options on mount", async () => {
    render(<GiftOptionsTab />)
    await waitFor(() => {
      expect(screen.getByDisplayValue("Pequeño")).toBeInTheDocument()
      expect(screen.getByDisplayValue("Grande")).toBeInTheDocument()
    })
  })

  it("shows amount inputs for each option", async () => {
    render(<GiftOptionsTab />)
    await waitFor(() => {
      expect(screen.getByDisplayValue("10000")).toBeInTheDocument()
      expect(screen.getByDisplayValue("50000")).toBeInTheDocument()
    })
  })

  it("shows the total number of gifts and keeps it in sync when options change", async () => {
    render(<GiftOptionsTab />)

    const total = await screen.findByLabelText("Total de regalos")
    expect(total).toHaveTextContent("2")

    fireEvent.click(screen.getByRole("button", { name: /agregar/i }))
    expect(total).toHaveTextContent("3")

    const removeButtons = screen.getAllByRole("button", { name: /eliminar/i })
    removeButtons.forEach((button) => fireEvent.click(button))
    expect(total).toHaveTextContent("0")
  })

  it("allows adding a new gift option", async () => {
    render(<GiftOptionsTab />)
    await waitFor(() => screen.getByDisplayValue("Pequeño"))

    fireEvent.click(screen.getByRole("button", { name: /agregar/i }))

    // A new empty row should appear (with empty label input)
    const labelInputs = screen.getAllByPlaceholderText(/etiqueta/i)
    expect(labelInputs.length).toBe(3) // 2 existing + 1 new
  })

  it("allows removing a gift option", async () => {
    render(<GiftOptionsTab />)
    await waitFor(() => screen.getByDisplayValue("Pequeño"))

    const removeButtons = screen.getAllByRole("button", { name: /eliminar/i })
    fireEvent.click(removeButtons[0])

    await waitFor(() => {
      expect(screen.queryByDisplayValue("Pequeño")).not.toBeInTheDocument()
    })
  })

  it("saves options when save button is clicked", async () => {
    mockFetch
      .mockResolvedValueOnce({ ok: true, json: async () => ({ options: initialOptions }) }) // GET
      .mockResolvedValueOnce({ ok: true, json: async () => ({ ok: true }) }) // PUT

    render(<GiftOptionsTab />)
    await waitFor(() => screen.getByDisplayValue("Pequeño"))

    fireEvent.click(screen.getByRole("button", { name: /guardar/i }))

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith(
        "/api/admin/gift-options",
        expect.objectContaining({ method: "PUT" })
      )
    })
  })

  it("shows success feedback after saving", async () => {
    mockFetch
      .mockResolvedValueOnce({ ok: true, json: async () => ({ options: initialOptions }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ ok: true }) })

    render(<GiftOptionsTab />)
    await waitFor(() => screen.getByDisplayValue("Pequeño"))

    fireEvent.click(screen.getByRole("button", { name: /guardar/i }))

    await waitFor(() => {
      expect(screen.getByText(/guardado/i)).toBeInTheDocument()
    })
  })

  it("drag handle is visible on mobile (does not have hidden class)", async () => {
    render(<GiftOptionsTab />)
    await waitFor(() => screen.getByDisplayValue("Pequeño"))

    const handles = screen.getAllByRole("button", { name: /arrastrar/i })
    handles.forEach((handle) => {
      expect(handle.className).not.toMatch(/\bhidden\b/)
    })
  })

  it("renders a drag handle for each option row", async () => {
    render(<GiftOptionsTab />)
    await waitFor(() => screen.getByDisplayValue("Pequeño"))

    const handles = screen.getAllByRole("button", { name: /arrastrar/i })
    expect(handles.length).toBe(2)
  })

  it("drag handle is positioned to the left of the row", async () => {
    render(<GiftOptionsTab />)
    await waitFor(() => screen.getByDisplayValue("Pequeño"))

    const rows = screen.getAllByTestId("gift-option-row")
    expect(rows.length).toBe(2)
    // The drag handle should be the first child in each row
    const handle = rows[0].firstElementChild
    expect(handle).toHaveAttribute("aria-label", expect.stringMatching(/arrastrar/i))
  })

  it("drag handle has role button and is NOT a native draggable element (dnd-kit manages drag)", async () => {
    render(<GiftOptionsTab />)
    await waitFor(() => screen.getByDisplayValue("Pequeño"))

    const rows = screen.getAllByTestId("gift-option-row")
    const handles = screen.getAllByRole("button", { name: /arrastrar/i })

    // The row itself should NOT be draggable
    expect(rows[0]).not.toHaveAttribute("draggable", "true")
    // dnd-kit manages drag via pointer events; the handle button should NOT have draggable="true"
    expect(handles[0]).not.toHaveAttribute("draggable", "true")
  })

  it("each gift option row has a stable data-id attribute", async () => {
    render(<GiftOptionsTab />)
    await waitFor(() => screen.getByDisplayValue("Pequeño"))

    const rows = screen.getAllByTestId("gift-option-row")
    // Each row must have a stable data-id (not just index-based)
    rows.forEach((row) => {
      expect(row).toHaveAttribute("data-id")
      const dataId = row.getAttribute("data-id")
      expect(dataId).toBeTruthy()
      // data-id must not be purely a number (index)
      expect(isNaN(Number(dataId))).toBe(true)
    })
  })

  it("reorder helper correctly swaps two options", () => {
    const opts = [
      { amount: 10000, label: "Pequeño", _id: "a" },
      { amount: 50000, label: "Grande", _id: "b" },
    ]
    // arrayMove(arr, 0, 1) swaps first and second
    const reordered = arrayMove(opts, 0, 1)
    expect(reordered[0].label).toBe("Grande")
    expect(reordered[1].label).toBe("Pequeño")
  })

  it("TouchSensor is registered so drag works on mobile touch devices", async () => {
    capturedSensorCalls.length = 0
    render(<GiftOptionsTab />)
    await waitFor(() => screen.getByDisplayValue("Pequeño"))

    const touchSensorCall = capturedSensorCalls.find((c) => c.sensor === TouchSensor)
    expect(touchSensorCall).toBeDefined()
  })

  it("drag handle has touch-action none style to prevent scroll interference on mobile", async () => {
    render(<GiftOptionsTab />)
    await waitFor(() => screen.getByDisplayValue("Pequeño"))

    const handles = screen.getAllByRole("button", { name: /arrastrar/i })
    handles.forEach((handle) => {
      expect(handle).toHaveStyle({ touchAction: "none" })
    })
  })

  it("sortable row has touch-action none style to prevent scroll interference on mobile", async () => {
    render(<GiftOptionsTab />)
    await waitFor(() => screen.getByDisplayValue("Pequeño"))

    const rows = screen.getAllByTestId("gift-option-row")
    rows.forEach((row) => {
      expect(row).toHaveStyle({ touchAction: "none" })
    })
  })

  it("PointerSensor is configured with an activationConstraint to prevent premature drag on touch scroll", async () => {
    capturedSensorCalls.length = 0
    render(<GiftOptionsTab />)
    await waitFor(() => screen.getByDisplayValue("Pequeño"))

    // Find the useSensor call for PointerSensor
    const pointerSensorCall = capturedSensorCalls.find((c) => c.sensor === PointerSensor)
    expect(pointerSensorCall).toBeDefined()
    const options = pointerSensorCall?.options as { activationConstraint?: unknown } | undefined
    expect(options?.activationConstraint).toBeDefined()

    const constraint = options?.activationConstraint as Record<string, unknown>
    // Must have either a distance or delay constraint (or both) so touch scroll works
    const hasDistance = typeof constraint.distance === "number" && constraint.distance > 0
    const hasDelay = typeof constraint.delay === "number" && constraint.delay > 0
    expect(hasDistance || hasDelay).toBe(true)
  })
})
