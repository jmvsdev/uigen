import { NextRequest } from "next/server"
import { prisma } from "@/lib/prisma"
import { requireAdmin } from "@/lib/survey/auth-helpers"

// GET /api/admin/locations/stream — SSE stream of surveyor locations
// Sends an event every 5 seconds with the latest snapshot.
export async function GET(req: NextRequest) {
  const { error } = await requireAdmin(req)
  if (error) return error

  const encoder = new TextEncoder()

  const stream = new ReadableStream({
    async start(controller) {
      const send = async () => {
        const surveyors = await prisma.user.findMany({
          where: { role: "surveyor" },
          select: {
            id: true,
            name: true,
            email: true,
            locations: { orderBy: { recordedAt: "desc" }, take: 1 },
          },
        })

        const data = surveyors.map((s) => ({
          id: s.id,
          name: s.name ?? s.email,
          email: s.email,
          location: s.locations[0] ?? null,
        }))

        const message = `data: ${JSON.stringify(data)}\n\n`
        controller.enqueue(encoder.encode(message))
      }

      // Send immediately, then on interval
      await send()
      const interval = setInterval(async () => {
        try {
          await send()
        } catch {
          clearInterval(interval)
          controller.close()
        }
      }, 5000)

      req.signal.addEventListener("abort", () => {
        clearInterval(interval)
        controller.close()
      })
    },
  })

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  })
}
