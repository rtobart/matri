# Spec: Mostrar disponibilidad de cupos en vista de regalos

**Date:** 2026-08-10  
**Scope:** `components/GiftSection.tsx` only  
**Type:** UI-only change, no business logic or API changes

## Goal

Surface stock availability information visually to guests in the gift selection view, so they can see how many spots remain for limited-stock gift options.

## Context

- `GiftOption` has an optional `stock?: number` field
- `soldCounts: Record<number, number>` is already calculated server-side and passed as a prop
- `isSoldOut()` helper already exists in the component
- Sold-out items already show "Agotado" and are visually disabled

## Behavior

For each preset gift option button:

| Condition | Display |
|-----------|---------|
| `stock` is `undefined` | Nothing (unlimited, no availability text) |
| `stock` defined, `stock - soldCount > 0` | `"Quedan X disponibles"` below the price |
| `stock` defined, `soldCount >= stock` | `"Agotado"` (already implemented) |

Where `X = option.stock - (soldCounts[option.amount] ?? 0)`.

## Visual Design

- Text: `text-xs` to match existing price label style
- Color: `text-[var(--ink-muted)]` for normal availability; optionally `text-[var(--clay)]` when X ≤ 2 to signal scarcity — **keep it simple, use `text-[var(--ink-muted)]` uniformly**
- Position: below the `$amount` span, above or replacing nothing (a new line in the flex column)

## Implementation

Single change in `GiftSection.tsx`: inside the `presetOptions.map()` render, after the price `<span>`, add a conditional block:

```tsx
{preset.stock !== undefined && !soldOut && (
  <span className="mt-1 text-xs text-[var(--ink-muted)]">
    Quedan {preset.stock - (soldCounts[preset.amount] ?? 0)} disponibles
  </span>
)}
```

The existing `{soldOut && <span>Agotado</span>}` block remains unchanged.

## Out of Scope

- No changes to `page.tsx`
- No changes to `soldCounts` calculation logic
- No changes to API or database
- No custom amount input changes
