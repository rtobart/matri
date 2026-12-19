import { cookies } from "next/headers"
import { listAllGuests } from "@/lib/notion"
import { calcConfirmedPeople } from "@/lib/adminKpi"
import AdminTabs from "./AdminTabs"
import { AdminLogin } from "./AdminLogin"
import { verifyAdminSession } from "@/lib/admin-session"

export const dynamic = "force-dynamic"

export default async function AdminPage() {
  const cookieStore = await cookies()
  const token = cookieStore.get("admin_token")?.value

  if (!verifyAdminSession(token)) {
    return <AdminLogin />
  }

  const guests = await listAllGuests()

  const confirmed = guests.filter((g) => g.status === "Confirmado")
  const confirmedPeople = calcConfirmedPeople(confirmed)
  const talVez = guests.filter((g) => g.status === "Tal vez").length
  const declinados = guests.filter((g) => g.status === "Declinado").length
  const pendientes = guests.filter((g) => g.status === "Por Enviar" || g.status === "Pendiente").length
  const maxPersonas = guests.reduce((s, g) => s + 1 + g.maxGuests, 0)

  return (
    <div className="min-h-screen bg-stone-50 p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-medium text-gray-800">Lista de Invitados</h1>
          <p className="text-gray-500 text-sm mt-1">
            {guests.length} invitaciones · {maxPersonas} capacidad total
          </p>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm px-4 py-3">
            <div className="flex items-center gap-2 mb-1">
              <span className="w-2 h-2 rounded-full bg-green-400" />
              <span className="text-xs text-gray-400 uppercase tracking-wide">Confirmados</span>
            </div>
            <p className="text-2xl font-semibold text-gray-800">{confirmedPeople}</p>
            <p className="text-xs text-gray-400">{confirmed.length} invitaciones</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm px-4 py-3">
            <div className="flex items-center gap-2 mb-1">
              <span className="w-2 h-2 rounded-full bg-yellow-400" />
              <span className="text-xs text-gray-400 uppercase tracking-wide">Tal vez</span>
            </div>
            <p className="text-2xl font-semibold text-gray-800">{talVez}</p>
            <p className="text-xs text-gray-400">invitaciones</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm px-4 py-3">
            <div className="flex items-center gap-2 mb-1">
              <span className="w-2 h-2 rounded-full bg-red-400" />
              <span className="text-xs text-gray-400 uppercase tracking-wide">Declinados</span>
            </div>
            <p className="text-2xl font-semibold text-gray-800">{declinados}</p>
            <p className="text-xs text-gray-400">invitaciones</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm px-4 py-3">
            <div className="flex items-center gap-2 mb-1">
              <span className="w-2 h-2 rounded-full bg-orange-400" />
              <span className="text-xs text-gray-400 uppercase tracking-wide">Pendientes</span>
            </div>
            <p className="text-2xl font-semibold text-gray-800">{pendientes}</p>
            <p className="text-xs text-gray-400">invitaciones</p>
          </div>
        </div>

        <AdminTabs guests={guests} />
      </div>
    </div>
  )
}
