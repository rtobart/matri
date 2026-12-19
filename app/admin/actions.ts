"use server"

import { cookies } from "next/headers"
import { ADMIN_SESSION_SECONDS, createAdminSession, verifyAdminPassword } from "@/lib/admin-session"

export async function adminLogin(password: string): Promise<boolean> {
  if (verifyAdminPassword(password)) {
    const token = createAdminSession()
    if (!token) return false
    const cookieStore = await cookies()
    cookieStore.set("admin_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: ADMIN_SESSION_SECONDS,
    })
    return true
  }
  return false
}
