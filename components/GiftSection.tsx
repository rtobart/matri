"use client"

import { useState } from "react"
import type { GiftOption } from "@/types/guest"

interface Props {
  guestId: string
  currentGift: number | null
  montosRegalo: GiftOption[]
  soldCounts?: Record<string, number>
}

const DEFAULT_OPTIONS: GiftOption[] = [
  { amount: 20000, label: "Un detalle especial" },
  { amount: 50000, label: "Un momento memorable" },
  { amount: 100000, label: "Una aventura juntos" },
]

function isSoldOut(option: GiftOption, soldCounts: Record<string, number>): boolean {
  if (option.stock === undefined || option.stock <= 0) return false
  const key = option.label || String(option.amount)
  const sold = soldCounts[key] ?? 0
  return sold >= option.stock
}

function getPresetOptionIdentities(options: GiftOption[]): string[] {
  const occurrences = new Map<string, number>()

  return options.map((option) => {
    const identity = JSON.stringify([option.amount, option.label, option.stock ?? null])
    const occurrence = occurrences.get(identity) ?? 0
    occurrences.set(identity, occurrence + 1)
    return `${identity}:${occurrence}`
  })
}

export function GiftSection({ guestId, currentGift, montosRegalo, soldCounts = {} }: Props) {
  const presetOptions = montosRegalo.length > 0 ? montosRegalo : DEFAULT_OPTIONS
  const presetOptionIdentities = getPresetOptionIdentities(presetOptions)

  // Find first non-sold-out option as default
  const firstAvailableIndex = presetOptions.findIndex((o) => !isSoldOut(o, soldCounts))
  const initialPresetIndex = firstAvailableIndex >= 0 ? firstAvailableIndex : 0
  const firstAvailable = presetOptions[initialPresetIndex]
  const [amount, setAmount] = useState(firstAvailable?.amount ?? presetOptions[0].amount)
  const [selectedPresetIdentity, setSelectedPresetIdentity] = useState(
    presetOptionIdentities[initialPresetIndex]
  )
  const [customAmount, setCustomAmount] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  async function handleGift() {
    const finalAmount = customAmount ? parseInt(customAmount) : amount

    // Check sold-out in React state (not just HTML disabled)
    const selectedOption = customAmount
      ? undefined
      : presetOptions[presetOptionIdentities.indexOf(selectedPresetIdentity)]
    if (selectedOption && isSoldOut(selectedOption, soldCounts)) {
      setError("Esta opción ya no está disponible")
      return
    }

    setLoading(true)
    setError("")

    if (!finalAmount || finalAmount <= 0) {
      setError("Ingresa un monto válido")
      setLoading(false)
      return
    }

    try {
      const res = await fetch("/api/gift", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guestId,
          amount: finalAmount,
          ...(customAmount ? { isCustom: true } : {}),
          ...(selectedOption ? { label: selectedOption.label } : {}),
        }),
      })
      const data = await res.json()
      if (data.initPoint) window.location.href = data.initPoint
      else if (data.error === "gift_sold_out") setError("Esta opción ya no está disponible")
      else setError(data.error || "Error al crear el pago")
    } catch {
      setError("Error de conexión")
    }
    setLoading(false)
  }

  function selectOption(optionIndex: number) {
    const option = presetOptions[optionIndex]
    if (isSoldOut(option, soldCounts)) return // Don't allow selecting sold-out
    setAmount(option.amount)
    setSelectedPresetIdentity(presetOptionIdentities[optionIndex])
    setCustomAmount("")
    setError("")
  }

  const selectedAmount = customAmount ? parseInt(customAmount) : amount

  return (
    <div className="space-y-7 pb-20 sm:pb-0">
      <div className="text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/car.svg" alt="" className="mx-auto -mt-16 mb-2 h-56 w-auto opacity-70" />
        <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.3em] text-[var(--sage-dark)]">Con cariño</p>
        <h2 className="font-display text-3xl text-[var(--foreground)]">Lista de regalos</h2>
        <p className="mt-2 text-sm leading-6 text-[var(--ink-muted)]">El mejor regalo es compartir este momento contigo. Si deseas hacernos un obsequio para acompañarnos en el inicio de esta nueva etapa, puedes hacerlo aquí.</p>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {presetOptions.map((preset, index) => {
          const soldOut = isSoldOut(preset, soldCounts)
          const isSelected = !customAmount && selectedPresetIdentity === presetOptionIdentities[index]
          return (
            <button
              key={presetOptionIdentities[index]}
              type="button"
              onClick={() => selectOption(index)}
              disabled={soldOut}
              aria-disabled={soldOut}
              className={`flex flex-col items-center border px-4 py-4 text-center transition-all ${
                soldOut
                  ? "border-gray-200 bg-gray-50 opacity-50 cursor-not-allowed"
                  : isSelected
                  ? "border-[var(--sage-dark)] bg-[var(--sage)]/10"
                  : "border-[var(--line)] bg-transparent hover:border-[var(--sage-dark)]"
              }`}
            >
              <span className={`text-sm leading-snug ${
                soldOut
                  ? "text-gray-400"
                  : isSelected
                  ? "text-[var(--sage-dark)]"
                  : "text-[var(--foreground)]"
              }`}>
                {preset.label}
              </span>
              <span className="mt-1 text-xs text-[var(--ink-muted)]">
                ${preset.amount.toLocaleString("es-CL")}
              </span>
              {preset.stock !== undefined && !soldOut && (
                <span className="mt-1 text-xs text-[var(--ink-muted)]">
                  Quedan {preset.stock - (soldCounts[preset.label || String(preset.amount)] ?? 0)} disponibles
                </span>
              )}
              {soldOut && (
                <span className="mt-1 text-xs text-gray-400">Agotado</span>
              )}
            </button>
          )
        })}
      </div>

      <div className="flex items-center justify-center gap-2 border-b border-[var(--line)] pb-2">
        <span className="text-[var(--ink-muted)]">$</span>
        <input
          type="number"
          placeholder="Otro monto"
          value={customAmount}
          onChange={(e) => { setCustomAmount(e.target.value); setError("") }}
          className="w-36 bg-transparent px-3 py-2 text-center text-[var(--foreground)] focus:outline-none"
        />
      </div>

      {selectedAmount > 0 && <p className="text-center text-sm text-[var(--ink-muted)]">Vas a regalar <span className="font-medium text-[var(--clay)]">${selectedAmount.toLocaleString("es-CL")}</span></p>}
      {error && <p className="text-center text-sm text-[var(--clay)]">{error}</p>}

      <button
        type="button"
        onClick={handleGift}
        disabled={loading}
        className="fixed bottom-4 left-4 right-4 z-50 w-auto rounded-full border border-[var(--foreground)] bg-[var(--foreground)] px-6 py-3.5 text-sm font-medium tracking-wide text-[var(--cream)] shadow-lg transition-colors hover:bg-[var(--sage-dark)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sage-dark)] focus-visible:ring-offset-2 disabled:opacity-50 sm:static sm:w-full sm:rounded-none sm:py-3 sm:shadow-none"
      >
        {loading ? "Redirigiendo a Mercado Pago..." : "Regalar"}
      </button>

      {currentGift !== null && currentGift > 0 && (
        <div className="border border-[var(--sage)]/50 bg-[var(--sage)]/10 px-4 py-3 text-center">
          <p className="text-sm text-[var(--sage-dark)]">Ya realizaste un regalo de <span className="font-medium">${currentGift.toLocaleString("es-CL")}</span>. ¡Muchas gracias!</p>
        </div>
      )}
    </div>
  )
}
