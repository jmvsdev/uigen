import { notFound, redirect } from "next/navigation"
import { getSession } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { SurveyForm } from "@/components/survey/SurveyForm"
import Link from "next/link"

export default async function SurveyPage({ params }: { params: Promise<{ templateId: string }> }) {
  const session = await getSession()
  if (!session) redirect("/")

  const { templateId } = await params
  const template = await prisma.surveyTemplate.findUnique({
    where: { id: templateId, isActive: true },
    include: { fields: { orderBy: { order: "asc" } } },
  })

  if (!template) notFound()

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6">
        <Link href="/survey" className="text-sm text-blue-600 hover:text-blue-800 mb-3 inline-block">
          ← Volver a encuestas
        </Link>
        <h1 className="text-2xl font-bold text-gray-900">{template.name}</h1>
        {template.description && <p className="text-gray-500 mt-1">{template.description}</p>}
        <p className="text-sm text-gray-400 mt-2">{template.fields.length} preguntas</p>
      </div>
      <SurveyForm template={template} />
    </div>
  )
}
