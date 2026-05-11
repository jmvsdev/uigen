'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Icon } from '@/components/ui/icon'
import { Chip } from '@/components/ui/chip'
import { completeFollowUp } from '@/app/(crm)/contacts/actions'

const STAGE_LABEL: Record<string, string> = {
  prospect:    'Prospecto',
  qualified:   'Calificado',
  proposal:    'Propuesta',
  negotiation: 'Negociación',
}

const STAGE_COLOR: Record<string, string> = {
  prospect:    '#8888AA',
  qualified:   '#3B82F6',
  proposal:    '#F59E0B',
  negotiation: '#7C3AED',
}

const ESTADO_COLOR: Record<string, string> = {
  'Activo':      '#10B981',
  'Por renovar': '#F59E0B',
  'Vencido':     '#EF4444',
}

const ACTIVITY_ICON: Record<string, string> = {
  call:    'phone',
  email:   'mail',
  visit:   'visit',
  note:    'note',
  meeting: 'contacts',
}

function fmtMXN(n: number) {
  if (n >= 1_000_000) return '$' + (n / 1_000_000).toFixed(1) + 'M'
  if (n >= 1_000)     return '$' + (n / 1_000).toFixed(0) + 'K'
  return '$' + n.toLocaleString('es-MX')
}

function diasRestantes(fechaVence: string) {
  return Math.ceil((new Date(fechaVence).getTime() - Date.now()) / 86400000)
}

function fmtDate(iso: string) {
  const d = new Date(iso)
  const diff = Math.floor((Date.now() - d.getTime()) / 86400000)
  if (diff === 0) return 'hoy'
  if (diff === 1) return 'ayer'
  if (diff < 7)  return `hace ${diff}d`
  return d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short' })
}

type StageCount = { stage: string; count: number; value: number }
type Contract   = { id: string; numero: string; estado: string; fechaVence: string; monto: number; moneda: string; clienteNombre: string }
type Activity   = { id: string; type: string; date: string; notes: string; institution: string; contactId: string }
type FollowUp   = { id: string; institution: string; city: string; urgency: string; nextFollowUp: string }

