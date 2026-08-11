# Gift Label Feature — Design Spec

**Date:** 2026-08-10  
**Status:** Approved

## Goal

Store the label of the chosen gift option in a new Notion field `Regalo Label` (rich_text) and use that label (instead of the amount) as the key for `soldCounts`. This allows accurate inventory tracking even when two different gift options share the same price.

---

## Scope

Files affected:
- `types/guest.ts`
- `lib/notion.ts`
- `lib/mercadopago.ts`
- `app/api/gift/route.ts`
- `app/api/webhook/mercadopago/route.ts`
- `components/GiftSection.tsx`
- `app/invitacion/[guestId]/regalos/page.tsx`
- `app/admin/GiftOptionsTab.tsx`
- `__tests__/api-gift.test.ts` (and possibly new tests)

---

## Data Model

### `GuestData` (types/guest.ts)

Add `giftLabel: string | null` alongside the existing `gift: number | null`.

```ts
export interface GuestData {
  // ...existing fields...
  gift: number | null
  giftLabel: string | null   // NEW: value of 'Regalo Label' in Notion
}
```

---

## Notion Layer (lib/notion.ts)

### Reading

Both `getGuest()` and `listAllGuests()` must read the `Regalo Label` rich_text property and map it to `giftLabel`. When the property is absent or empty, `giftLabel` is `null`.

### Writing

`updateGuestGift(id, amount)` → `updateGuestGift(id, amount, label?: string)`.

When `label` is provided (non-empty), write it to `Regalo Label` as a rich_text property in the same PATCH call.  
When `label` is absent/empty, omit the `Regalo Label` property from the update (don't overwrite with blank).

---

## MercadoPago Layer (lib/mercadopago.ts)

`createPreference(guestId, amount)` → `createPreference(guestId, amount, label?: string)`.

Changes:
- Add `metadata: { gift_label: label ?? "" }` to the preference body.
- When `label` is non-empty, set `items[0].title` to `"Regalo: ${label}"` instead of the generic `"Regalo de matrimonio"`.
- When `label` is empty/absent, keep `items[0].title` as `"Regalo de matrimonio"` (no change to existing behavior).

---

## API Routes

### POST /api/gift (app/api/gift/route.ts)

Request body: `{ guestId, amount, label? }`.

- Accept `label` from the request body (optional string).
- Pass `label` to `createPreference(guestId, amount, label)`.
- **Stock validation** stays amount-based (no change to that logic — labels are not yet guaranteed to be unique, and stock is defined per option by amount in the wedding config).

### POST /api/webhook/mercadopago (app/api/webhook/mercadopago/route.ts)

After fetching the payment object, read `payment.metadata?.gift_label` (or `payment.additional_info?.metadata?.gift_label` — whichever MercadoPago SDK surfaces) and pass it to `updateGuestGift(guestId, amount, label)`.

If the metadata field is missing/empty, `label` is `undefined` and `updateGuestGift` will skip writing the Notion field — preserving backward-compat for older payments.

---

## Frontend

### GiftSection.tsx (components/GiftSection.tsx)

- Track `selectedLabel` alongside `selectedAmount`.
- When a preset option is selected, `selectedLabel = option.label`.
- When custom amount is entered, `selectedLabel = ""` (or `undefined`).
- On submit: `POST /api/gift` with `{ guestId, amount: finalAmount, label: selectedLabel || undefined }`.
- `soldCounts` prop type changes from `Record<number, number>` to `Record<string, number>` (keyed by label).
- `isSoldOut` logic changes: look up `soldCounts[option.label]` instead of `soldCounts[option.amount]`. If label is empty, fall back to `soldCounts[String(option.amount)]`.
- Display of remaining stock: same fallback logic.

### regalos/page.tsx (app/invitacion/[guestId]/regalos/page.tsx)

`soldCounts` calculation changes from amount-based to label-based:

```ts
const soldCounts: Record<string, number> = {}
for (const g of allGuests) {
  const key = g.giftLabel || (g.gift != null ? String(g.gift) : null)
  if (key) soldCounts[key] = (soldCounts[key] ?? 0) + 1
}
```

Pass `soldCounts` (now `Record<string, number>`) to `<GiftSection>`.

### GiftOptionsTab.tsx (app/admin/GiftOptionsTab.tsx)

`soldCounts` from the admin API is already `Record<string, number>`. The API (see below) needs to produce label-keyed counts.  
The `soldCount` displayed per row uses `soldCounts[opt.label]` instead of `soldCounts[String(opt.amount)]`. Fallback to `soldCounts[String(opt.amount)]` for rows with no label.

---

## Admin API (app/api/admin/gift-options/route.ts)

`soldCounts` calculation changes to label-based:

```ts
const soldCounts: Record<string, number> = {}
for (const guest of guests) {
  const key = guest.giftLabel || (guest.gift != null ? String(guest.gift) : null)
  if (key) soldCounts[key] = (soldCounts[key] ?? 0) + 1
}
```

No other changes needed here.

---

## Backward Compatibility

- Guests who paid before this feature have `giftLabel = null` in Notion.
- Everywhere a label is used as a key, the code falls back to `String(amount)` when label is null/empty.
- No existing data is migrated or overwritten.

---

## Tests

### api-gift.test.ts

- Update guest fixtures to include `giftLabel: null`.
- Add test: when `label` is passed in the request body, `createPreference` is called with that label.
- Add test: stock validation still works correctly (amount-based), even when labels are present.

### New test file: `__tests__/api-gift-webhook.test.ts` (or extend existing)

- Webhook with `payment.metadata.gift_label` set → calls `updateGuestGift(guestId, amount, label)`.
- Webhook without metadata → calls `updateGuestGift(guestId, amount, undefined)`.

### api-gift-options.test.ts

- Update guest fixtures to include `giftLabel`.
- Verify `soldCounts` is keyed by label, with fallback to amount string.

---

## Acceptance Criteria (verbatim from brief)

1. `GuestData` has `giftLabel: string | null`.
2. `listAllGuests()` and `getGuest()` read `Regalo Label` from Notion and map to `giftLabel`.
3. `updateGuestGift(id, amount, label)` writes `Regalo Label` to Notion.
4. `POST /api/gift` receives `{ guestId, amount, label }` and passes label to `createPreference` as metadata.
5. `createPreference` accepts optional label, puts it in `metadata` and `items[0].title`.
6. Webhook: recovers label from `payment.metadata.gift_label` and calls `updateGuestGift(guestId, amount, label)`.
7. `GiftSection.tsx` sends label with amount in POST. Custom amount → empty/undefined label.
8. `soldCounts` in `page.tsx` keyed by `giftLabel`; null/empty falls back to amount string.
9. `GiftOptionsTab` admin: `soldCounts` also by label.
10. "Vendidos" column in admin shows correct count by label.
11. Tests updated/added to cover all changes.
