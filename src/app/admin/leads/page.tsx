import { prisma } from "@/lib/prisma"
import { getSession } from "@/lib/auth"
import { redirect } from "next/navigation"
import Link from "next/link"
import { LeadsTable } from "@/components/survey/LeadsTable"

export default async function AdminLeadsPage({
  searchParams,
}: {
  searchParams: Promise<{ tier?: string; status?: string; page?: string }>
}) {
  const session = await getSession()
  if (!session) redirect("/")

  const sp = await searchParams
  const page = Math.max(1, Number(sp.page ?? 1))
  const limit = 20
  const skip = (page - 1) * limit

  const where: Record<string, unknown> = {}
  if (sp.tier) where.tier = sp.tier
  if (sp.status) where.status = sp.status

  const [total, leads] = await Promise.all([
    prisma.lead.count({ where }),
    prisma.lead.findMany({
      where,
      skip,
      take: limit,
      orderBy: [{ tier: "asc" }, { score: "desc" }],
      include: {
        submission: {
          include: {
            template: { select: { name: true } },
            surveyor: { select: { name: true, email: true } },
          },
        },
      },
    }),
  ])

  const pages = Math.ceil(total / limit)

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Leads</h1>
          <p className="text-sm text-gray-500">{total} lead(s) clasificados</p>
        </div>
      </div>

      {/* Tier filters */}
      <div className="flex flex-wrap gap-2 mb-4">
        {[
          { label: "Todos", href: "/admin/leads" },
          { label: "Alto potencial", href: "/admin/leads?tier=high" },
          { label: "Potencial medio", href: "/admin/leads?tier=medium" },
          { label: "Bajo potencial", href: "/admin/leads?tier=low" },
          { label: "Nuevos", href: "/admin/leads?status=new" },
          { label: "Contactados", href: "/admin/leads?status=contacted" },
          { label: "Convertidos", href: "/admin/leads?status=converted" },
        ].map((f) => {
          const current = `/admin/leads${sp.tier ? `?tier=${sp.tier}` : sp.status ? `?status=${sp.status}` : ""}`
          const isActive = f.href === current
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

      <LeadsTable leads={leads} />

      {pages > 1 && (
        <div className="flex gap-2 mt-4 justify-center">
          {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
            <Link
              key={p}
              href={`/admin/leads?page=${p}${sp.tier ? `&tier=${sp.tier}` : ""}${sp.status ? `&status=${sp.status}` : ""}`}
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
