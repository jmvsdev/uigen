import { getScopedPrisma } from '@/lib/prisma-rls'
import { ProjectsClient } from './projects-client'

export default async function ProjectsPage() {
  const { db } = await getScopedPrisma()

  const [projects, users] = await Promise.all([
    db.project.findMany({
      include: { user: { select: { id: true, name: true, email: true } } },
      orderBy: { updatedAt: 'desc' },
    }),
    db.user.findMany({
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
