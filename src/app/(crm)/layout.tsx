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

  const endOfToday = new Date()
  endOfToday.setHours(23, 59, 59, 999)

  const [user, pendingSurveys, expiringContracts, pendingFollowUps] = await Promise.all([
    prisma.user.findUnique({ where: { id: session.userId }, select: { name: true } }),
    db.surveySubmission.count({ where: { status: 'pending' } }),
    db.contract.count({ where: { fechaVence: { lte: in60 }, estado: { not: 'Cancelado' } } }),
    db.contact.count({ where: { nextFollowUp: { not: null, lte: endOfToday } } }),
  ])

  return (
    <Shell
      session={session}
      userName={user?.name ?? null}
      badges={{ surveys: pendingSurveys, contracts: expiringContracts, followUps: pendingFollowUps }}
    >
      {children}
    </Shell>
  )
}
