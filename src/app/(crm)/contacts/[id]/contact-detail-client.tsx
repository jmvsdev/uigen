'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Modal } from '@/components/ui/modal'
import { Chip, URGENCY_COLORS } from '@/components/ui/chip'
import { Icon } from '@/components/ui/icon'
import { updateContact, createActivity } from '../actions'

type Contact = {
  id: string
  institution: string
  type: string
  city: string
  phone: string
  email: string
  address: string
  contactName: string
  contactTitle: string
  urgency: string
  nivelAtencion: string
  lastContact: Date | null
  firstContact: Date | null
  deals: { id: string; stage: string; amount: number }[]
  activities: { id: string; type: string; date: Date; notes: string }[]
}

const TYPES = ['Hospital privado', 'Clínica', 'Consultorio']
const CITIES = [
  'Apodaca', 'Cadereyta Jiménez', 'García', 'General Escobedo',
  'Guadalupe', 'Juárez', 'Monterrey', 'San Nicolás de los Garza',
  'San Pedro Garza García', 'Santa Catarina', 'Santiago',
]

const ACTIVITY_ICONS: Record<string, string> = {
  call: 'phone', email: 'mail', visit: 'visit', note: 'note',
}

function fmtDate(d: Date | null): string {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' })
}

const today = new Date().toISOString().split('T')[0]

