import { getSession } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import Link from "next/link"

const TIER_LABELS: Record<string, { label: string; cls: string }> = {
  high: { label: "Alto", cls: "bg-green-100 text-green-800" },
  medium: { label: "Medio", cls: "bg-yellow-100 text-yellow-800" },
  low: { label: "Bajo", cls: "bg-gray-100 text-gray-600" },
}

const STATUS_LABELS: Record<string, { label: string; cls: string }> = {
  pending: { label: "Pendiente", cls: "bg-blue-100 text-blue-700" },
  validated: { label: "Validado", cls: "bg-green-100 text-green-700" },
  rejected: { label: "Rechazado", cls: "bg-red-100 text-red-700" },
}

export default async function MySubmissionsPage({
  searchParams,
}: {
  searchParams: Promise<{ submitted?: string }>
}) {
  const session = await getSession()
  if (!session) redirect("/")

  const sp = await searchParams
  const justSubmitted = sp.submitted

  const submissions = await prisma.surveySubmission.findMany({
    where: { surveyorId: session.userId },
    orderBy: { createdAt: "desc" },
    include: {
      template: { select: { name: true } },
      _count: { select: { photos: true, answers: true } },
    },
    take: 50,
  })

  return (
    <div>
      {justSubmitted && (
        <div className="mb-6 rounded-xl bg-green-50 border border-green-200 px-5 py-4">
          <p className="font-medium text-green-800">¡Encuesta enviada exitosamente!</p>
          <p className="text-sm text-green-600 mt-0.5">Tu registro ha sido recibido y procesado.</p>
        </div>
      )}

      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Mis envíos</h1>
          <p className="text-sm text-gray-500">{submissions.length} registro(s)</p>
        </div>
        <Link
          href="/survey"
          className="rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 transition-colors"
        >
          Nueva encuesta
        </Link>
      </div>

      {submissions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white p-12 text-center">
          <p className="text-gray-400">No has enviado encuestas aún.</p>
          <Link href="/survey" className="mt-3 inline-block text-sm text-blue-600 hover:text-blue-800">
            Comenzar ahora →
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {submissions.map((s) => {
            const tier = TIER_LABELS[s.leadTier] ?? TIER_LABELS.low
            const status = STATUS_LABELS[s.status] ?? STATUS_LABELS.pending
            return (
              <div
                key={s.id}
                className={`rounded-xl border bg-white p-4 ${
                  justSubmitted === s.id ? "border-green-400 ring-1 ring-green-300" : "border-gray-200"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium text-gray-900">{s.template.name}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {new Date(s.createdAt).toLocaleDateString("es-MX", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                  <div className="flex gap-2 flex-shrink-0">
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${tier.cls}`}>{tier.label}</span>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${status.cls}`}>
                      {status.label}
                    </span>
                  </div>
                </div>
                <div className="mt-3 flex gap-4 text-xs text-gray-400">
                  <span>{s._count.answers} respuestas</span>
                  <span>{s._count.photos} fotos</span>
                  {s.latitude && (
                    <span>
                      GPS: {s.latitude.toFixed(4)}, {s.longitude!.toFixed(4)}
                    </span>
                  )}
                  <span>Score: {s.leadScore}pts</span>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
