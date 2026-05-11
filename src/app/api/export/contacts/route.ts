import { NextRequest, NextResponse } from 'next/server'
import { Prisma } from '@/generated/prisma'
import { getSession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

function esc(v: unknown): string {
  return `"${String(v ?? '').replace(/"/g, '""')}"`
}

function fmtDate(d: Date | null | undefined): string {
  if (!d) return ''
  return new Date(d).toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

export async function GET(req: NextRequest) {
  const session = await getSession()
  if (!session) return new NextResponse('No autorizado', { status: 401 })

  const { searchParams } = req.nextUrl
  const idsParam = searchParams.get('ids') ?? ''
  const ids      = idsParam ? idsParam.split(',').filter(Boolean) : null
  const type     = searchParams.get('type')    ?? ''
  const city     = searchParams.get('city')    ?? ''
  const urgency  = searchParams.get('urgency') ?? ''
  const search   = searchParams.get('search')  ?? ''

  const scopeFilter: Prisma.ContactWhereInput = session.role !== 'admin'
    ? { OR: [{ sellerId: session.userId }, { sellerId: null }] }
    : {}

  const where: Prisma.ContactWhereInput = ids
    ? { ...scopeFilter, id: { in: ids } }
    : {
        ...scopeFilter,
        ...(type    ? { type }    : {}),
        ...(city    ? { city }    : {}),
        ...(urgency ? { urgency } : {}),
        ...(search  ? { institution: { contains: search } } : {}),
      }

  const contacts = await prisma.contact.findMany({
    where,
    select: {
      institution:  true,
      type:         true,
      city:         true,
      phone:        true,
      email:        true,
      address:      true,
      contactName:  true,
      contactTitle: true,
      urgency:      true,
      firstContact: true,
      lastContact:  true,
      seller:       { select: { name: true, email: true } },
      _count:       { select: { deals: true, activities: true } },
    },
    orderBy: { institution: 'asc' },
  })

  const HEADERS = [
    'Institución', 'Tipo', 'Ciudad', 'Teléfono', 'Email', 'Dirección',
    'Nombre contacto', 'Cargo', 'Urgencia',
    'Primer contacto', 'Último contacto',
    'Responsable', 'Negocios', 'Actividades',
  ]

  const rows = contacts.map(c => [
    c.institution, c.type, c.city,
    c.phone, c.email, c.address,
    c.contactName, c.contactTitle, c.urgency,
    fmtDate(c.firstContact), fmtDate(c.lastContact),
    c.seller?.name ?? c.seller?.email ?? '',
    c._count.deals, c._count.activities,
  ])

  const csv = '﻿' + [HEADERS, ...rows]
    .map(row => row.map(esc).join(','))
    .join('\r\n')

  return new NextResponse(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="contactos.csv"',
    },
  })
}
