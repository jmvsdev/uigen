'use server'

import bcrypt from 'bcrypt'
import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'

async function requireAdmin() {
  const session = await getSession()
  if (!session || session.role !== 'admin') throw new Error('No autorizado')
}

export async function createUser(formData: FormData) {
  await requireAdmin()

  const name     = String(formData.get('name') ?? '').trim()
  const email    = String(formData.get('email') ?? '').trim().toLowerCase()
  const password = String(formData.get('password') ?? '')
  const role     = String(formData.get('role') ?? 'surveyor')

  if (!email || !password) return { error: 'Email y contraseña son requeridos' }
  if (password.length < 6) return { error: 'La contraseña debe tener al menos 6 caracteres' }

  const existing = await prisma.user.findUnique({ where: { email } })
  if (existing) return { error: 'Ya existe un usuario con ese email' }

  await prisma.user.create({
    data: { name: name || null, email, password: await bcrypt.hash(password, 10), role },
  })

  revalidatePath('/admin/users')
  return { success: true }
}

export async function updateUser(id: string, formData: FormData) {
  await requireAdmin()

  const name  = String(formData.get('name') ?? '').trim()
  const email = String(formData.get('email') ?? '').trim().toLowerCase()
  const role  = String(formData.get('role') ?? 'surveyor')

  if (!email) return { error: 'El email es requerido' }

  const conflict = await prisma.user.findFirst({ where: { email, NOT: { id } } })
  if (conflict) return { error: 'Ese email ya está en uso' }

  await prisma.user.update({
    where: { id },
    data: { name: name || null, email, role },
  })

  revalidatePath('/admin/users')
  return { success: true }
}

export async function resetPassword(id: string, formData: FormData) {
  await requireAdmin()

  const password = String(formData.get('password') ?? '')
  if (password.length < 6) return { error: 'La contraseña debe tener al menos 6 caracteres' }

  await prisma.user.update({
    where: { id },
    data: { password: await bcrypt.hash(password, 10) },
  })

  revalidatePath('/admin/users')
  return { success: true }
}

export async function toggleActive(id: string, active: boolean) {
  await requireAdmin()

  const session = await getSession()
  if (session?.userId === id) return { error: 'No puedes desactivarte a ti mismo' }

  await prisma.user.update({ where: { id }, data: { isActive: active } })

  revalidatePath('/admin/users')
  return { success: true }
}
