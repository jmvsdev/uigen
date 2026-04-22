import { NextRequest, NextResponse } from "next/server"
import { verifySession } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function requireAuth(req: NextRequest) {
  const session = await verifySession(req)
  if (!session) {
    return { session: null, user: null, error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) }
  }
  const user = await prisma.user.findUnique({ where: { id: session.userId } })
  if (!user) {
    return { session: null, user: null, error: NextResponse.json({ error: "User not found" }, { status: 401 }) }
  }
  return { session, user, error: null }
}

export async function requireAdmin(req: NextRequest) {
  const result = await requireAuth(req)
  if (result.error) return result
  if (result.user!.role !== "admin") {
    return { session: null, user: null, error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) }
  }
  return result
}
