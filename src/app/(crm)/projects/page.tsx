import { prisma } from '@/lib/prisma'
import { ProjectsClient } from './projects-client'

export default async function ProjectsPage() {
  const [projects, users] = await Promise.all([
    prisma.project.findMany({
      include: { user: { select: { id: true, name: true, email: true } } },
      orderBy: { updatedAt: 'desc' },
    }),
    prisma.user.findMany({
      select: { id: true, name: true, email: true },
      orderBy: { name: 'asc' },
    }),
  ])

  return (
    <ProjectsClient
      projects={projects.map(p => ({
        id: p.id,
        name: p.name,
        userId: p.userId,
        userName: p.user?.name ?? p.user?.email ?? null,
        messageCount: (() => {
          try { return (JSON.parse(p.messages) as unknown[]).length } catch { return 0 }
        })(),
        createdAt: p.createdAt.toISOString(),
        updatedAt: p.updatedAt.toISOString(),
      }))}
      users={users}
    />
  )
}
