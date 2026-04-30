import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { ContactDetailClient } from './contact-detail-client'

export default async function ContactDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  const contact = await prisma.contact.findUnique({
    where: { id },
    include: {
      deals: {
        select: { id: true, stage: true, amount: true },
        orderBy: { createdAt: 'desc' },
      },
      activities: {
        select: { id: true, type: true, date: true, notes: true },
        orderBy: { date: 'desc' },
      },
    },
  })

  if (!contact) notFound()

  return <ContactDetailClient contact={contact} />
}
