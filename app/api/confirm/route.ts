import { NextRequest, NextResponse } from "next/server"
import { saveGuestResponse } from "@/lib/guest-response"

export async function PUT(request: NextRequest) {
  let body
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "JSON inválido" }, { status: 400 })
  }
  try {
    const result = await saveGuestResponse(body)
    return NextResponse.json(result.error ? { error: result.error } : { success: true }, { status: result.status })
  } catch {
    return NextResponse.json({ error: "No se pudo guardar la respuesta" }, { status: 500 })
  }
}
