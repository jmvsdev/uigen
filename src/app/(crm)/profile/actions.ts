'use server'

import bcrypt from 'bcrypt'
import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'

export async function updateName(formData: FormData) {
  const session = await getSession()
  if (!session) return { error: 'No autorizado' }

  const name = String(formData.get('name') ?? '').trim()
  await prisma.user.update({
    where: { id: session.userId },
    data: { name: name || null },
  })

  revalidatePath('/profile')
  return { success: true }
}

export async function changePassword(formData: FormData) {
  const session = await getSession()
  if (!session) return { error: 'No autorizado' }

  const current    = String(formData.get('current') ?? '')
  const next       = String(formData.get('next') ?? '')
  const confirm    = String(formData.get('confirm') ?? '')

  if (!current || !next) return { error: 'Completa todos los campos' }
  if (next.length < 6)   return { error: 'La nueva contraseña debe tener al menos 6 caracteres' }
  if (next !== confirm)  return { error: 'Las contraseñas no coinciden' }

  const user = await prisma.user.findUnique({ where: { id: session.userId } })
  if (!user) return { error: 'Usuario no encontrado' }

  const valid = await bcrypt.compare(current, user.password)
  if (!valid) return { error: 'La contraseña actual es incorrecta' }

  await prisma.user.update({
    where: { id: session.userId },
    data: { password: await bcrypt.hash(next, 10) },
  })

  return { success: true }
}
