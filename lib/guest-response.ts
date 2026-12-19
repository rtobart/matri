import { getGuest, updateGuest } from "@/lib/notion"

const statuses = ["Confirmado", "Tal vez", "Declinado"]

export async function saveGuestResponse(body: Record<string, unknown>): Promise<{ status: number; error?: string }> {
  if (!body || typeof body.guestId !== "string") return { status: 400, error: "Invitación inválida" }
  const guest = await getGuest(body.guestId)
  if (!guest) return { status: 404, error: "Invitación no encontrada" }

  const changes: Parameters<typeof updateGuest>[1] = {}
  if (body.status !== undefined) {
    if (typeof body.status !== "string" || !statuses.includes(body.status)) {
      return { status: 400, error: "Estado inválido" }
    }
    changes.status = body.status
    if (body.status === "Declinado") {
      changes.confirmedGuests = 0
      changes.confirmedCompanionNames = []
    } else if (body.confirmedCompanionNames !== undefined) {
      const names = body.confirmedCompanionNames
      const allowed = new Set([guest.name, ...guest.companionNames])
      if (!Array.isArray(names) || names.length === 0 ||
          names.some((name) => typeof name !== "string" || !allowed.has(name)) ||
          new Set(names).size !== names.length || names.length > guest.maxGuests + 1) {
        return { status: 400, error: "Acompañantes inválidos" }
      }
      changes.confirmedCompanionNames = names
      changes.confirmedGuests = names.length
    } else {
      const count = body.confirmedGuests
      if (typeof count !== "number" || !Number.isInteger(count) || count < 1 || count > guest.maxGuests + 1) {
        return { status: 400, error: "Cantidad de asistentes inválida" }
      }
      changes.confirmedGuests = count
      changes.confirmedCompanionNames = []
    }
  }
  if (body.dietaryRestrictions !== undefined) {
    const restrictions = body.dietaryRestrictions
    if (!Array.isArray(restrictions) || restrictions.length > 30 ||
        restrictions.some((item) => typeof item !== "string" || !item.trim() || item.length > 100)) {
      return { status: 400, error: "Restricciones inválidas" }
    }
    changes.dietaryRestrictions = [...new Set(restrictions as string[])]
  }
  if (Object.keys(changes).length === 0) return { status: 400, error: "No hay cambios" }
  await updateGuest(guest.id, changes)
  return { status: 200 }
}
