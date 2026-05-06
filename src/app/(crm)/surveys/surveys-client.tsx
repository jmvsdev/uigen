'use client'

import { useState } from 'react'
import { Icon } from '@/components/ui/icon'
import { Chip } from '@/components/ui/chip'

const STATUS_LABEL: Record<string, string> = {
  pending: 'Pendiente', validated: 'Validado', rejected: 'Rechazado',
}
const STATUS_COLOR: Record<string, string> = {
  pending: '#F59E0B', validated: '#10B981', rejected: '#EF4444',
}
const TIER_COLOR: Record<string, string> = {
  high: '#10B981', medium: '#F59E0B', low: '#8888AA',
}
const TIER_LABEL: Record<string, string> = {
  high: 'Alto', medium: 'Medio', low: 'Bajo',
}

type Template = {
  id: string
  name: string
  description: string | null
  isActive: boolean
  submissionCount: number
}
type StatusStat = { status: string; count: number }
type TierStat   = { tier: string; count: number; avgScore: number }
type Submission = {
  id: string
  surveyorName: string
  templateName: string
  status: string
  leadScore: number
  leadTier: string
  leadName: string | null
  leadCompany: string | null
  address: string | null
  createdAt: string
}

function fmtDate(iso: string) {
  const d = new Date(iso)
  const diff = Math.floor((Date.now() - d.getTime()) / 86400000)
  if (diff === 0) return 'hoy'
  if (diff === 1) return 'ayer'
  if (diff < 7)  return `hace ${diff}d`
  return d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short' })
}

function ScoreBar({ score }: { score: number }) {
  const color = score >= 70 ? '#10B981' : score >= 40 ? '#F59E0B' : '#8888AA'
  return (
    <div className="flex items-center gap-1.5">
      <div className="w-16 h-1.5 bg-[#1A1A2E] rounded-full overflow-hidden">
        <div className="h-full rounded-full" style={{ width: `${score}%`, background: color }} />
      </div>
      <span className="text-[10px] font-medium tabular-nums" style={{ color }}>{score}</span>
    </div>
  )
}

