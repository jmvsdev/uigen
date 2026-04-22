import Link from "next/link"
import { getSession } from "@/lib/auth"
import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { signOut } from "@/actions"

export default async function SurveyLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession()
  if (!session) redirect("/")

  const user = await prisma.user.findUnique({ where: { id: session.userId } })
  if (!user) redirect("/")

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <nav className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link href="/survey" className="font-semibold text-gray-900 hover:text-blue-600 transition-colors">
              Encuestas
            </Link>
            <Link href="/survey/my-submissions" className="text-sm text-gray-600 hover:text-gray-900">
              Mis envíos
            </Link>
            {user.role === "admin" && (
              <Link href="/admin" className="text-sm text-blue-600 font-medium hover:text-blue-800">
                Panel Admin →
              </Link>
            )}
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-gray-500">{user.name ?? user.email}</span>
            <form action={signOut}>
              <button className="text-gray-500 hover:text-red-600 transition-colors">Salir</button>
            </form>
          </div>
        </div>
      </nav>
      <main className="flex-1 max-w-5xl mx-auto w-full px-4 py-6">{children}</main>
    </div>
  )
}
