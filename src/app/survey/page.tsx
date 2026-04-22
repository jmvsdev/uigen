import Link from "next/link"
import { getSession } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"

export default async function SurveyListPage() {
  const session = await getSession()
  if (!session) redirect("/")

  const templates = await prisma.surveyTemplate.findMany({
    where: { isActive: true },
    include: { _count: { select: { fields: true, submissions: true } } },
    orderBy: { createdAt: "desc" },
  })

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-1">Encuestas disponibles</h1>
      <p className="text-gray-500 text-sm mb-6">Selecciona un formulario para comenzar la captura de datos.</p>

      {templates.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 bg-white p-12 text-center">
          <p className="text-gray-400">No hay encuestas activas en este momento.</p>
          <p className="text-sm text-gray-400 mt-1">Contacta al administrador para crear formularios.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {templates.map((t) => (
            <Link
              key={t.id}
              href={`/survey/${t.id}`}
              className="block rounded-xl border border-gray-200 bg-white p-5 hover:border-blue-400 hover:shadow-md transition-all group"
            >
              <h2 className="font-semibold text-gray-900 group-hover:text-blue-600 mb-1">{t.name}</h2>
              {t.description && <p className="text-sm text-gray-500 mb-3">{t.description}</p>}
              <div className="flex gap-4 text-xs text-gray-400">
                <span>{t._count.fields} preguntas</span>
                <span>{t._count.submissions} envíos</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
