import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto"

export const ADMIN_SESSION_SECONDS = 8 * 60 * 60

export function verifyAdminPassword(password: unknown): boolean {
  const expected = process.env.ADMIN_PASSWORD
  if (!expected || typeof password !== "string") return false
  const hash = (value: string) => createHash("sha256").update(value).digest()
  return timingSafeEqual(hash(password), hash(expected))
}

function sign(value: string): string | null {
  const password = process.env.ADMIN_PASSWORD
  if (!password) return null
  return createHmac("sha256", password).update(`matri-admin-session:${value}`).digest("hex")
}

export function createAdminSession(now = Date.now()): string | null {
  const payload = `${Math.floor(now / 1000) + ADMIN_SESSION_SECONDS}.${randomBytes(24).toString("hex")}`
  const signature = sign(payload)
  return signature ? `${payload}.${signature}` : null
}

export function verifyAdminSession(token?: string, now = Date.now()): boolean {
  if (!token || !/^\d+\.[a-f0-9]{48}\.[a-f0-9]{64}$/.test(token)) return false
  const [expires, nonce, signature] = token.split(".")
  if (Number(expires) <= Math.floor(now / 1000)) return false
  const expected = sign(`${expires}.${nonce}`)
  return expected !== null && timingSafeEqual(Buffer.from(signature, "hex"), Buffer.from(expected, "hex"))
}
