import { getScopedPrisma } from '@/lib/prisma-rls'
import { ContactsPageWrapper } from './contacts-page-wrapper'

export default async function ContactsPage() {
  const { db } = await getScopedPrisma()

  const contacts = await db.contact.findMany({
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
