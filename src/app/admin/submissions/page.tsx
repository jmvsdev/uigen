import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/auth"
import { redirect } from "next/navigation"
import Link from "next/link"
import { SubmissionsTable } from "@/components/survey/SubmissionsTable"

export default async function AdminSubmissionsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; tier?: string; page?: string }>
}) {
  const session = await getSession()
  if (!session) redirect("/")

  const sp = await searchParams
  const page = Math.max(1, Number(sp.page ?? 1))
  const limit = 20
  const skip = (page - 1) * limit

  const where: Record<string, unknown> = {}
  if (sp.status) where.status = sp.status
  if (sp.tier) where.leadTier = sp.tier

  const [total, submissions] = await Promise.all([
    prisma.surveySubmission.count({ where }),
    prisma.surveySubmission.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        template: { select: { name: true } },
        surveyor: { select: { name: true, email: true } },
        _count: { select: { photos: true, answers: true } },
      },
    }),
  ])

  const pages = Math.ceil(total / limit)

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Encuestas</h1>
          <p className="text-sm text-gray-500">{total} registro(s) en total</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 mb-4">
        {[
          { label: "Todas", href: "/admin/submissions" },
          { label: "Pendientes", href: "/admin/submissions?status=pending" },
          { label: "Validadas", href: "/admin/submissions?status=validated" },
          { label: "Rechazadas", href: "/admin/submissions?status=rejected" },
          { label: "Lead Alto", href: "/admin/submissions?tier=high" },
          { label: "Lead Medio", href: "/admin/submissions?tier=medium" },
          { label: "Lead Bajo", href: "/admin/submissions?tier=low" },
        ].map((f) => {
          const isActive = f.href === `/admin/submissions${sp.status ? `?status=${sp.status}` : sp.tier ? `?tier=${sp.tier}` : ""}`
          return (
            <Link
              key={f.href}
              href={f.href}
              className={`rounded-full px-3 py-1 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-slate-800 text-white"
                  : "bg-white border border-gray-200 text-gray-600 hover:border-gray-400"
              }`}
            >
              {f.label}
            </Link>
          )
        })}
      </div>

      <SubmissionsTable submissions={submissions} />

      {/* Pagination */}
      {pages > 1 && (
        <div className="flex gap-2 mt-4 justify-center">
          {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
            <Link
              key={p}
              href={`/admin/submissions?page=${p}${sp.status ? `&status=${sp.status}` : ""}${sp.tier ? `&tier=${sp.tier}` : ""}`}
              className={`rounded px-3 py-1 text-sm ${
                p === page ? "bg-slate-800 text-white" : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"
              }`}
            >
              {p}
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
