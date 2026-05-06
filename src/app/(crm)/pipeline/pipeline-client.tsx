'use client'

import { useState } from 'react'
import { Icon } from '@/components/ui/icon'

type DealCard = {
  id:          string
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

function Deal({ deal }: { deal: DealCard }) {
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
        </div>
      )}
    </div>
  )
}

function Column({ stage, deals }: { stage: string; deals: DealCard[] }) {
  const meta = STAGE_META[stage]
  const total = deals.reduce((s, d) => s + d.amount, 0)

  return (
    <div className="flex flex-col min-w-[220px] w-[220px]">
      {/* Column header */}
      <div className="px-3 py-2.5 rounded-t-lg mb-2"
        style={{ background: meta.bg, borderBottom: `1.5px solid ${meta.color}40` }}>
        <div className="flex items-center justify-between mb-0.5">
          <span className="text-[12px] font-semibold" style={{ color: meta.color }}>{meta.label}</span>
          <span className="text-[10px] px-1.5 py-0.5 rounded-full font-medium"
            style={{ background: meta.color + '30', color: meta.color }}>
            {deals.length}
          </span>
        </div>
        {total > 0 && (
          <div className="text-[11px] font-medium text-muted">{fmtMXN(total)}</div>
        )}
      </div>

      {/* Cards */}
      <div className="flex-1 space-y-2 overflow-y-auto" style={{ maxHeight: 'calc(100vh - 220px)' }}>
        {deals.length === 0 ? (
          <div className="flex items-center justify-center py-8 text-[11px] text-muted border border-dashed border-[#2A2A45] rounded-lg">
            Sin negocios
          </div>
        ) : (
          deals.map(d => <Deal key={d.id} deal={d} />)
        )}
      </div>
    </div>
  )
}

export function PipelineClient({ byStage }: { byStage: Record<string, DealCard[]> }) {
  const totalDeals  = STAGES.reduce((s, st) => s + (byStage[st]?.length ?? 0), 0)
  const totalValue  = ['prospect','qualified','proposal','negotiation']
    .reduce((s, st) => s + (byStage[st] ?? []).reduce((a, d) => a + d.amount, 0), 0)

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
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
          <span>Click en tarjeta para ver detalles</span>
        </div>
      </div>

      {/* Kanban */}
      <div className="flex-1 overflow-x-auto overflow-y-hidden">
        <div className="flex gap-3 p-6 h-full" style={{ minWidth: 'max-content' }}>
          {STAGES.map(stage => (
            <Column key={stage} stage={stage} deals={byStage[stage] ?? []} />
          ))}
        </div>
      </div>
    </div>
  )
}
