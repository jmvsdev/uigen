'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Modal } from '@/components/ui/modal'
import { Chip, URGENCY_COLORS } from '@/components/ui/chip'
import { Icon } from '@/components/ui/icon'
import Link from 'next/link'
import { updateContact, createActivity } from '../actions'
import { createDeal } from '@/app/(crm)/pipeline/actions'

type Deal = {
  id: string
  stage: string
  amount: number
  probability: number
  equipment: string
  notes: string
  closingDate: string | null
}

type Contract = {
  id: string
  numero: string
  tipo: string
  estado: string
  monto: number
  moneda: string
  fechaVence: string
}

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
  deals: Deal[]
  activities: { id: string; type: string; date: Date; notes: string }[]
  contracts: Contract[]
}

const TYPES  = ['Hospital privado', 'Clínica', 'Consultorio']
const CITIES = [
  'Apodaca', 'Cadereyta Jiménez', 'García', 'General Escobedo',
  'Guadalupe', 'Juárez', 'Monterrey', 'San Nicolás de los Garza',
  'San Pedro Garza García', 'Santa Catarina', 'Santiago',
]
const EQUIPMENT_OPTIONS: Record<string, string> = {
  ultrasonido: 'Ultrasonido', monitor: 'Monitor', ventilador: 'Ventilador',
  rayos: 'Rayos X', desfibrilador: 'Desfibrilador',
}
const STAGE_COLOR: Record<string, string> = {
  prospect: '#8888AA', qualified: '#3B82F6', proposal: '#F59E0B',
  negotiation: '#7C3AED', won: '#10B981', lost: '#EF4444',
}
const STAGE_LABEL: Record<string, string> = {
  prospect: 'Prospecto', qualified: 'Calificado', proposal: 'Propuesta',
  negotiation: 'Negociación', won: 'Ganado', lost: 'Perdido',
}
const ESTADO_COLOR: Record<string, string> = {
  'Activo': '#10B981', 'Por renovar': '#F59E0B', 'En renovación': '#3B82F6',
  'Vencido': '#EF4444', 'Cancelado': '#8888AA',
}
const ACTIVITY_ICONS: Record<string, string> = {
  call: 'phone', email: 'mail', visit: 'visit', note: 'note', meeting: 'contacts',
}
const ACTIVITY_LABEL: Record<string, string> = {
  call: 'Llamada', email: 'Email', visit: 'Visita', note: 'Nota', meeting: 'Reunión',
}

function fmtMXN(n: number) {
  if (n >= 1_000_000) return '$' + (n / 1_000_000).toFixed(1) + 'M'
  if (n >= 1_000)     return '$' + (n / 1_000).toFixed(0) + 'K'
  return '$' + n.toLocaleString('es-MX')
}

function fmtDate(d: Date | string | null): string {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' })
}

function diasRestantes(fechaVence: string) {
  return Math.ceil((new Date(fechaVence).getTime() - Date.now()) / 86400000)
}

function ProbBar({ value }: { value: number }) {
  const color = value >= 75 ? '#10B981' : value >= 50 ? '#F59E0B' : '#8888AA'
  return (
    <div className="flex items-center gap-1.5">
      <div className="flex-1 h-1 bg-[#1A1A2E] rounded-full overflow-hidden">
        <div className="h-full rounded-full" style={{ width: `${value}%`, background: color }} />
      </div>
      <span className="text-[10px]" style={{ color }}>{value}%</span>
    </div>
  )
}

const today = new Date().toISOString().split('T')[0]
const inputClass = `w-full bg-card border border-border/50 rounded-lg px-3 py-2 text-[12.5px]
  text-ink focus:outline-none focus:border-purple2/50`

