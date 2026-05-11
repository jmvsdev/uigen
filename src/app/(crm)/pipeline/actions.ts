'use server'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'
import { revalidatePath } from 'next/cache'

export async function createDeal(data: {
  contactId: string
  stage: string
  amount: number
  probability: number
  equipment: string[]
  notes: string
  closingDate: string | null
}) {
  const session = await getSession()
  await prisma.deal.create({
    data: {
      contactId:   data.contactId,
      stage:       data.stage,
      amount:      data.amount,
      probability: data.probability,
      equipment:   JSON.stringify(data.equipment),
      notes:       data.notes,
      closingDate: data.closingDate ? new Date(data.closingDate) : null,
      sellerId:    session?.userId ?? null,
    },
  })
  revalidatePath('/pipeline')
  revalidatePath('/dashboard')
}

export async function updateDeal(id: string, data: {
  stage: string
  amount: number
  probability: number
  equipment: string[]
  notes: string
  closingDate: string | null
}) {
  await prisma.deal.update({
    where: { id },
    data: {
      stage:       data.stage,
      amount:      data.amount,
      probability: data.probability,
      equipment:   JSON.stringify(data.equipment),
      notes:       data.notes,
      closingDate: data.closingDate ? new Date(data.closingDate) : null,
    },
  })
  revalidatePath('/pipeline')
  revalidatePath('/dashboard')
}

export async function deleteDeal(id: string) {
  await prisma.deal.delete({ where: { id } })
  revalidatePath('/pipeline')
  revalidatePath('/dashboard')
}
