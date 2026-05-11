'use server'

import bcrypt from 'bcrypt'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { createSession, deleteSession } from '@/lib/auth'

export async function login(
  formData: FormData
): Promise<{ error: string } | never> {
  const email = String(formData.get('email') ?? '').trim()
  const password = String(formData.get('password') ?? '')

  if (!email || !password) {
    return { error: 'Completa todos los campos' }
  }

  const user = await prisma.user.findUnique({ where: { email } })
  if (!user) {
    return { error: 'Correo o contraseña incorrectos' }
  }

  const valid = await bcrypt.compare(password, user.password)
  if (!valid) {
    return { error: 'Correo o contraseña incorrectos' }
  }

  if (!user.isActive) {
    return { error: 'Tu cuenta está desactivada. Contacta al administrador.' }
  }

  await createSession(user.id, user.email, user.role)
  redirect('/dashboard')
}

export async function logout() {
  await deleteSession()
  redirect('/login')
}
