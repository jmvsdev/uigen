'use client'

import { useState } from 'react'
import { ContactsClient } from './contacts-client'
import { AddContactModal } from './add-contact-modal'

type ContactRow = {
  id: string
  institution: string
  type: string
  city: string
  phone: string
  urgency: string
  lastContact: Date | null
}

export function ContactsPageWrapper({ contacts }: { contacts: ContactRow[] }) {
  const [modalOpen, setModalOpen] = useState(false)

  return (
    <>
      <ContactsClient contacts={contacts} onAdd={() => setModalOpen(true)} />
      <AddContactModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </>
  )
}
