/**
 * Tests for gift options parsing and serialization utilities.
 * These test the public contract: gift options round-trip from
 * "amount,label; amount,label" format.
 */

import { describe, it, expect } from "vitest"
import { serializeGiftOptions, parseGiftOptions } from "@/lib/gift-options"
import type { GiftOption } from "@/types/guest"

describe("parseGiftOptions", () => {
  it("parses semicolon-separated amount,label pairs", () => {
    const result = parseGiftOptions('10000,"Pequeño"; 50000,"Grande"')
    expect(result).toEqual([
      { amount: 10000, label: "Pequeño" },
      { amount: 50000, label: "Grande" },
    ])
  })

  it("parses plain numbers without labels", () => {
    const result = parseGiftOptions("5000")
    expect(result).toEqual([{ amount: 5000, label: "$5.000" }])
  })

  it("returns empty array for empty string", () => {
    expect(parseGiftOptions("")).toEqual([])
  })

  it("skips invalid segments", () => {
    const result = parseGiftOptions("abc; 10000,Válido")
    expect(result).toEqual([{ amount: 10000, label: "Válido" }])
  })
})

describe("serializeGiftOptions", () => {
  it("serializes options back to the semicolon format", () => {
    const options: GiftOption[] = [
      { amount: 10000, label: "Pequeño" },
      { amount: 50000, label: "Grande" },
    ]
    const result = serializeGiftOptions(options)
    expect(result).toBe('10000,"Pequeño"; 50000,"Grande"')
  })

  it("serializes empty array to empty string", () => {
    expect(serializeGiftOptions([])).toBe("")
  })

  it("round-trips: parse then serialize", () => {
    const original = '10000,"Pequeño"; 50000,"Grande"'
    const parsed = parseGiftOptions(original)
    const serialized = serializeGiftOptions(parsed)
    expect(parseGiftOptions(serialized)).toEqual(parsed)
  })

  it("serializes stock as third token when defined", () => {
    const options: GiftOption[] = [
      { amount: 10000, label: "Pequeño", stock: 5 },
      { amount: 50000, label: "Grande" },
    ]
    const result = serializeGiftOptions(options)
    expect(result).toBe('10000,"Pequeño",5; 50000,"Grande"')
  })
})

describe("parseGiftOptions with stock", () => {
  it("parses optional stock as third token", () => {
    const result = parseGiftOptions('10000,"Chico",5; 50000,"Grande"')
    expect(result).toEqual([
      { amount: 10000, label: "Chico", stock: 5 },
      { amount: 50000, label: "Grande" },
    ])
  })

  it("round-trips options with stock", () => {
    const original = '10000,"Pequeño",3; 50000,"Grande"'
    const parsed = parseGiftOptions(original)
    const serialized = serializeGiftOptions(parsed)
    expect(parseGiftOptions(serialized)).toEqual(parsed)
  })

  it("treats stock=0 as unlimited (undefined)", () => {
    // stock of 0 parsed as invalid stock — treated as undefined
    const result = parseGiftOptions('10000,"Chico",0')
    expect(result[0].stock).toBeUndefined()
  })
})