export function DashboardClient({
  contactCount, hotContacts, pipelineValue, weightedValue,
  activeDeals, stageCounts, contracts, activities, followUps,
}: {
  contactCount:  number
  hotContacts:   number
  pipelineValue: number
  weightedValue: number
  activeDeals:   number
  stageCounts:   StageCount[]
  contracts:     Contract[]
  activities:    Activity[]
  followUps:     FollowUp[]
}) {
  const maxValue = Math.max(...stageCounts.map(s => s.value), 1)

  const router = useRouter()
  const [completing, setCompleting] = useState<Set<string>>(new Set())

  async function handleComplete(id: string) {
    setCompleting(prev => new Set(prev).add(id))
    try {
      await completeFollowUp(id)
      router.refresh()
    } finally {
      setCompleting(prev => { const s = new Set(prev); s.delete(id); return s })
    }
  }

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      <div className="px-6 py-4" style={{ borderBottom: '0.5px solid #2A2A45' }}>
        <h1 className="text-[16px] font-semibold">Dashboard</h1>
        <p className="text-[11px] text-muted mt-0.5">Vista general del CRM</p>
      </div>

      <div className="p-6 space-y-6">
        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Link href="/contacts"><KpiCard label="Contactos" value={contactCount} sub={`${hotContacts} calientes`} icon="contacts" color="#7C3AED" /></Link>
          <Link href="/pipeline"><KpiCard label="Pipeline total" value={fmtMXN(pipelineValue)} sub={`${fmtMXN(weightedValue)} ponderado`} icon="pipeline" color="#3B82F6" /></Link>
          <Link href="/pipeline"><KpiCard label="Negocios activos" value={activeDeals} sub="en progreso" icon="bars" color="#F59E0B" /></Link>
          <Link href="/contracts"><KpiCard label="Contratos alertas" value={contracts.length} sub="vencen en 60 días" icon="contracts" color={contracts.length > 0 ? '#EF4444' : '#10B981'} /></Link>
        </div>

        {/* Pipeline funnel + Actividades */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Pipeline por etapa */}
          <div className="bg-card border border-border/30 rounded-xl p-5">
            <h2 className="text-[13px] font-semibold mb-4">Pipeline por etapa</h2>
            {stageCounts.every(s => s.count === 0) ? (
              <p className="text-muted text-sm py-4 text-center">Sin oportunidades activas</p>
            ) : (
              <div className="space-y-3">
                {stageCounts.map(s => (
                  <div key={s.stage}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[12px] font-medium" style={{ color: STAGE_COLOR[s.stage] }}>
                        {STAGE_LABEL[s.stage]}
                      </span>
                      <div className="flex items-center gap-3">
                        <span className="text-[11px] text-muted">{s.count} neg.</span>
                        <span className="text-[12px] font-medium">{fmtMXN(s.value)}</span>
                      </div>
                    </div>
                    <div className="h-1.5 bg-[#1A1A2E] rounded-full overflow-hidden">
                      <div className="h-full rounded-full transition-all"
                        style={{ width: `${(s.value / maxValue) * 100}%`, background: STAGE_COLOR[s.stage] }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Actividades recientes */}
          <div className="bg-card border border-border/30 rounded-xl p-5">
            <h2 className="text-[13px] font-semibold mb-4">Actividades recientes</h2>
            {activities.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <Icon name="note" size={24} className="text-muted mb-2" />
                <p className="text-muted text-sm">Sin actividades esta semana</p>
              </div>
            ) : (
              <div className="space-y-3">
                {activities.map(a => (
                  <Link key={a.id} href={`/contacts/${a.contactId}`}
                    className="flex items-start gap-3 rounded-lg hover:bg-[#12121F] -mx-2 px-2 py-1.5 transition-colors">
                    <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
                      style={{ background: '#2A2A45' }}>
                      <Icon name={ACTIVITY_ICON[a.type] ?? 'note'} size={13} className="text-muted" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-[11.5px] font-medium truncate">{a.institution}</div>
                      {a.notes && <div className="text-[10.5px] text-muted truncate">{a.notes}</div>}
                    </div>
                    <span className="text-[10px] text-muted flex-shrink-0">{fmtDate(a.date)}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Seguimientos pendientes — siempre visible */}
        <div className="bg-card border border-border/30 rounded-xl p-5">
          <h2 className="text-[13px] font-semibold mb-4 flex items-center gap-2">
            <Icon name="calendar" size={14} className="text-[#7C3AED]" />
            Seguimientos pendientes
            {followUps.length > 0 && (
              <span className="text-[11px] font-normal text-muted">· {followUps.length}</span>
            )}
          </h2>
          {followUps.length === 0 ? (
            <div className="flex items-center gap-2 py-2 text-[12px]" style={{ color: '#10B981' }}>
              <Icon name="check" size={14} />
              <span>Todo al día</span>
            </div>
          ) : (
            <div className="space-y-1">
              {followUps.map(f => {
                const days  = Math.ceil((new Date(f.nextFollowUp).getTime() - Date.now()) / 86400000)
                const color = days < 0 ? '#EF4444' : days === 0 ? '#F59E0B' : '#10B981'
                const label = days < 0  ? `Vencido hace ${Math.abs(days)}d`
                            : days === 0 ? 'Hoy'
                            : `En ${days}d`
                const done  = completing.has(f.id)
                return (
                  <div key={f.id}
                    className="flex items-center gap-3 rounded-lg hover:bg-[#12121F] -mx-2 px-2 py-2 transition-colors group">
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ background: color }} />
                    <Link href={`/contacts/${f.id}`} className="flex-1 min-w-0">
                      <div className="text-[12px] font-medium truncate">{f.institution}</div>
                      <div className="text-[10.5px] text-muted">{f.city}</div>
                    </Link>
                    <span className="text-[11px] font-medium shrink-0" style={{ color }}>{label}</span>
                    <button
                      onClick={() => handleComplete(f.id)}
                      disabled={done}
                      title="Marcar completado"
                      aria-label="Marcar completado"
                      className="shrink-0 opacity-0 group-hover:opacity-100 w-6 h-6 rounded-md flex items-center
                        justify-center hover:bg-[#10B98120] transition-all disabled:opacity-30"
                      style={{ color: '#10B981' }}>
                      <Icon name="check" size={12} />
                    </button>
                  </div>
                )
              })}
            </div>
          )}
        </div>


        {/* Contratos por vencer */}
        {contracts.length > 0 && (
          <div className="bg-card border border-border/30 rounded-xl p-5">
            <h2 className="text-[13px] font-semibold mb-4 flex items-center gap-2">
              <Icon name="alert" size={14} className="text-[#F59E0B]" />
              Contratos que requieren atención
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {contracts.map(c => {
                const dias = diasRestantes(c.fechaVence)
                const color = dias < 0 ? '#EF4444' : dias <= 30 ? '#EF4444' : '#F59E0B'
                return (
                  <Link key={c.id} href="/contracts"
                    className="block rounded-lg p-3 transition-opacity hover:opacity-80"
                    style={{ background: color + '10', border: `0.5px solid ${color}30` }}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[11px] font-mono font-medium">{c.numero}</span>
                      <Chip color={ESTADO_COLOR[c.estado] ?? '#8888AA'}>{c.estado}</Chip>
                    </div>
                    <div className="text-[10.5px] text-muted truncate mb-2">{c.clienteNombre}</div>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold" style={{ color }}>
                        {dias < 0 ? `Venció hace ${Math.abs(dias)}d` : dias === 0 ? 'Vence hoy' : `${dias}d restantes`}
                      </span>
                      <span className="text-[11px] font-medium">${c.monto.toLocaleString('es-MX')} {c.moneda}</span>
                    </div>
                  </Link>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function KpiCard({ label, value, sub, icon, color }: {
  label: string; value: number | string; sub: string; icon: string; color: string
}) {
  return (
    <div className="bg-card border border-border/30 rounded-xl p-4 hover:border-[#3a3a5a] transition-colors cursor-pointer">
      <div className="flex items-center justify-between mb-3">
        <span className="text-[10.5px] text-muted uppercase tracking-wider">{label}</span>
        <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: color + '20', color }}>
          <Icon name={icon} size={13} />
        </div>
      </div>
      <div className="text-[22px] font-semibold leading-none" style={{ color }}>{value}</div>
      <div className="text-[10.5px] text-muted mt-1">{sub}</div>
    </div>
  )
}
