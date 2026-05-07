'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Icon } from '@/components/ui/icon'
import { createDeal, updateDeal, deleteDeal } from './actions'

type DealCard = {
  id:          string
  stage:       string
  amount:      number
  probability: number
  equipment:   string
  notes:       string
  daysInStage: number
  closingDate: string | null
  institution: string
  city:        string
  contactId:   string
}

type ContactOption = { id: string; institution: string; city: string }

const STAGE_META: Record<string, { label: string; color: string; bg: string }> = {
  prospect:    { label: 'Prospecto',    color: '#8888AA', bg: '#8888AA18' },
  qualified:   { label: 'Calificado',   color: '#3B82F6', bg: '#3B82F618' },
  proposal:    { label: 'Propuesta',    color: '#F59E0B', bg: '#F59E0B18' },
  negotiation: { label: 'Negociación',  color: '#7C3AED', bg: '#7C3AED18' },
  won:         { label: 'Ganado',       color: '#10B981', bg: '#10B98118' },
  lost:        { label: 'Perdido',      color: '#EF4444', bg: '#EF444418' },
}

const STAGES = ['prospect', 'qualified', 'proposal', 'negotiation', 'won', 'lost']

const EQUIPMENT_LABEL: Record<string, string> = {
  ultrasonido: 'Ultrasonido', monitor: 'Monitor', ventilador: 'Ventilador',
  rayos: 'Rayos X', desfibrilador: 'Desfibrilador',
}
const EQUIPMENT_OPTIONS = Object.keys(EQUIPMENT_LABEL)

const PROB_BY_STAGE: Record<string, number> = {
  prospect: 10, qualified: 25, proposal: 50, negotiation: 75, won: 100, lost: 0,
}

function fmtMXN(n: number) {
  if (n >= 1_000_000) return '$' + (n / 1_000_000).toFixed(1) + 'M'
  if (n >= 1_000)     return '$' + (n / 1_000).toFixed(0) + 'K'
  return '$' + n.toLocaleString('es-MX')
}

function ProbBar({ value }: { value: number }) {
  const color = value >= 75 ? '#10B981' : value >= 50 ? '#F59E0B' : '#8888AA'
  return (
    <div className="flex items-center gap-1.5">
      <div className="flex-1 h-1 bg-[#2A2A45] rounded-full overflow-hidden">
        <div className="h-full rounded-full" style={{ width: `${value}%`, background: color }} />
      </div>
      <span className="text-[10px] font-medium" style={{ color }}>{value}%</span>
    </div>
  )
}

