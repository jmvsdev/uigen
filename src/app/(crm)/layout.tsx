import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { getScopedPrisma } from '@/lib/prisma-rls'
import { Shell } from '@/components/shell'

export default async function CRMLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await getSession()
  if (!session) redirect('/login')

  const { db } = await getScopedPrisma()
  const in60 = new Date(Date.now() + 60 * 86400000)

  const [user, pendingSurveys, expiringContracts] = await Promise.all([
    prisma.user.findUnique({ where: { id: session.userId }, select: { name: true } }),
    db.surveySubmission.count({ where: { status: 'pending' } }),
    db.contract.count({ where: { fechaVence: { lte: in60 }, estado: { not: 'Cancelado' } } }),
  ])

  return (
    <Shell
      session={session}
      userName={user?.name ?? null}
      badges={{ surveys: pendingSurveys, contracts: expiringContracts }}
    >
      {children}
    </Shell>
  )
}
