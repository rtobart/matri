"use client"

import { useState } from "react"
import type { GuestData } from "@/types/guest"

const BASE_URL =
  typeof window !== "undefined"
    ? `${window.location.protocol}//${window.location.host}`
    : ""

function AttendanceCount({ guest }: { guest: GuestData }) {
  const confirmed = guest.status === "Confirmado" ? (guest.confirmedGuests ?? 0) : 0
  const invited = guest.maxGuests + 1
  const isPartial = confirmed > 0 && confirmed < invited

  return (
    <span
      className={`inline-block whitespace-nowrap tabular-nums${
        isPartial ? " rounded-md border border-yellow-400 bg-yellow-50 px-1.5 py-0.5 text-yellow-800" : ""
      }`}
      title={isPartial ? "Confirmación parcial" : undefined}
    >
      {confirmed} / {invited}
    </span>
  )
}

export default function AdminTable({ guests }: { guests: GuestData[] }) {
  const [search, setSearch] = useState("")
  const [copied, setCopied] = useState<string | null>(null)
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})

  const filtered = guests.filter((g) =>
    g.name.toLowerCase().includes(search.toLowerCase())
  )

  // Agrupar por responsable
  const groups: Record<string, GuestData[]> = {}
  for (const guest of filtered) {
    const key = guest.responsable ?? "Sin responsable"
    if (!groups[key]) groups[key] = []
    groups[key].push(guest)
  }
  const groupNames = Object.keys(groups).sort((a, b) => {
    if (a === "Sin responsable") return 1
    if (b === "Sin responsable") return -1
    return a.localeCompare(b)
  })

  function toggleGroup(name: string) {
    setCollapsed((prev) => ({ ...prev, [name]: !prev[name] }))
  }

  async function copyLink(guestId: string) {
    const url = `${BASE_URL}/invitacion/${guestId}`
    await navigator.clipboard.writeText(url)
    setCopied(guestId)
    setTimeout(() => setCopied(null), 1500)
  }

  async function copyGiftLink(guestId: string) {
    const url = `${BASE_URL}/invitacion/${guestId}/regalos`
    await navigator.clipboard.writeText(url)
    setCopied(`gift-${guestId}`)
    setTimeout(() => setCopied(null), 1500)
  }

  async function copyAll() {
    const links = guests.map((g) => `${BASE_URL}/invitacion/${g.id}`).join("\n")
    await navigator.clipboard.writeText(links)
    setCopied("all")
    setTimeout(() => setCopied(null), 1500)
  }

  const statusColor: Record<string, string> = {
    "Por Enviar": "bg-orange-100 text-orange-700",
    Pendiente: "bg-gray-100 text-gray-600",
    "Tal vez": "bg-yellow-100 text-yellow-700",
    Confirmado: "bg-green-100 text-green-700",
    Declinado: "bg-red-100 text-red-700",
  }

  return (
    <div>
      {/* Barra de búsqueda */}
      <div className="flex items-center gap-3 mb-4">
        <input
          type="text"
          placeholder="Buscar invitado..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 min-w-0 px-4 py-2 rounded-lg border border-gray-200 bg-white text-gray-800 focus:outline-none focus:ring-2 focus:ring-rose-300 text-sm"
        />
        <button
          onClick={copyAll}
          className="shrink-0 px-3 py-2 rounded-lg bg-stone-200 text-stone-700 text-sm font-medium hover:bg-stone-300 transition-colors"
        >
          {copied === "all" ? "¡Copiado!" : "Copiar todos"}
        </button>
      </div>

      <div className="flex flex-col gap-4">
        {groupNames.map((groupName) => {
          const groupGuests = groups[groupName]
          const isCollapsed = collapsed[groupName] ?? false
          const totalInvitados = groupGuests.reduce((sum, g) => sum + g.maxGuests + 1, 0)
          const totalConfirmados = groupGuests
            .filter((g) => g.status === "Confirmado")
            .reduce((sum, g) => sum + (g.confirmedGuests ?? 0), 0)

          return (
            <div
              key={groupName}
              className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden"
            >
              {/* Header del grupo */}
              <button
                onClick={() => toggleGroup(groupName)}
                className="w-full flex items-center justify-between px-4 py-3 bg-stone-50 hover:bg-rose-50/40 transition-colors text-left gap-3"
              >
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <span className="font-semibold text-gray-700 truncate">{groupName}</span>
                  <span className="text-xs bg-stone-200 text-stone-600 px-2 py-0.5 rounded-full whitespace-nowrap">
                    {groupGuests.length} {groupGuests.length === 1 ? "invitación" : "invitaciones"}
                  </span>
                  <span className="text-xs bg-rose-100 text-rose-600 px-2 py-0.5 rounded-full whitespace-nowrap">
                    {totalInvitados} invitados
                  </span>
                  <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full whitespace-nowrap">
                    {totalConfirmados} confirmados
                  </span>
                </div>
                <span className="text-gray-400 text-xs shrink-0">{isCollapsed ? "▶" : "▼"}</span>
              </button>

              {/* Contenido: tabla en desktop, cards en móvil */}
              {!isCollapsed && (
                <>
                  {/* TABLA — visible en sm+ */}
                  <div className="hidden sm:block overflow-x-auto" aria-hidden="false">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-stone-50/50 text-left text-gray-500 text-xs uppercase tracking-wider border-t border-gray-100">
                          <th className="px-4 py-3 font-medium" aria-label="Número de fila">#</th>
                          <th className="px-4 py-3 font-medium">Nombre</th>
                          <th className="px-4 py-3 font-medium">Estado</th>
                          <th className="px-4 py-3 font-medium whitespace-nowrap" title="Personas confirmadas / personas invitadas">Conf. / Inv.</th>
                          <th className="px-4 py-3 font-medium">Restricciones</th>
                          <th className="px-4 py-3 font-medium">Regalo</th>
                          <th className="px-4 py-3 font-medium">Links</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50">
                        {groupGuests.map((guest, index) => (
                          <tr
                            key={guest.id}
                            className="hover:bg-rose-50/30 transition-colors"
                          >
                            <td className="px-4 py-3 text-gray-400 tabular-nums">{index + 1}</td>
                            <td className="px-4 py-3 font-medium text-gray-800">
                              {guest.name}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${
                                  statusColor[guest.status] || "bg-gray-100 text-gray-600"
                                }`}
                              >
                                {guest.status}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-gray-500">
                              <AttendanceCount guest={guest} />
                            </td>
                            <td className="px-4 py-3 text-gray-500">
                              <div className="flex flex-wrap gap-1">
                                {guest.dietaryRestrictions.length > 0
                                  ? guest.dietaryRestrictions.map((r) => (
                                      <span
                                        key={r}
                                        className="inline-block px-1.5 py-0.5 rounded bg-stone-100 text-xs"
                                      >
                                        {r}
                                      </span>
                                    ))
                                  : "-"}
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              {guest.gift !== null && guest.gift > 0 ? (
                                <span className="text-green-600 font-medium">
                                  ${guest.gift.toLocaleString("es-CL")}
                                </span>
                              ) : (
                                <span className="text-gray-300">-</span>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex gap-1">
                                <button
                                  onClick={() => copyLink(guest.id)}
                                  className="text-xs px-2 py-1 rounded bg-stone-100 text-stone-600 hover:bg-rose-100 hover:text-rose-700 transition-colors"
                                >
                                  {copied === guest.id ? "¡Copiado!" : "Link"}
                                </button>
                                <button
                                  onClick={() => copyGiftLink(guest.id)}
                                  aria-label="Copiar link regalo"
                                  className="text-xs px-2 py-1 rounded bg-stone-100 text-stone-600 hover:bg-green-100 hover:text-green-700 transition-colors"
                                >
                                  {copied === `gift-${guest.id}` ? "¡Copiado!" : "Regalo"}
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* CARDS — visible solo en móvil */}
                  <div className="sm:hidden divide-y divide-gray-50" aria-hidden="true">
                    {groupGuests.map((guest, index) => (
                      <div key={guest.id} className="px-4 py-3 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="shrink-0 text-xs text-gray-400 tabular-nums">#{index + 1}</span>
                            <span className="font-medium text-gray-800 truncate">{guest.name}</span>
                          </div>
                          <span
                            className={`shrink-0 inline-block px-2 py-0.5 rounded-full text-xs font-medium ${
                              statusColor[guest.status] || "bg-gray-100 text-gray-600"
                            }`}
                          >
                            {guest.status}
                          </span>
                        </div>

                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
                          <span>
                            Conf. / Inv.: <AttendanceCount guest={guest} />
                          </span>
                          {guest.gift !== null && guest.gift > 0 && (
                            <span className="text-green-600 font-medium">
                              ${guest.gift.toLocaleString("es-CL")}
                            </span>
                          )}
                        </div>

                        {guest.dietaryRestrictions.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {guest.dietaryRestrictions.map((r) => (
                              <span
                                key={r}
                                className="inline-block px-1.5 py-0.5 rounded bg-stone-100 text-xs"
                              >
                                {r}
                              </span>
                            ))}
                          </div>
                        )}

                        <div className="flex gap-2">
                          <button
                            onClick={() => copyLink(guest.id)}
                            className="flex-1 text-xs px-2 py-1.5 rounded bg-stone-100 text-stone-600 hover:bg-rose-100 hover:text-rose-700 transition-colors text-center"
                          >
                            {copied === guest.id ? "¡Copiado!" : "Copiar link"}
                          </button>
                          <button
                            onClick={() => copyGiftLink(guest.id)}
                            aria-label="Copiar link regalo"
                            className="flex-1 text-xs px-2 py-1.5 rounded bg-stone-100 text-stone-600 hover:bg-green-100 hover:text-green-700 transition-colors text-center"
                          >
                            {copied === `gift-${guest.id}` ? "¡Copiado!" : "Link regalo"}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