export function SurveysClient({
  templates, totalSubmissions, pending,
  submissionsByStatus, leadsByTier, recentSubmissions,
}: {
  templates:          Template[]
  totalSubmissions:   number
  pending:            number
  submissionsByStatus: StatusStat[]
  leadsByTier:        TierStat[]
  recentSubmissions:  Submission[]
}) {
  const [statusFilter, setStatusFilter] = useState('all')

  const totalLeads = leadsByTier.reduce((s, r) => s + r.count, 0)
  const maxTier    = Math.max(...leadsByTier.map(r => r.count), 1)
  const maxStatus  = Math.max(...submissionsByStatus.map(r => r.count), 1)

  const filtered = statusFilter === 'all'
    ? recentSubmissions
    : recentSubmissions.filter(s => s.status === statusFilter)

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      <div className="px-6 py-4" style={{ borderBottom: '0.5px solid #2A2A45' }}>
        <h1 className="text-[16px] font-semibold">Encuestas</h1>
        <p className="text-[11px] text-muted mt-0.5">
          {templates.length} plantilla{templates.length !== 1 ? 's' : ''} ·{' '}
          {totalSubmissions} encuesta{totalSubmissions !== 1 ? 's' : ''} ·{' '}
          {totalLeads} lead{totalLeads !== 1 ? 's' : ''}
        </p>
      </div>

      <div className="p-6 space-y-4">

        {/* KPI cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <KpiCard label="Plantillas" value={templates.length} color="#7C3AED" icon="surveys" />
          <KpiCard label="Encuestas totales" value={totalSubmissions} color="#3B82F6" icon="note" />
          <KpiCard label="Pendientes revisar" value={pending} color={pending > 0 ? '#F59E0B' : '#10B981'} icon="alert" />
          <KpiCard label="Leads generados" value={totalLeads} color="#10B981" icon="contacts" />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

          {/* Templates */}
          <div className="bg-card border border-border/30 rounded-xl p-5">
            <h2 className="text-[13px] font-semibold mb-4">Plantillas activas</h2>
            {templates.length === 0 ? (
              <p className="text-muted text-sm py-4 text-center">Sin plantillas</p>
            ) : (
              <div className="space-y-3">
                {templates.map(t => (
                  <div key={t.id} className="flex items-center justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[12.5px] font-medium truncate">{t.name}</span>
                        {!t.isActive && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-[#2A2A45] text-muted">inactiva</span>
                        )}
                      </div>
                      {t.description && (
                        <div className="text-[10.5px] text-muted truncate mt-0.5">{t.description}</div>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-[14px] font-semibold">{t.submissionCount}</div>
                      <div className="text-[9px] text-muted uppercase">envíos</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Lead tiers + status */}
          <div className="space-y-4">
            <div className="bg-card border border-border/30 rounded-xl p-5">
              <h2 className="text-[13px] font-semibold mb-4">Leads por nivel</h2>
              {leadsByTier.length === 0 ? (
                <p className="text-muted text-sm py-2 text-center">Sin leads</p>
              ) : (
                <div className="space-y-3">
                  {['high', 'medium', 'low'].map(tier => {
                    const stat = leadsByTier.find(r => r.tier === tier)
                    if (!stat) return null
                    return (
                      <div key={tier}>
                        <div className="flex items-center justify-between mb-1 text-[12px]">
                          <span className="font-medium" style={{ color: TIER_COLOR[tier] }}>{TIER_LABEL[tier]}</span>
                          <div className="flex items-center gap-3 text-[11px]">
                            <span className="text-muted">prom. {stat.avgScore}pts</span>
                            <span className="font-semibold">{stat.count}</span>
                          </div>
                        </div>
                        <div className="h-2 bg-[#1A1A2E] rounded-full overflow-hidden">
                          <div className="h-full rounded-full transition-all"
                            style={{ width: `${(stat.count / maxTier) * 100}%`, background: TIER_COLOR[tier] }} />
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            <div className="bg-card border border-border/30 rounded-xl p-5">
              <h2 className="text-[13px] font-semibold mb-4">Por estado</h2>
              {submissionsByStatus.length === 0 ? (
                <p className="text-muted text-sm py-2 text-center">Sin encuestas</p>
              ) : (
                <div className="space-y-3">
                  {submissionsByStatus.map(s => (
                    <div key={s.status}>
                      <div className="flex items-center justify-between mb-1 text-[12px]">
                        <span className="font-medium" style={{ color: STATUS_COLOR[s.status] ?? '#8888AA' }}>
                          {STATUS_LABEL[s.status] ?? s.status}
                        </span>
                        <span className="font-semibold text-[11px]">{s.count}</span>
                      </div>
                      <div className="h-2 bg-[#1A1A2E] rounded-full overflow-hidden">
                        <div className="h-full rounded-full transition-all"
                          style={{ width: `${(s.count / maxStatus) * 100}%`, background: STATUS_COLOR[s.status] ?? '#8888AA' }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Recent submissions table */}
        <div className="bg-card border border-border/30 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 flex items-center justify-between" style={{ borderBottom: '0.5px solid #2A2A45' }}>
            <h2 className="text-[13px] font-semibold">Encuestas recientes</h2>
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="bg-[#12121F] border border-[#2A2A45] rounded-md px-2.5 py-1 text-[11.5px] outline-none focus:border-[#7C3AED]">
              <option value="all">Todos los estados</option>
              <option value="pending">Pendiente</option>
              <option value="validated">Validado</option>
              <option value="rejected">Rechazado</option>
            </select>
          </div>

          {filtered.length === 0 ? (
            <div className="flex flex-col items-center py-10">
              <Icon name="surveys" size={24} className="text-muted mb-2" />
              <p className="text-muted text-sm">Sin encuestas</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-[12px]">
                <thead>
                  <tr style={{ borderBottom: '0.5px solid #2A2A45' }}>
                    <Th>Lead</Th>
                    <Th>Encuestador</Th>
                    <Th>Plantilla</Th>
                    <Th>Score</Th>
                    <Th>Nivel</Th>
                    <Th>Estado</Th>
                    <Th>Fecha</Th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(s => (
                    <tr key={s.id} style={{ borderBottom: '0.5px solid #1A1A2E' }}
                      className="hover:bg-[#12121F]">
                      <td className="px-4 py-2.5">
                        {s.leadName ? (
                          <div>
                            <div className="font-medium">{s.leadName}</div>
                            {s.leadCompany && <div className="text-[10.5px] text-muted truncate max-w-[160px]">{s.leadCompany}</div>}
                          </div>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-muted">{s.surveyorName}</td>
                      <td className="px-4 py-2.5 text-muted truncate max-w-[180px]">{s.templateName}</td>
                      <td className="px-4 py-2.5"><ScoreBar score={s.leadScore} /></td>
                      <td className="px-4 py-2.5">
                        <Chip color={TIER_COLOR[s.leadTier] ?? '#8888AA'}>
                          {TIER_LABEL[s.leadTier] ?? s.leadTier}
                        </Chip>
                      </td>
                      <td className="px-4 py-2.5">
                        <Chip color={STATUS_COLOR[s.status] ?? '#8888AA'}>
                          {STATUS_LABEL[s.status] ?? s.status}
                        </Chip>
                      </td>
                      <td className="px-4 py-2.5 text-muted text-[11px]">{fmtDate(s.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>
    </div>
  )
}

function Th({ children }: { children: React.ReactNode }) {
  return (
    <th className="px-4 py-2.5 text-left text-[10px] uppercase tracking-wider text-muted font-medium">
      {children}
    </th>
  )
}

function KpiCard({ label, value, color, icon }: { label: string; value: number; color: string; icon: string }) {
  return (
    <div className="bg-card border border-border/30 rounded-xl p-4">
      <div className="flex items-center justify-between mb-3">
        <span className="text-[10.5px] text-muted uppercase tracking-wider">{label}</span>
        <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: color + '20', color }}>
          <Icon name={icon} size={13} />
        </div>
      </div>
      <div className="text-[22px] font-semibold leading-none" style={{ color }}>{value}</div>
    </div>
  )
}
