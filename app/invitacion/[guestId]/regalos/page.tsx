import Link from "next/link"
import { GiftSection } from "@/components/GiftSection"
import NavBar from "../NavBar"
import { RevealObserver } from "@/components/RevealObserver"
import { listAllGuests } from "@/lib/notion"
import { getGiftSoldCounts } from "@/lib/gift-options"

const BASE_URL = process.env.BASE_URL || "http://localhost:3000"

async function getGuestData(id: string) {
  const res = await fetch(`${BASE_URL}/api/guest/${id}`, { cache: "no-store" })
  if (!res.ok) return null
  return res.json()
}

export default async function RegalosPage({ params }: { params: Promise<{ guestId: string }> }) {
  const { guestId } = await params
  const [data, allGuests] = await Promise.all([getGuestData(guestId), listAllGuests()])

  if (!data || !data.guest) {
    return (
      <div className="invitation-shell flex min-h-screen items-center justify-center p-4">
        <div className="text-center">
          <h1 className="font-display text-3xl text-[var(--foreground)]">Invitación no encontrada</h1>
          <p className="mt-2 text-[var(--ink-muted)]">El enlace no es válido o ya no está disponible.</p>
        </div>
      </div>
    )
  }

  const { guest, wedding } = data

  const soldCounts = getGiftSoldCounts(wedding?.montosRegalo ?? [], allGuests)

  return (
    <main className="invitation-shell min-h-screen">
      <NavBar basePath={`/invitacion/${guestId}`} />
      <RevealObserver />

      <div className="mx-auto max-w-3xl px-5 sm:px-8">
        <section id="regalos" className="scroll-mt-20 py-20 sm:py-28">
          <GiftSection
            guestId={guestId}
            currentGift={guest.gift}
            montosRegalo={wedding?.montosRegalo ?? []}
            soldCounts={soldCounts}
          />
        </section>

        <div className="mb-20 text-center">
          <Link
            href={`/invitacion/${guestId}`}
            className="inline-block text-[10px] font-semibold uppercase tracking-[0.25em] text-[var(--ink-muted)] transition-colors hover:text-[var(--sage-dark)]"
          >
            ← Volver a la invitación
          </Link>
        </div>

        <footer className="border-t border-[var(--line)] py-12 text-center text-[10px] uppercase tracking-[0.3em] text-[var(--ink-muted)]">Con cariño, Natalia &amp; Robinson</footer>
      </div>
    </main>
  )
}