export function ContactDetailClient({ contact: initial }: { contact: Contact }) {
  const [contact, setContact] = useState(initial)
  const [editOpen, setEditOpen]   = useState(false)
  const [actOpen, setActOpen]     = useState(false)
  const [dealOpen, setDealOpen]   = useState(false)
  const [saving, setSaving]       = useState(false)
  const [dealEquip, setDealEquip] = useState<string[]>([])
  const [dealStage, setDealStage] = useState('prospect')
  const router = useRouter()

  const PROB_BY_STAGE: Record<string, number> = {
    prospect: 10, qualified: 25, proposal: 50, negotiation: 75, won: 100, lost: 0,
  }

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

  async function handleDeal(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    setSaving(true)
    await createDeal({
      contactId:   contact.id,
      stage:       dealStage,
      amount:      Number(fd.get('amount')),
      probability: PROB_BY_STAGE[dealStage] ?? 10,
      equipment:   dealEquip,
      notes:       String(fd.get('notes') ?? ''),
      closingDate: String(fd.get('closingDate') ?? '') || null,
    })
    setSaving(false)
    setDealOpen(false)
    setDealEquip([])
    setDealStage('prospect')
    router.refresh()
  }

  const activeDeals = contact.deals.filter(d => !['won', 'lost'].includes(d.stage))
  const pipelineTotal = activeDeals.reduce((s, d) => s + d.amount, 0)

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-5">

      {/* Breadcrumb */}
      <div>
        <Link href="/contacts" className="flex items-center gap-1.5 text-[11.5px] text-muted hover:text-ink transition-colors w-fit">
          <Icon name="chevron" size={12} className="rotate-180" />
          Contactos
        </Link>
      </div>

      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-[18px] font-semibold leading-tight">{contact.institution}</h1>
          <div className="flex items-center gap-2 mt-1.5">
            <span className="text-[12px] text-muted">{contact.type} · {contact.city}</span>
            <Chip color={URGENCY_COLORS[contact.urgency] ?? '#8888AA'}>{contact.urgency}</Chip>
          </div>
        </div>
        <button onClick={() => setEditOpen(true)}
          className="flex items-center gap-1.5 text-[12.5px] text-muted hover:text-ink
            border border-border/50 rounded-lg px-3 py-1.5 transition-colors">
          <Icon name="edit" size={13} /> Editar
        </button>
      </div>

      {/* Info grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
              {contact.contactTitle && <div className="text-[11px] text-muted">{contact.contactTitle}</div>}
            </div>
          )}
        </div>

        <div className="bg-panel border border-border/30 rounded-xl p-4 space-y-3">
          <h3 className="text-[11px] text-muted uppercase tracking-wider">Resumen</h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="text-[10px] text-muted uppercase tracking-wider">Pipeline activo</div>
              <div className="text-[16px] font-semibold mt-0.5" style={{ color: '#7C3AED' }}>{fmtMXN(pipelineTotal)}</div>
            </div>
            <div>
              <div className="text-[10px] text-muted uppercase tracking-wider">Negocios</div>
              <div className="text-[16px] font-semibold mt-0.5">{contact.deals.length}</div>
            </div>
            <div>
              <div className="text-[10px] text-muted uppercase tracking-wider">Contratos</div>
              <div className="text-[16px] font-semibold mt-0.5">{contact.contracts.length}</div>
            </div>
            <div>
              <div className="text-[10px] text-muted uppercase tracking-wider">Último contacto</div>
              <div className="text-[12px] font-medium mt-0.5">{fmtDate(contact.lastContact)}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Deals */}
      <div className="bg-panel border border-border/30 rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-[11px] text-muted uppercase tracking-wider">
            Negocios · {contact.deals.length}
          </h3>
          <button onClick={() => setDealOpen(true)}
            className="flex items-center gap-1 text-[11.5px] text-muted hover:text-ink border border-border/40 rounded-md px-2 py-1 transition-colors">
            <Icon name="plus" size={12} /> Nuevo negocio
          </button>
        </div>
        {contact.deals.length === 0 ? (
          <p className="text-[12px] text-muted">Sin negocios registrados</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {contact.deals.map(d => {
              let equip: string[] = []
              try { equip = JSON.parse(d.equipment) } catch { /* */ }
              return (
                <div key={d.id} className="bg-card border border-border/20 rounded-lg p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <Chip color={STAGE_COLOR[d.stage] ?? '#8888AA'}>{STAGE_LABEL[d.stage] ?? d.stage}</Chip>
                    <span className="text-[13px] font-semibold">{fmtMXN(d.amount)}</span>
                  </div>
                  <ProbBar value={d.probability} />
                  {equip.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {equip.map(e => (
                        <span key={e} className="text-[10px] px-1.5 py-0.5 rounded bg-[#1A1A2E] text-muted">
                          {EQUIPMENT_OPTIONS[e] ?? e}
                        </span>
                      ))}
                    </div>
                  )}
                  {d.closingDate && (
                    <div className="text-[10.5px] text-muted">Cierre: {fmtDate(d.closingDate)}</div>
                  )}
                  {d.notes && (
                    <div className="text-[11px] text-muted leading-snug line-clamp-2">{d.notes}</div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Contracts */}
      {contact.contracts.length > 0 && (
        <div className="bg-panel border border-border/30 rounded-xl p-4">
          <h3 className="text-[11px] text-muted uppercase tracking-wider mb-3">
            Contratos · {contact.contracts.length}
          </h3>
          <div className="space-y-2">
            {contact.contracts.map(c => {
              const dias = diasRestantes(c.fechaVence)
              const dotColor = dias < 0 ? '#EF4444' : dias <= 30 ? '#EF4444' : dias <= 60 ? '#F59E0B' : '#10B981'
              return (
                <div key={c.id} className="flex items-center gap-3 py-2 border-b border-border/20 last:border-0">
                  <div className="w-2 h-2 rounded-full shrink-0" style={{ background: dotColor }} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[11.5px] font-mono font-medium">{c.numero}</span>
                      <Chip color={ESTADO_COLOR[c.estado] ?? '#8888AA'}>{c.estado}</Chip>
                    </div>
                    <div className="text-[10.5px] text-muted mt-0.5">
                      {c.tipo} · vence {fmtDate(c.fechaVence)}
                      {dias < 0
                        ? <span style={{ color: '#EF4444' }}> · venció hace {Math.abs(dias)}d</span>
                        : dias <= 60
                          ? <span style={{ color: dotColor }}> · {dias}d restantes</span>
                          : null}
                    </div>
                  </div>
                  <div className="text-[12px] font-semibold shrink-0">
                    {fmtMXN(c.monto)}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Activities */}
      <div className="bg-panel border border-border/30 rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-[11px] text-muted uppercase tracking-wider">
            Actividades · {contact.activities.length}
          </h3>
          <button onClick={() => setActOpen(true)}
            className="flex items-center gap-1 text-[11.5px] text-muted hover:text-ink border border-border/40 rounded-md px-2 py-1 transition-colors">
            <Icon name="plus" size={12} /> Registrar
          </button>
        </div>
        {contact.activities.length === 0 ? (
          <p className="text-[12px] text-muted">Sin actividades registradas</p>
        ) : (
          <div className="space-y-0">
            {contact.activities.map(a => (
              <div key={a.id} className="flex items-start gap-3 py-2.5 border-b border-border/20 last:border-0">
                <div className="w-7 h-7 rounded-md flex items-center justify-center shrink-0 mt-0.5"
                  style={{ background: '#1A1A2E' }}>
                  <Icon name={ACTIVITY_ICONS[a.type] ?? 'note'} size={13} className="text-muted" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[12px] font-medium">{ACTIVITY_LABEL[a.type] ?? a.type}</div>
                  {a.notes && <div className="text-[11.5px] text-muted mt-0.5 leading-snug">{a.notes}</div>}
                </div>
                <div className="text-[10.5px] text-muted shrink-0">{fmtDate(a.date)}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Modals ── */}

      {/* New deal modal */}
      <Modal open={dealOpen} onClose={() => { setDealOpen(false); setDealEquip([]); setDealStage('prospect') }} title="Nuevo negocio">
        <form onSubmit={handleDeal} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] text-muted block mb-1">Etapa *</label>
              <select value={dealStage} onChange={e => setDealStage(e.target.value)} className={inputClass}>
                {Object.entries(STAGE_LABEL).filter(([k]) => !['won','lost'].includes(k)).map(([v, l]) => (
                  <option key={v} value={v}>{l}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] text-muted block mb-1">Monto (MXN) *</label>
              <input name="amount" type="number" required min={0} step={1000} className={inputClass} />
            </div>
          </div>
          <div className="flex items-center gap-2 text-[11.5px] text-muted">
            <span>Probabilidad auto-asignada:</span>
            <span className="font-semibold" style={{ color: PROB_BY_STAGE[dealStage] >= 75 ? '#10B981' : PROB_BY_STAGE[dealStage] >= 50 ? '#F59E0B' : '#8888AA' }}>
              {PROB_BY_STAGE[dealStage]}%
            </span>
          </div>
          <div>
            <label className="text-[11px] text-muted block mb-1">Fecha de cierre</label>
            <input name="closingDate" type="date" className={inputClass} />
          </div>
          <div>
            <label className="text-[11px] text-muted block mb-1">Equipos</label>
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(EQUIPMENT_OPTIONS).map(([k, label]) => (
                <button key={k} type="button"
                  onClick={() => setDealEquip(prev => prev.includes(k) ? prev.filter(x => x !== k) : [...prev, k])}
                  className="px-2 py-1 rounded text-[11px] border transition-colors"
                  style={dealEquip.includes(k)
                    ? { background: '#7C3AED30', borderColor: '#7C3AED', color: '#A78BFA' }
                    : { background: 'transparent', borderColor: '#2A2A45', color: '#8888AA' }}>
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="text-[11px] text-muted block mb-1">Notas</label>
            <textarea name="notes" rows={2} className={inputClass + ' resize-none'} placeholder="Contexto del negocio..." />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => { setDealOpen(false); setDealEquip([]) }}
              className="px-4 py-2 text-[12.5px] text-muted hover:text-ink">Cancelar</button>
            <button type="submit" disabled={saving}
              className="px-4 py-2 bg-purple2 hover:bg-[#8B4DF2] text-white rounded-lg text-[12.5px] font-semibold disabled:opacity-60">
              {saving ? 'Creando…' : 'Crear negocio'}
            </button>
          </div>
        </form>
      </Modal>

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
              className="px-4 py-2 text-[12.5px] text-muted hover:text-ink">Cancelar</button>
            <button type="submit" disabled={saving}
              className="px-4 py-2 bg-purple2 hover:bg-[#8B4DF2] text-white rounded-lg text-[12.5px] font-semibold disabled:opacity-60">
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
            <label className="text-[11px] text-muted block mb-1">Dirección</label>
            <input name="address" defaultValue={contact.address} className={inputClass} />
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
              className="px-4 py-2 text-[12.5px] text-muted hover:text-ink">Cancelar</button>
            <button type="submit" disabled={saving}
              className="px-4 py-2 bg-purple2 hover:bg-[#8B4DF2] text-white rounded-lg text-[12.5px] font-semibold disabled:opacity-60">
              {saving ? 'Guardando...' : 'Guardar'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
