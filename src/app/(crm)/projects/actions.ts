'use server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'
import { revalidatePath } from 'next/cache'
import { randomUUID } from 'crypto'

type Message = { id: string; text: string; date: string; userId: string | null; userName: string | null }

function parseMessages(raw: string): Message[] {
  try { return JSON.parse(raw) } catch { return [] }
}

export async function createProject(data: { name: string; userId: string | null }) {
  const session = await getSession()
  await prisma.project.create({
    data: {
      name:   data.name,
      userId: data.userId || session?.userId || null,
    },
  })
  revalidatePath('/projects')
}

export async function updateProject(id: string, formData: FormData) {
  const name   = String(formData.get('name') ?? '').trim()
  const userId = String(formData.get('userId') ?? '') || null
  if (!name) return { error: 'Nombre requerido' }
  await prisma.project.update({ where: { id }, data: { name, userId } })
  revalidatePath('/projects')
  revalidatePath(`/projects/${id}`)
  return { success: true }
}

export async function deleteProject(id: string) {
  await prisma.project.delete({ where: { id } })
  revalidatePath('/projects')
}

export async function addMessage(projectId: string, text: string) {
  const session  = await getSession()
  const project  = await prisma.project.findFirst({ where: { id: projectId }, select: { messages: true } })
  if (!project) return

  const msgs = parseMessages(project.messages)
  msgs.push({
    id:       randomUUID(),
    text:     text.trim(),
    date:     new Date().toISOString(),
    userId:   session?.userId ?? null,
    userName: session?.email ?? null,
  })
  await prisma.project.update({ where: { id: projectId }, data: { messages: JSON.stringify(msgs) } })
  revalidatePath(`/projects/${projectId}`)
}

export async function deleteMessage(projectId: string, messageId: string) {
  const project = await prisma.project.findFirst({ where: { id: projectId }, select: { messages: true } })
  if (!project) return

  const msgs = parseMessages(project.messages).filter(m => m.id !== messageId)
  await prisma.project.update({ where: { id: projectId }, data: { messages: JSON.stringify(msgs) } })
  revalidatePath(`/projects/${projectId}`)
}
