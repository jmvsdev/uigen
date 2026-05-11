import { notFound } from 'next/navigation'
import { getScopedPrisma } from '@/lib/prisma-rls'
import { prisma } from '@/lib/prisma'
import { ProjectDetailClient } from './project-detail-client'

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const { db, session } = await getScopedPrisma()

  const project = await db.project.findFirst({
    where: { id },
    include: { user: { select: { id: true, name: true, email: true } } },
  })
  if (!project) notFound()

  const users = await prisma.user.findMany({
    select: { id: true, name: true, email: true },
    orderBy: { name: 'asc' },
  })

  type Message = { id: string; text: string; date: string; userId: string | null; userName: string | null }
  let messages: Message[] = []
  try { messages = JSON.parse(project.messages) } catch { /* */ }

  return (
    <ProjectDetailClient
      project={{
        id:        project.id,
        name:      project.name,
        userId:    project.userId,
        userName:  project.user?.name ?? project.user?.email ?? null,
        createdAt: project.createdAt.toISOString(),
        updatedAt: project.updatedAt.toISOString(),
      }}
      messages={messages}
      users={users}
      currentUserId={session.userId}
      isAdmin={session.role === 'admin'}
    />
  )
}
