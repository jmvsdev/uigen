import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/auth"
import { redirect } from "next/navigation"
import Link from "next/link"

const TIER_CLS: Record<string, string> = {
  high: "text-green-600",
  medium: "text-yellow-600",
  low: "text-gray-500",
}
const TIER_LABEL: Record<string, string> = { high: "Alto", medium: "Medio", low: "Bajo" }

export default async function AdminDashboardPage() {
  const session = await getSession()
  if (!session) redirect("/")

  const now = new Date()
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate())

  const [
    totalSubmissions,
    todaySubmissions,
    pendingValidation,
    totalSurveyors,
    leadsByTier,
    submissionsByStatus,
    recentSubmissions,
  ] = await Promise.all([
    prisma.surveySubmission.count(),
    prisma.surveySubmission.count({ where: { createdAt: { gte: startOfDay } } }),
    prisma.surveySubmission.count({ where: { status: "pending" } }),
    prisma.user.count({ where: { role: "surveyor" } }),
    prisma.lead.groupBy({ by: ["tier"], _count: true }),
    prisma.surveySubmission.groupBy({ by: ["status"], _count: true }),
    prisma.surveySubmission.findMany({
      take: 8,
      orderBy: { createdAt: "desc" },
      include: {
        template: { select: { name: true } },
        surveyor: { select: { name: true, email: true } },
      },
    }),
  ])

  const tierMap: Record<string, number> = { high: 0, medium: 0, low: 0 }
  for (const r of leadsByTier) tierMap[r.tier] = r._count as number

  const statusMap: Record<string, number> = {}
  for (const r of submissionsByStatus) statusMap[r.status] = r._count as number

  const stats = [
    { label: "Total encuestas", value: totalSubmissions },
    { label: "Hoy", value: todaySubmissions },
    { label: "Pendientes validación", value: pendingValidation },
    { label: "Encuestadores", value: totalSurveyors },
  ]

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Dashboard</h1>

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl bg-white border border-gray-200 p-5">
            <p className="text-sm text-gray-500">{s.label}</p>
            <p className="text-3xl font-bold text-gray-900 mt-1">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6 mb-8">
        {/* Leads by tier */}
        <div className="rounded-xl bg-white border border-gray-200 p-5">
          <h2 className="font-semibold text-gray-900 mb-4">Leads por clasificación</h2>
          <div className="space-y-3">
            {(["high", "medium", "low"] as const).map((tier) => {
              const count = tierMap[tier]
              const total = tierMap.high + tierMap.medium + tierMap.low || 1
              const pct = Math.round((count / total) * 100)
              return (
                <div key={tier}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className={`font-medium ${TIER_CLS[tier]}`}>{TIER_LABEL[tier]}</span>
                    <span className="text-gray-500">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-gray-100">
                    <div
                      className={`h-full rounded-full ${
                        tier === "high" ? "bg-green-500" : tier === "medium" ? "bg-yellow-400" : "bg-gray-400"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
          <Link href="/admin/leads" className="mt-4 inline-block text-sm text-blue-600 hover:text-blue-800">
            Ver todos los leads →
          </Link>
        </div>

        {/* Submissions by status */}
        <div className="rounded-xl bg-white border border-gray-200 p-5">
          <h2 className="font-semibold text-gray-900 mb-4">Estado de encuestas</h2>
          <div className="space-y-2">
            {[
              { k: "pending", label: "Pendientes", cls: "bg-blue-100 text-blue-700" },
              { k: "validated", label: "Validadas", cls: "bg-green-100 text-green-700" },
              { k: "rejected", label: "Rechazadas", cls: "bg-red-100 text-red-700" },
            ].map(({ k, label, cls }) => (
              <div key={k} className="flex items-center justify-between">
                <span className={`rounded-full px-3 py-0.5 text-xs font-medium ${cls}`}>{label}</span>
                <span className="font-semibold text-gray-900">{statusMap[k] ?? 0}</span>
              </div>
            ))}
          </div>
          <Link href="/admin/submissions" className="mt-4 inline-block text-sm text-blue-600 hover:text-blue-800">
            Ver encuestas →
          </Link>
        </div>
      </div>

      {/* Recent submissions */}
      <div className="rounded-xl bg-white border border-gray-200 p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-gray-900">Encuestas recientes</h2>
          <Link href="/admin/submissions" className="text-sm text-blue-600 hover:text-blue-800">
            Ver todas
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left py-2 text-gray-500 font-medium">Encuesta</th>
                <th className="text-left py-2 text-gray-500 font-medium">Encuestador</th>
                <th className="text-left py-2 text-gray-500 font-medium">Lead</th>
                <th className="text-left py-2 text-gray-500 font-medium">Estado</th>
                <th className="text-left py-2 text-gray-500 font-medium">Fecha</th>
              </tr>
            </thead>
            <tbody>
              {recentSubmissions.map((s) => (
                <tr key={s.id} className="border-b border-gray-50 hover:bg-gray-50">
                  <td className="py-2 font-medium text-gray-900">{s.template.name}</td>
                  <td className="py-2 text-gray-600">{s.surveyor.name ?? s.surveyor.email}</td>
                  <td className="py-2">
                    <span className={`font-medium ${TIER_CLS[s.leadTier]}`}>{TIER_LABEL[s.leadTier]}</span>
                  </td>
                  <td className="py-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        s.status === "validated"
                          ? "bg-green-100 text-green-700"
                          : s.status === "rejected"
                          ? "bg-red-100 text-red-700"
                          : "bg-blue-100 text-blue-700"
                      }`}
                    >
                      {s.status === "validated" ? "Validado" : s.status === "rejected" ? "Rechazado" : "Pendiente"}
                    </span>
                  </td>
                  <td className="py-2 text-gray-400">
                    {new Date(s.createdAt).toLocaleDateString("es-MX", {
                      day: "numeric",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
