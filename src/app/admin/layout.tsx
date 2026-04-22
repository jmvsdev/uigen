import Link from "next/link"
import { getSession } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { signOut } from "@/actions"

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession()
  if (!session) redirect("/")

  const user = await prisma.user.findUnique({ where: { id: session.userId } })
  if (!user || user.role !== "admin") redirect("/survey")

  const navLinks = [
    { href: "/admin", label: "Dashboard" },
    { href: "/admin/map", label: "Mapa en vivo" },
    { href: "/admin/submissions", label: "Encuestas" },
    { href: "/admin/leads", label: "Leads" },
  ]

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <nav className="bg-slate-900 text-white sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <span className="font-bold text-white">Admin</span>
            {navLinks.map((l) => (
              <Link key={l.href} href={l.href} className="text-sm text-slate-300 hover:text-white transition-colors">
                {l.label}
              </Link>
            ))}
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-slate-400">{user.name ?? user.email}</span>
            <Link href="/survey" className="text-slate-400 hover:text-white">
              App
            </Link>
            <form action={signOut}>
              <button className="text-slate-400 hover:text-red-400 transition-colors">Salir</button>
            </form>
          </div>
        </div>
      </nav>
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 py-6">{children}</main>
    </div>
  )
}