function EditDealModal({
  deal, onClose,
}: {
  deal: DealCard
  onClose: () => void
}) {
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [stage, setStage] = useState(deal.stage)
  const [equipment, setEquipment] = useState<string[]>(() => {
    try { return JSON.parse(deal.equipment) } catch { return [] }
  })

  function toggleEquip(e: string) {
    setEquipment(prev => prev.includes(e) ? prev.filter(x => x !== e) : [...prev, e])
  }

  async function handleSubmit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    const fd = new FormData(ev.currentTarget)
    setSaving(true)
    await updateDeal(deal.id, {
      stage,
      amount:      Number(fd.get('amount')),
      probability: Number(fd.get('probability')),
      equipment,
      notes:       String(fd.get('notes') ?? ''),
      closingDate: String(fd.get('closingDate') ?? '') || null,
    })
    onClose()
  }

  async function handleDelete() {
    if (!confirm('¿Eliminar este negocio?')) return
    setDeleting(true)
    await deleteDeal(deal.id)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
      <div className="bg-[#12121F] border border-[#2A2A45] rounded-xl p-5 w-[400px] mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-[14px] font-semibold">Editar negocio</h2>
            <div className="text-[11px] text-muted truncate">{deal.institution}</div>
          </div>
          <button onClick={onClose} className="text-muted hover:text-ink">
            <Icon name="x" size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="text-[11px] text-muted block mb-1">Etapa</label>
            <select value={stage} onChange={e => setStage(e.target.value)} className={inputCls}>
              {STAGES.map(s => (
                <option key={s} value={s}>{STAGE_META[s].label}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] text-muted block mb-1">Monto (MXN) *</label>
              <input name="amount" type="number" required min={0} step={1000}
                defaultValue={deal.amount} className={inputCls} />
            </div>
            <div>
              <label className="text-[11px] text-muted block mb-1">Probabilidad %</label>
              <input name="probability" type="number" min={0} max={100}
                defaultValue={deal.probability} className={inputCls} />
            </div>
          </div>

          <div>
            <label className="text-[11px] text-muted block mb-1">Fecha de cierre</label>
            <input name="closingDate" type="date" defaultValue={deal.closingDate ?? ''} className={inputCls} />
          </div>

          <div>
            <label className="text-[11px] text-muted block mb-1">Equipos</label>
            <div className="flex flex-wrap gap-1.5">
              {EQUIPMENT_OPTIONS.map(e => (
                <button key={e} type="button" onClick={() => toggleEquip(e)}
                  className="px-2 py-1 rounded text-[11px] border transition-colors"
                  style={equipment.includes(e)
                    ? { background: '#7C3AED30', borderColor: '#7C3AED', color: '#A78BFA' }
                    : { background: 'transparent', borderColor: '#2A2A45', color: '#8888AA' }}>
                  {EQUIPMENT_LABEL[e]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-[11px] text-muted block mb-1">Notas</label>
            <textarea name="notes" rows={2} defaultValue={deal.notes}
              className={inputCls + ' resize-none'} />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button type="button" onClick={handleDelete} disabled={deleting}
              className="px-3 py-2 rounded-lg text-[12px] text-[#EF4444] border border-[#EF444430] hover:bg-[#EF444415] disabled:opacity-50">
              {deleting ? '…' : 'Eliminar'}
            </button>
            <div className="flex-1" />
            <button type="button" onClick={onClose}
              className="px-3 py-2 rounded-lg text-[12.5px] text-muted border border-[#2A2A45] hover:text-ink">
              Cancelar
            </button>
            <button type="submit" disabled={saving}
              className="px-3 py-2 rounded-lg text-[12.5px] font-medium text-white disabled:opacity-50"
              style={{ background: '#7C3AED' }}>
              {saving ? 'Guardando…' : 'Guardar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function Deal({
  deal, onEdit,
}: {
  deal: DealCard
  onEdit: (deal: DealCard) => void
}) {
  const [expanded, setExpanded] = useState(false)
  let equipment: string[] = []
  try { equipment = JSON.parse(deal.equipment) } catch { /* ignore */ }

  return (
    <div className="bg-[#12121F] border border-[#2A2A45] rounded-lg p-3 text-[11.5px] cursor-pointer hover:border-[#3a3a5a] transition-colors"
      onClick={() => setExpanded(e => !e)}>
      <div className="font-medium text-ink leading-snug mb-1.5 pr-2">{deal.institution}</div>
      <div className="text-muted text-[10.5px] mb-2">{deal.city}</div>

      <div className="flex items-center justify-between mb-2">
        <span className="font-semibold text-[13px]">{fmtMXN(deal.amount)}</span>
        {deal.daysInStage > 0 && (
          <span className="text-[10px] text-muted">{deal.daysInStage}d en etapa</span>
        )}
      </div>

      <ProbBar value={deal.probability} />

      {expanded && (
        <div className="mt-2.5 pt-2.5 space-y-1.5 border-t border-[#2A2A45]">
          {equipment.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {equipment.map(e => (
                <span key={e} className="text-[10px] px-1.5 py-0.5 rounded bg-[#2A2A45] text-muted">
                  {EQUIPMENT_LABEL[e] ?? e}
                </span>
              ))}
            </div>
          )}
          {deal.closingDate && (
            <div className="text-[10px] text-muted">Cierre: {deal.closingDate}</div>
          )}
          {deal.notes && (
            <div className="text-[10.5px] text-muted leading-snug">{deal.notes}</div>
          )}
          <div className="flex items-center gap-2 mt-1">
            <button
              onClick={e => { e.stopPropagation(); onEdit(deal) }}
              className="flex items-center gap-1 text-[10.5px] text-muted hover:text-ink border border-[#2A2A45] rounded px-2 py-0.5 transition-colors">
              <Icon name="edit" size={11} /> Editar
            </button>
            <Link
              href={`/contacts/${deal.contactId}`}
              onClick={e => e.stopPropagation()}
              className="flex items-center gap-1 text-[10.5px] text-purple2 hover:underline">
              Ver contacto →
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}

function Column({
  stage, deals, onAdd, onEdit,
}: {
  stage: string
  deals: DealCard[]
  onAdd: (stage: string) => void
  onEdit: (deal: DealCard) => void
}) {
  const meta = STAGE_META[stage]
  const total = deals.reduce((s, d) => s + d.amount, 0)

  return (
    <div className="flex flex-col min-w-[220px] w-[220px]">
      <div className="px-3 py-2.5 rounded-t-lg mb-2"
        style={{ background: meta.bg, borderBottom: `1.5px solid ${meta.color}40` }}>
        <div className="flex items-center justify-between mb-0.5">
          <span className="text-[12px] font-semibold" style={{ color: meta.color }}>{meta.label}</span>
          <div className="flex items-center gap-1">
            <span className="text-[10px] px-1.5 py-0.5 rounded-full font-medium"
              style={{ background: meta.color + '30', color: meta.color }}>
              {deals.length}
            </span>
            <button
              onClick={() => onAdd(stage)}
              className="p-0.5 rounded hover:bg-white/10 transition-colors"
              title="Nuevo negocio"
              style={{ color: meta.color }}>
              <Icon name="plus" size={12} />
            </button>
          </div>
        </div>
        {total > 0 && (
          <div className="text-[11px] font-medium text-muted">{fmtMXN(total)}</div>
        )}
      </div>

      <div className="flex-1 space-y-2 overflow-y-auto" style={{ maxHeight: 'calc(100vh - 220px)' }}>
        {deals.length === 0 ? (
          <div className="flex items-center justify-center py-8 text-[11px] text-muted border border-dashed border-[#2A2A45] rounded-lg">
            Sin negocios
          </div>
        ) : (
          deals.map(d => <Deal key={d.id} deal={d} onEdit={onEdit} />)
        )}
      </div>
    </div>
  )
}

const inputCls = 'w-full bg-[#0D0D14] border border-[#2A2A45] rounded-md px-3 py-2 text-[12.5px] outline-none focus:border-[#7C3AED]'

function NewDealModal({
  stage, contacts, onClose,
}: {
  stage: string
  contacts: ContactOption[]
  onClose: () => void
}) {
  const [saving, setSaving] = useState(false)
  const [equipment, setEquipment] = useState<string[]>([])
  const meta = STAGE_META[stage]

  function toggleEquip(e: string) {
    setEquipment(prev => prev.includes(e) ? prev.filter(x => x !== e) : [...prev, e])
  }

  async function handleSubmit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault()
    const fd = new FormData(ev.currentTarget)
    setSaving(true)
    await createDeal({
      contactId:   String(fd.get('contactId')),
      stage,
      amount:      Number(fd.get('amount')),
      probability: PROB_BY_STAGE[stage] ?? 10,
      equipment,
      notes:       String(fd.get('notes') ?? ''),
      closingDate: String(fd.get('closingDate') ?? '') || null,
    })
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
      <div className="bg-[#12121F] border border-[#2A2A45] rounded-xl p-5 w-[400px] mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-[14px] font-semibold">Nuevo negocio</h2>
            <span className="text-[11px] font-medium" style={{ color: meta.color }}>{meta.label}</span>
          </div>
          <button onClick={onClose} className="text-muted hover:text-ink">
            <Icon name="x" size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="text-[11px] text-muted block mb-1">Institución *</label>
            <select name="contactId" required className={inputCls}>
              <option value="">Seleccionar institución...</option>
              {contacts.map(c => (
                <option key={c.id} value={c.id}>{c.institution} — {c.city}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] text-muted block mb-1">Monto (MXN) *</label>
              <input name="amount" type="number" required min={0} step={1000}
                placeholder="0" className={inputCls} />
            </div>
            <div>
              <label className="text-[11px] text-muted block mb-1">Fecha de cierre</label>
              <input name="closingDate" type="date" className={inputCls} />
            </div>
          </div>

          <div>
            <label className="text-[11px] text-muted block mb-1">Equipos</label>
            <div className="flex flex-wrap gap-1.5">
              {EQUIPMENT_OPTIONS.map(e => (
                <button
                  key={e} type="button"
                  onClick={() => toggleEquip(e)}
                  className="px-2 py-1 rounded text-[11px] border transition-colors"
                  style={equipment.includes(e)
                    ? { background: '#7C3AED30', borderColor: '#7C3AED', color: '#A78BFA' }
                    : { background: 'transparent', borderColor: '#2A2A45', color: '#8888AA' }}>
                  {EQUIPMENT_LABEL[e]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-[11px] text-muted block mb-1">Notas</label>
            <textarea name="notes" rows={2} className={inputCls + ' resize-none'}
              placeholder="Contexto del negocio..." />
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button type="button" onClick={onClose}
              className="flex-1 py-2 rounded-lg text-[12.5px] font-medium text-muted border border-[#2A2A45] hover:text-ink">
              Cancelar
            </button>
            <button type="submit" disabled={saving}
              className="flex-1 py-2 rounded-lg text-[12.5px] font-medium text-white disabled:opacity-50"
              style={{ background: '#7C3AED' }}>
              {saving ? 'Creando…' : 'Crear negocio'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export function PipelineClient({
  byStage,
  contacts,
}: {
  byStage: Record<string, DealCard[]>
  contacts: ContactOption[]
}) {
  const [addingStage, setAddingStage] = useState<string | null>(null)
  const [editingDeal, setEditingDeal] = useState<DealCard | null>(null)

  const totalDeals  = STAGES.reduce((s, st) => s + (byStage[st]?.length ?? 0), 0)
  const totalValue  = ['prospect','qualified','proposal','negotiation']
    .reduce((s, st) => s + (byStage[st] ?? []).reduce((a, d) => a + d.amount, 0), 0)

  return (
    <div className="flex flex-col h-full">
      <div className="px-6 py-4 flex items-center justify-between flex-shrink-0"
        style={{ borderBottom: '0.5px solid #2A2A45' }}>
        <div>
          <h1 className="text-[16px] font-semibold">Pipeline</h1>
          <p className="text-[11px] text-muted mt-0.5">
            {totalDeals} negocios · <span className="font-medium">${totalValue.toLocaleString('es-MX')} MXN</span> en proceso
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] text-muted">
          <Icon name="note" size={12}/>
          <span>Click en tarjeta para ver detalles · + para agregar</span>
        </div>
      </div>

      <div className="flex-1 overflow-x-auto overflow-y-hidden">
        <div className="flex gap-3 p-6 h-full" style={{ minWidth: 'max-content' }}>
          {STAGES.map(stage => (
            <Column key={stage} stage={stage} deals={byStage[stage] ?? []}
              onAdd={setAddingStage} onEdit={setEditingDeal} />
          ))}
        </div>
      </div>

      {addingStage && (
        <NewDealModal
          stage={addingStage}
          contacts={contacts}
          onClose={() => setAddingStage(null)}
        />
      )}

      {editingDeal && (
        <EditDealModal
          deal={editingDeal}
          onClose={() => setEditingDeal(null)}
        />
      )}
    </div>
  )
}
