import { prisma } from '@/lib/prisma'
import { ContactsPageWrapper } from './contacts-page-wrapper'

export default async function ContactsPage() {
  const contacts = await prisma.contact.findMany({
    orderBy: { institution: 'asc' },
    select: {
      id: true,
      institution: true,
      type: true,
      city: true,
      phone: true,
      urgency: true,
      lastContact: true,
    },
  })

  return <ContactsPageWrapper contacts={contacts} />
}
