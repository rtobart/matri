"use client"

import { useState, useEffect, useCallback } from "react"
import type { GiftOption } from "@/types/guest"
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core"
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"

let idCounter = 0
function nextId() {
  return `gift-opt-${++idCounter}`
}

type GiftOptionWithId = GiftOption & { _id: string }

function SortableRow({
  opt,
  soldCount,
  onRemove,
  onUpdate,
}: {
  opt: GiftOptionWithId
  soldCount: number
  onRemove: () => void
  onUpdate: (field: keyof GiftOption, value: string | number | undefined) => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: opt._id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  }

  return (
    <div
      ref={setNodeRef}
      style={{ ...style, touchAction: "none" }}
      data-testid="gift-option-row"
      data-id={opt._id}
      className="bg-white border border-gray-100 rounded-xl p-3 flex flex-col sm:flex-row sm:items-center gap-3"
    >
      {/* Drag handle */}
      <button
        {...attributes}
        {...listeners}
        aria-label="Arrastrar para reordenar"
        style={{ touchAction: "none" }}
        className="cursor-grab text-gray-400 hover:text-gray-600 px-1 py-1.5 select-none shrink-0"
      >
        ⠿
      </button>

      {/* Monto + Etiqueta */}
      <div className="flex gap-2 flex-1 min-w-0">
        <input
          type="number"
          value={opt.amount}
          onChange={(e) => onUpdate("amount", parseInt(e.target.value) || 0)}
          className="w-28 px-3 py-1.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-300"
          placeholder="Monto"
        />
        <input
          type="text"
          value={opt.label}
          onChange={(e) => onUpdate("label", e.target.value)}
          className="flex-1 min-w-0 px-3 py-1.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-300"
          placeholder="Etiqueta"
        />
      </div>

      {/* Stock + vendidos */}
      <div className="flex items-center gap-2">
        <span className="text-sm text-gray-500 whitespace-nowrap">
          {soldCount} vendidos /
        </span>
        <input
          type="number"
          value={opt.stock ?? ""}
          onChange={(e) => {
            const val = e.target.value === "" ? undefined : parseInt(e.target.value)
            onUpdate("stock", val)
          }}
          className="w-20 px-3 py-1.5 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-rose-300"
          placeholder="∞"
          min={1}
          aria-label="Existencias"
        />
        <span className="text-sm text-gray-400">{opt.stock != null ? opt.stock : "∞"}</span>
      </div>

      {/* Eliminar */}
      <button
        onClick={onRemove}
        aria-label="Eliminar opción"
        className="self-end sm:self-auto px-3 py-1.5 rounded-lg bg-red-50 text-red-500 text-sm hover:bg-red-100 transition-colors shrink-0"
      >
        Eliminar
      </button>
    </div>
  )
}

export default function GiftOptionsTab() {
  const [options, setOptions] = useState<GiftOptionWithId[]>([])
  const [soldCounts, setSoldCounts] = useState<Record<string, number>>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 250,
        tolerance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  useEffect(() => {
    fetch("/api/admin/gift-options")
      .then((r) => r.json())
      .then((data) => {
        const opts = (data.options ?? []) as GiftOption[]
        setOptions(opts.map((o) => ({ ...o, _id: nextId() })))
        setSoldCounts(data.soldCounts ?? {})
        setLoading(false)
      })
  }, [])

  function addOption() {
    setOptions((prev) => [...prev, { amount: 0, label: "", _id: nextId() }])
  }

  function removeOption(id: string) {
    setOptions((prev) => prev.filter((o) => o._id !== id))
  }

  function updateOption(id: string, field: keyof GiftOption, value: string | number | undefined) {
    setOptions((prev) =>
      prev.map((o) => (o._id === id ? { ...o, [field]: value } : o))
    )
  }

  const saveOptions = useCallback(async (opts: GiftOptionWithId[]) => {
    setSaving(true)
    await fetch("/api/admin/gift-options", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ options: opts.map(({ _id, ...rest }) => rest) }),
    })
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }, [])

  async function save() {
    await saveOptions(options)
  }

  async function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return

    setOptions((prev) => {
      const oldIndex = prev.findIndex((o) => o._id === active.id)
      const newIndex = prev.findIndex((o) => o._id === over.id)
      const reordered = arrayMove(prev, oldIndex, newIndex)
      saveOptions(reordered)
      return reordered
    })
  }

  if (loading) {
    return <p className="text-gray-400 text-sm">Cargando opciones de regalo...</p>
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-lg font-medium text-gray-700">Opciones de Regalo</h2>
          <p className="text-sm text-gray-400">
            Define los montos preset que verán los invitados al elegir un regalo.
          </p>
        </div>
        <div
          role="status"
          aria-live="polite"
          aria-label="Total de regalos"
          className="flex w-fit items-center gap-3 rounded-xl border border-gray-100 bg-white px-4 py-3 shadow-sm"
        >
          <span className="text-xs uppercase tracking-wide text-gray-400">Total de regalos</span>
          <span className="text-2xl font-semibold text-gray-800">{options.length}</span>
        </div>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext items={options.map((o) => o._id)} strategy={verticalListSortingStrategy}>
          <div className="space-y-2">
            {options.map((opt) => (
              <SortableRow
                key={opt._id}
                opt={opt}
                soldCount={soldCounts[opt.label] ?? soldCounts[String(opt.amount)] ?? 0}
                onRemove={() => removeOption(opt._id)}
                onUpdate={(field, value) => updateOption(opt._id, field, value)}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>

      <div className="flex flex-wrap items-center gap-3">
        <button
          onClick={addOption}
          className="px-4 py-2 rounded-lg bg-stone-100 text-stone-600 text-sm font-medium hover:bg-stone-200 transition-colors"
        >
          Agregar opción
        </button>
        <button
          onClick={save}
          disabled={saving}
          className="px-4 py-2 rounded-lg bg-rose-500 text-white text-sm font-medium hover:bg-rose-600 transition-colors disabled:opacity-50"
        >
          {saving ? "Guardando..." : "Guardar"}
        </button>
        {saved && (
          <span className="text-sm text-green-600 font-medium">¡Guardado!</span>
        )}
      </div>
    </div>
  )
}
