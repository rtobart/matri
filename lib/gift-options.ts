import type { GiftOption, GuestData } from "@/types/guest"

export const DEFAULT_GIFT_OPTIONS: GiftOption[] = [
  { amount: 20000, label: "Un detalle especial" },
  { amount: 50000, label: "Un momento memorable" },
  { amount: 100000, label: "Una aventura juntos" },
]
export const CUSTOM_GIFT_LABEL = "__matri_custom__"

// Older payments may only have an amount. Attribute them only when that
// amount identifies a single preset.
export function getGiftSoldCounts(
  options: GiftOption[],
  guests: Pick<GuestData, "gift" | "giftLabel">[]
): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const option of options) {
    const uniqueAmount = options.filter((item) => item.amount === option.amount).length === 1
    counts[option.label] = guests.filter((guest) =>
      guest.gift === option.amount &&
      (guest.giftLabel ? guest.giftLabel === option.label : uniqueAmount)
    ).length
  }
  return counts
}

// Matches any quote character (straight or typographic)
const QUOTE_CHARS = `"\\u201C\\u201D\\u2018\\u2019`
const QUOTE_CLASS = `[${QUOTE_CHARS}]`
const NON_QUOTE_CLASS = `[^"\\u201C\\u201D\\u2018\\u2019]`
// Matches: "label" or "label",stock  (any quote char)
const QUOTED_LABEL_RE = new RegExp(
  `^${QUOTE_CLASS}(${NON_QUOTE_CLASS}*)${QUOTE_CLASS}(?:,(.*))?$`,
  "u"
)

export function parseGiftOptions(text: string): GiftOption[] {
  if (!text.trim()) return []
  const options: GiftOption[] = []
  const segments = text.split(";")
  for (const seg of segments) {
    const trimmed = seg.trim()
    if (!trimmed) continue
    const commaIdx = trimmed.indexOf(",")
    if (commaIdx > 0) {
      const amount = parseInt(trimmed.slice(0, commaIdx))
      const rest = trimmed.slice(commaIdx + 1).trim()
      const quoteMatch = rest.match(QUOTED_LABEL_RE)
      if (quoteMatch) {
        const label = quoteMatch[1].trim()
        const stockStr = quoteMatch[2]?.trim()
        const stockNum = stockStr ? parseInt(stockStr) : NaN
        const stock = !isNaN(stockNum) && stockNum > 0 ? stockNum : undefined
        if (!isNaN(amount) && amount > 0 && label) {
          options.push(stock !== undefined ? { amount, label, stock } : { amount, label })
          continue
        }
      }
      // No quotes: strip any quote chars from label
      const label = rest.replace(/["\u201C\u201D\u2018\u2019]/gu, "").trim()
      if (!isNaN(amount) && amount > 0 && label) {
        options.push({ amount, label })
        continue
      }
    }
    // fallback: just a number without a label
    const n = parseInt(trimmed)
    if (!isNaN(n) && n > 0) options.push({ amount: n, label: `$${n.toLocaleString("es-CL")}` })
  }
  return options
}

export function serializeGiftOptions(options: GiftOption[]): string {
  return options
    .map((o) => {
      const base = `${o.amount},"${o.label}"`
      return o.stock !== undefined && o.stock > 0 ? `${base},${o.stock}` : base
    })
    .join("; ")
}
