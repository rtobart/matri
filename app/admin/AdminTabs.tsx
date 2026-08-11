"use client"

import { useState } from "react"
import type { GuestData } from "@/types/guest"
import AdminTable from "./AdminTable"
import GiftOptionsTab from "./GiftOptionsTab"

type Tab = "invitados" | "regalos"

export default function AdminTabs({ guests }: { guests: GuestData[] }) {
  const [activeTab, setActiveTab] = useState<Tab>("invitados")

  return (
    <div>
      <div className="flex gap-1 mb-6 border-b border-gray-100">
        <button
          role="tab"
          aria-selected={activeTab === "invitados"}
          onClick={() => setActiveTab("invitados")}
          className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${
            activeTab === "invitados"
              ? "bg-white border border-b-white border-gray-100 text-rose-600"
              : "text-gray-500 hover:text-gray-700"
          }`}
        >
          Invitados
        </button>
        <button
          role="tab"
          aria-selected={activeTab === "regalos"}
          onClick={() => setActiveTab("regalos")}
          className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors ${
            activeTab === "regalos"
              ? "bg-white border border-b-white border-gray-100 text-rose-600"
              : "text-gray-500 hover:text-gray-700"
          }`}
        >
          Regalos
        </button>
      </div>

      {activeTab === "invitados" && <AdminTable guests={guests} />}
      {activeTab === "regalos" && <GiftOptionsTab />}
    </div>
  )
}
