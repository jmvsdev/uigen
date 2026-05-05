'use server'

import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'

export type ContractData = {
  numero: string
  contactId: string
  tipo: string
  estado: string
  fechaInicio: string | null
  fechaVence: string
  monto: number
  moneda: string
  responsable: string
  clausulas: string
  notas: string
  archivoJson: string | null
}

export async function createContract(data: ContractData) {
  await prisma.contract.create({
    data: {
      numero: data.numero,
      contactId: data.contactId,
      tipo: data.tipo,
      estado: data.estado,
      fechaInicio: data.fechaInicio ? new Date(data.fechaInicio) : null,
      fechaVence: new Date(data.fechaVence),
      monto: data.monto,
      moneda: data.moneda,
      responsable: data.responsable,
      clausulas: data.clausulas,
      notas: data.notas,
      archivoJson: data.archivoJson,
    },
  })
  revalidatePath('/contracts')
}

export async function updateContract(id: string, data: ContractData) {
  await prisma.contract.update({
    where: { id },
    data: {
      numero: data.numero,
      contactId: data.contactId,
      tipo: data.tipo,
      estado: data.estado,
      fechaInicio: data.fechaInicio ? new Date(data.fechaInicio) : null,
      fechaVence: new Date(data.fechaVence),
      monto: data.monto,
      moneda: data.moneda,
      responsable: data.responsable,
      clausulas: data.clausulas,
      notas: data.notas,
      archivoJson: data.archivoJson,
    },
  })
  revalidatePath('/contracts')
}

export async function deleteContract(id: string) {
  await prisma.contract.delete({ where: { id } })
  revalidatePath('/contracts')
}
