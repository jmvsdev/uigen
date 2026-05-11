import { getScopedPrisma } from '@/lib/prisma-rls'
import { ContractsClient } from './contracts-client'

export default async function ContractsPage() {
  const { db } = await getScopedPrisma()

  const [rawContracts, contacts] = await Promise.all([
    db.contract.findMany({
      orderBy: { fechaVence: 'asc' },
      include: { contact: { select: { institution: true } } },
    }),
    db.contact.findMany({
      orderBy: { institution: 'asc' },
      select: { id: true, institution: true },
    }),
  ])

  const contracts = rawContracts.map(c => ({
    id:            c.id,
    numero:        c.numero,
    tipo:          c.tipo,
    estado:        c.estado,
    fechaInicio:   c.fechaInicio?.toISOString().split('T')[0] ?? null,
    fechaVence:    c.fechaVence.toISOString().split('T')[0],
    monto:         c.monto,
    moneda:        c.moneda,
    responsable:   c.responsable,
    clausulas:     c.clausulas,
    notas:         c.notas,
    archivoJson:   c.archivoJson ?? null,
    contactId:     c.contactId,
    clienteNombre: c.contact.institution,
  }))

  return <ContractsClient contracts={contracts} contacts={contacts} />
}
