import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/auth"
import { redirect, notFound } from "next/navigation"
import Link from "next/link"
import { ValidationButtons } from "@/components/survey/ValidationButtons"

const TIER_CLS: Record<string, string> = {
  high: "bg-green-100 text-green-800",
  medium: "bg-yellow-100 text-yellow-800",
  low: "bg-gray-100 text-gray-600",
}
const TIER_LABEL: Record<string, string> = { high: "Alto", medium: "Medio", low: "Bajo" }

export default async function SubmissionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getSession()
  if (!session) redirect("/")

  const { id } = await params
  const sub = await prisma.surveySubmission.findUnique({
    where: { id },
    include: {
      template: { include: { fields: { orderBy: { order: "asc" } } } },
      surveyor: { select: { name: true, email: true } },
      photos: true,
      answers: true,
      lead: true,
    },
  })

  if (!sub) notFound()

  const answerMap = new Map(sub.answers.map((a) => [a.fieldId, a.value]))

  return (
    <div className="max-w-3xl mx-auto">
      <Link href="/admin/submissions" className="text-sm text-blue-600 hover:text-blue-800 mb-4 inline-block">
        ← Volver a encuestas
      </Link>

      <div className="rounded-xl bg-white border border-gray-200 p-6 mb-6">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h1 className="text-xl font-bold text-gray-900">{sub.template.name}</h1>
            <p className="text-sm text-gray-500">
              Enviado por {sub.surveyor.name ?? sub.surveyor.email} ·{" "}
              {new Date(sub.createdAt).toLocaleDateString("es-MX", {
                day: "numeric",
                month: "long",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <span className={`rounded-full px-3 py-1 text-sm font-medium ${TIER_CLS[sub.leadTier]}`}>
              Lead {TIER_LABEL[sub.leadTier]}
            </span>
            <span className="text-sm text-gray-500">{sub.leadScore} puntos</span>
          </div>
        </div>

        {/* GPS */}
        {sub.latitude && (
          <div className="flex items-center gap-2 text-sm text-gray-600 mb-4 p-3 bg-blue-50 rounded-lg">
            <span>📍</span>
            <a
              href={`https://www.openstreetmap.org/?mlat=${sub.latitude}&mlon=${sub.longitude}&zoom=17`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:underline"
            >
              {sub.latitude.toFixed(6)}, {sub.longitude!.toFixed(6)} — Ver en mapa
            </a>
          </div>
        )}

        {/* Validation */}
        <ValidationButtons submissionId={sub.id} currentStatus={sub.status} />
      </div>

      {/* Answers */}
      <div className="rounded-xl bg-white border border-gray-200 p-6 mb-6">
        <h2 className="font-semibold text-gray-900 mb-4">Respuestas</h2>
        <div className="space-y-4">
          {sub.template.fields.map((field) => {
            const answer = answerMap.get(field.id) ?? "—"
            return (
              <div key={field.id} className="border-b border-gray-50 pb-3 last:border-0 last:pb-0">
                <p className="text-sm font-medium text-gray-600 mb-1">{field.label}</p>
                {field.fieldType === "photo" && answer !== "—" ? (
                  <img
                    src={answer}
                    alt={field.label}
                    className="rounded-lg max-h-48 object-cover border border-gray-200"
                  />
                ) : (
                  <p className="text-gray-900">{answer}</p>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Photos */}
      {sub.photos.length > 0 && (
        <div className="rounded-xl bg-white border border-gray-200 p-6 mb-6">
          <h2 className="font-semibold text-gray-900 mb-4">Fotos adjuntas</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {sub.photos.map((photo) => (
              <a key={photo.id} href={photo.url} target="_blank" rel="noopener noreferrer">
                <img
                  src={photo.url}
                  alt={photo.originalName}
                  className="rounded-lg w-full h-32 object-cover border border-gray-200 hover:opacity-90 transition-opacity"
                />
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Lead info */}
      {sub.lead && (
        <div className="rounded-xl bg-white border border-gray-200 p-6">
          <h2 className="font-semibold text-gray-900 mb-3">Lead generado</h2>
          <div className="grid sm:grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-gray-500">Clasificación</p>
              <p className={`font-semibold ${TIER_CLS[sub.lead.tier].split(" ")[1]}`}>
                {TIER_LABEL[sub.lead.tier]}
              </p>
            </div>
            <div>
              <p className="text-gray-500">Score</p>
              <p className="font-semibold">{sub.lead.score} pts</p>
            </div>
            <div>
              <p className="text-gray-500">Estado</p>
              <p className="font-semibold capitalize">{sub.lead.status}</p>
            </div>
          </div>
          <Link href="/admin/leads" className="mt-3 inline-block text-sm text-blue-600 hover:text-blue-800">
            Ver en panel de leads →
          </Link>
        </div>
      )}
    </div>
  )
}