export function ContactDetailClient({ contact: initial }: { contact: Contact }) {
  const [contact, setContact] = useState(initial)
  const [editOpen, setEditOpen] = useState(false)
  const [actOpen, setActOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const router = useRouter()

  async function handleEdit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSaving(true)
    await updateContact(contact.id, new FormData(e.currentTarget))
    setSaving(false)
    setEditOpen(false)
    router.refresh()
  }

  async function handleActivity(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSaving(true)
    await createActivity(contact.id, new FormData(e.currentTarget))
    setSaving(false)
    setActOpen(false)
    router.refresh()
  }

  const inputClass = `w-full bg-card border border-border/50 rounded-lg px-3 py-2 text-[12.5px]
    text-ink focus:outline-none focus:border-purple2/50`

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-[18px] font-semibold leading-tight">{contact.institution}</h1>
          <div className="flex items-center gap-2 mt-1.5">
            <span className="text-[12px] text-muted">{contact.type} · {contact.city}</span>
            <Chip color={URGENCY_COLORS[contact.urgency] ?? '#8888AA'}>
              {contact.urgency}
            </Chip>
          </div>
        </div>
        <button onClick={() => setEditOpen(true)}
          className="flex items-center gap-1.5 text-[12.5px] text-muted hover:text-ink
            border border-border/50 rounded-lg px-3 py-1.5 transition-colors">
          <Icon name="edit" size={13} /> Editar
        </button>
      </div>

      {/* Info grid */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-panel border border-border/30 rounded-xl p-4 space-y-3">
          <h3 className="text-[11px] text-muted uppercase tracking-wider">Datos de contacto</h3>
          {contact.phone && (
            <div className="flex items-center gap-2 text-[12.5px]">
              <Icon name="phone" size={13} className="text-muted shrink-0" />
              {contact.phone}
            </div>
          )}
          {contact.email && (
            <div className="flex items-center gap-2 text-[12.5px]">
              <Icon name="mail" size={13} className="text-muted shrink-0" />
              {contact.email}
            </div>
          )}
          {contact.address && (
            <p className="text-[12px] text-muted">{contact.address}</p>
          )}
          {contact.contactName && (
            <div className="pt-2 border-t border-border/30">
              <div className="text-[12.5px] font-medium">{contact.contactName}</div>
              {contact.contactTitle && (
                <div className="text-[11px] text-muted">{contact.contactTitle}</div>
              )}
            </div>
          )}
        </div>

        <div className="bg-panel border border-border/30 rounded-xl p-4 space-y-3">
          <h3 className="text-[11px] text-muted uppercase tracking-wider">Historial</h3>
          <div className="flex items-center gap-2 text-[12px]">
            <Icon name="calendar" size={13} className="text-muted" />
            <span className="text-muted">Primer contacto:</span>
            <span>{fmtDate(contact.firstContact)}</span>
          </div>
          <div className="flex items-center gap-2 text-[12px]">
            <Icon name="calendar" size={13} className="text-muted" />
            <span className="text-muted">Último contacto:</span>
            <span>{fmtDate(contact.lastContact)}</span>
          </div>
          <div className="flex items-center gap-2 text-[12px]">
            <span className="text-muted">Deals activos:</span>
            <span className="font-medium">{contact.deals.length}</span>
          </div>
        </div>
      </div>

      {/* Activities */}
      <div className="bg-panel border border-border/30 rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-[11px] text-muted uppercase tracking-wider">Actividades</h3>
          <button onClick={() => setActOpen(true)}
            className="flex items-center gap-1 text-[11.5px] text-muted hover:text-ink border border-border/40 rounded-md px-2 py-1 transition-colors">
            <Icon name="plus" size={12} /> Registrar
          </button>
        </div>
        {contact.activities.length === 0 ? (
          <p className="text-[12px] text-muted">Sin actividades registradas</p>
        ) : (
          <div className="space-y-2">
            {contact.activities.map(a => (
              <div key={a.id} className="flex items-start gap-3 py-2 border-b border-border/20 last:border-0">
                <Icon name={ACTIVITY_ICONS[a.type] ?? 'note'} size={14} className="text-muted shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <div className="text-[12px] font-medium capitalize">{a.type}</div>
                  {a.notes && <div className="text-[11.5px] text-muted mt-0.5">{a.notes}</div>}
                </div>
                <div className="text-[10.5px] text-muted shrink-0">{fmtDate(a.date)}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Activity modal */}
      <Modal open={actOpen} onClose={() => setActOpen(false)} title="Registrar actividad">
        <form onSubmit={handleActivity} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] text-muted block mb-1">Tipo *</label>
              <select name="type" required className={inputClass}>
                <option value="call">Llamada</option>
                <option value="email">Email</option>
                <option value="visit">Visita</option>
                <option value="meeting">Reunión</option>
                <option value="note">Nota</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] text-muted block mb-1">Fecha *</label>
              <input name="date" type="date" required defaultValue={today} className={inputClass} />
            </div>
          </div>
          <div>
            <label className="text-[11px] text-muted block mb-1">Notas</label>
            <textarea name="notes" rows={3} className={inputClass + ' resize-none'} placeholder="Describe la actividad..." />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setActOpen(false)}
              className="px-4 py-2 text-[12.5px] text-muted hover:text-ink">
              Cancelar
            </button>
            <button type="submit" disabled={saving}
              className="px-4 py-2 bg-purple2 hover:bg-[#8B4DF2] text-white rounded-lg
                text-[12.5px] font-semibold disabled:opacity-60">
              {saving ? 'Guardando...' : 'Guardar'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit modal */}
      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Editar institución">
        <form onSubmit={handleEdit} className="space-y-4">
          <div>
            <label className="text-[11px] text-muted block mb-1">Institución *</label>
            <input name="institution" required defaultValue={contact.institution} className={inputClass} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] text-muted block mb-1">Tipo *</label>
              <select name="type" required defaultValue={contact.type} className={inputClass}>
                {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="text-[11px] text-muted block mb-1">Ciudad *</label>
              <select name="city" required defaultValue={contact.city} className={inputClass}>
                {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] text-muted block mb-1">Teléfono</label>
              <input name="phone" defaultValue={contact.phone} className={inputClass} />
            </div>
            <div>
              <label className="text-[11px] text-muted block mb-1">Email</label>
              <input name="email" defaultValue={contact.email} className={inputClass} />
            </div>
          </div>
          <div>
            <label className="text-[11px] text-muted block mb-1">Nombre del contacto</label>
            <input name="contactName" defaultValue={contact.contactName} className={inputClass} />
          </div>
          <div>
            <label className="text-[11px] text-muted block mb-1">Cargo</label>
            <input name="contactTitle" defaultValue={contact.contactTitle} className={inputClass} />
          </div>
          <div>
            <label className="text-[11px] text-muted block mb-1">Urgencia</label>
            <select name="urgency" defaultValue={contact.urgency} className={inputClass}>
              <option value="sin calificar">Sin calificar</option>
              <option value="frio">Frío</option>
              <option value="tibio">Tibio</option>
              <option value="caliente">Caliente</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setEditOpen(false)}
              className="px-4 py-2 text-[12.5px] text-muted hover:text-ink">
              Cancelar
            </button>
            <button type="submit" disabled={saving}
              className="px-4 py-2 bg-purple2 hover:bg-[#8B4DF2] text-white rounded-lg
                text-[12.5px] font-semibold disabled:opacity-60">
              {saving ? 'Guardando...' : 'Guardar'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
