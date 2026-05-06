'use server'
import { prisma } from '@/lib/prisma'
import { revalidatePath } from 'next/cache'

export async function createProject(data: { name: string; userId: string | null }) {
  await prisma.project.create({ data: { name: data.name, userId: data.userId || null } })
  revalidatePath('/projects')
}

export async function deleteProject(id: string) {
  await prisma.project.delete({ where: { id } })
  revalidatePath('/projects')
}
