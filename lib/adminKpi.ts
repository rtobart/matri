import type { GuestData } from "@/types/guest"

/**
 * Sums confirmedGuests across confirmed guests.
 * confirmedGuests already includes the main guest, so no +1 is needed.
 */
export function calcConfirmedPeople(guests: GuestData[]): number {
  return guests.reduce((s, g) => s + (g.confirmedGuests ?? 0), 0)
}
