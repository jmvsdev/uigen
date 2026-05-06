'use server'
import { prisma } from '@/lib/prisma'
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
  await prisma.deal.create({
    data: {
      contactId: data.contactId,
      stage: data.stage,
      amount: data.amount,
      probability: data.probability,
      equipment: JSON.stringify(data.equipment),
      notes: data.notes,
      closingDate: data.closingDate ? new Date(data.closingDate) : null,
    },
  })
  revalidatePath('/pipeline')
  revalidatePath('/dashboard')
}

export async function moveDeal(id: string, stage: string) {
  await prisma.deal.update({ where: { id }, data: { stage, daysInStage: 0 } })
  revalidatePath('/pipeline')
  revalidatePath('/dashboard')
}
