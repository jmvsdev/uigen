'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Modal } from '@/components/ui/modal'
import { createContract, updateContract, deleteContract } from './actions'

export type ContractRow = {
  id:            string
  numero:        string
  tipo:          string
  estado:        string
  fechaInicio:   string | null
  fechaVence:    string
  monto:         number
  moneda:        string
  responsable:   string
  clausulas:     string
  notas:         string
  archivoJson:   string | null
  contactId:     string
  clienteNombre: string
}

type ContactOption = { id: string; institution: string }

const TIPOS   = ['Servicios', 'Suministros', 'Arrendamiento', 'Consultoría', 'Otro']
const ESTADOS = ['Activo', 'Por renovar', 'En renovación', 'Vencido', 'Cancelado']

const empty = {
  numero: '', contactId: '', tipo: TIPOS[0], estado: 'Activo',
  fechaInicio: '', fechaVence: '', monto: '', moneda: 'MXN',
  responsable: '', clausulas: '', notas: '',
}

export function ContractFormModal({
  open,
  initial,
  contacts,
  onClose,
}: {
  open:      boolean
  initial?:  ContractRow
  contacts:  ContactOption[]
  onClose:   () => void
}) {
  const isEdit = !!initial
  const [form,    setForm]    = useState(empty)
  const [error,   setError]   = useState('')
  const [loading, setLoading] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    if (open) {
      if (initial) {
        setForm({
          numero:      initial.numero,
          contactId:   initial.contactId,
          tipo:        initial.tipo,
          estado:      initial.estado,
          fechaInicio: initial.fechaInicio ?? '',
          fechaVence:  initial.fechaVence,
          monto:       String(initial.monto),
          moneda:      initial.moneda,
          responsable: initial.responsable,
          clausulas:   initial.clausulas,
          notas:       initial.notas,
        })
      } else {
        setForm(empty)
      }
      setError('')
    }
  }, [open, initial])

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.numero.trim())  { setError('El número de contrato es requerido'); return }
    if (!form.contactId)      { setError('Selecciona un cliente'); return }
    if (!form.fechaVence)     { setError('La fecha de vencimiento es requerida'); return }
    if (!form.monto || isNaN(Number(form.monto))) { setError('Monto inválido'); return }

    setLoading(true)
    setError('')
    const data = {
      numero:      form.numero.trim(),
      contactId:   form.contactId,
      tipo:        form.tipo,
      estado:      form.estado,
      fechaInicio: form.fechaInicio || null,
      fechaVence:  form.fechaVence,
      monto:       Number(form.monto),
      moneda:      form.moneda,
      responsable: form.responsable,
      clausulas:   form.clausulas,
      notas:       form.notas,
      archivoJson: initial?.archivoJson ?? null,
    }
    try {
      if (isEdit) {
        await updateContract(initial!.id, data)
      } else {
        await createContract(data)
      }
      onClose()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al guardar')
    } finally {
      setLoading(false)
    }
  }

  async function handleDelete() {
    if (!window.confirm(`¿Eliminar el contrato ${initial?.numero}? Esta acción no se puede deshacer.`)) return
    setDeleting(true)
    try {
      await deleteContract(initial!.id)
      onClose()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al eliminar')
      setDeleting(false)
    }
  }

  const inputCls = `w-full bg-card border border-border/50 rounded-lg px-3 py-2 text-[12.5px]
    text-ink focus:outline-none focus:border-purple2/50 placeholder:text-muted/50`

  return (
    <Modal open={open} onClose={onClose} title={isEdit ? `Editar ${initial?.numero}` : 'Nuevo contrato'} width="max-w-xl">
      <form onSubmit={handleSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-[11px] text-muted block mb-1">Número *</label>
            <input value={form.numero} onChange={e => set('numero', e.target.value)}
              placeholder="CTR-2026-001" className={inputCls} />
          </div>
          <div>
            <label className="text-[11px] text-muted block mb-1">Tipo *</label>
            <select value={form.tipo} onChange={e => set('tipo', e.target.value)} className={inputCls}>
              {TIPOS.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-[11px] text-muted">Cliente *</label>
            {isEdit && form.contactId && (
              <Link href={`/contacts/${form.contactId}`}
                className="text-[10.5px] text-purple2 hover:underline">
                Ver contacto →
              </Link>
            )}
          </div>
          <select value={form.contactId} onChange={e => set('contactId', e.target.value)} className={inputCls}>
            <option value="">Seleccionar institución...</option>
            {contacts.map(c => <option key={c.id} value={c.id}>{c.institution}</option>)}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-[11px] text-muted block mb-1">Estado</label>
            <select value={form.estado} onChange={e => set('estado', e.target.value)} className={inputCls}>
              {ESTADOS.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[11px] text-muted block mb-1">Responsable</label>
            <input value={form.responsable} onChange={e => set('responsable', e.target.value)}
              placeholder="Nombre del responsable" className={inputCls} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-[11px] text-muted block mb-1">Fecha inicio</label>
            <input type="date" value={form.fechaInicio} onChange={e => set('fechaInicio', e.target.value)}
              className={inputCls} />
          </div>
          <div>
            <label className="text-[11px] text-muted block mb-1">Fecha vencimiento *</label>
            <input type="date" value={form.fechaVence} onChange={e => set('fechaVence', e.target.value)}
              className={inputCls} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-[11px] text-muted block mb-1">Monto *</label>
            <input type="number" value={form.monto} onChange={e => set('monto', e.target.value)}
              placeholder="0" min="0" className={inputCls} />
          </div>
          <div>
            <label className="text-[11px] text-muted block mb-1">Moneda</label>
            <select value={form.moneda} onChange={e => set('moneda', e.target.value)} className={inputCls}>
              <option value="MXN">MXN</option>
              <option value="USD">USD</option>
            </select>
          </div>
        </div>

        <div>
          <label className="text-[11px] text-muted block mb-1">Cláusulas principales</label>
          <textarea value={form.clausulas} onChange={e => set('clausulas', e.target.value)}
            placeholder="Descripción del contrato y condiciones clave..."
            rows={3}
            className={inputCls + ' resize-none'} />
        </div>

        <div>
          <label className="text-[11px] text-muted block mb-1">Notas</label>
          <textarea value={form.notas} onChange={e => set('notas', e.target.value)}
            placeholder="Observaciones internas..."
            rows={2}
            className={inputCls + ' resize-none'} />
        </div>

        {error && <p className="text-[12px] text-[#EF4444]">{error}</p>}

        <div className="flex items-center justify-between pt-2">
          {isEdit ? (
            <button type="button" onClick={handleDelete} disabled={deleting}
              className="text-[12px] text-[#EF4444] hover:underline disabled:opacity-50">
              {deleting ? 'Eliminando...' : 'Eliminar contrato'}
            </button>
          ) : <span />}

          <div className="flex gap-2">
            <button type="button" onClick={onClose}
              className="px-4 py-2 text-[12.5px] text-muted hover:text-ink transition-colors">
              Cancelar
            </button>
            <button type="submit" disabled={loading}
              className="px-4 py-2 bg-purple2 hover:bg-[#8B4DF2] text-white rounded-lg
                text-[12.5px] font-semibold transition-colors disabled:opacity-60">
              {loading ? 'Guardando...' : isEdit ? 'Guardar cambios' : 'Crear contrato'}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  )
}
