'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Icon } from '@/components/ui/icon'
import { Chip } from '@/components/ui/chip'
import { validateSubmission, rejectSubmission, convertLeadToContact, getSubmissionDetail } from './actions'
import type { SubmissionDetail } from './actions'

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

type Template   = { id: string; name: string; description: string | null; isActive: boolean; submissionCount: number }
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
  alreadyConverted: boolean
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

export function SurveysClient({
  templates, totalSubmissions, pending,
  submissionsByStatus, leadsByTier, recentSubmissions,
}: {
  templates:           Template[]
  totalSubmissions:    number
  pending:             number
  submissionsByStatus: StatusStat[]
  leadsByTier:         TierStat[]
  recentSubmissions:   Submission[]
}) {
  const router = useRouter()
  const [statusFilter, setStatusFilter] = useState('all')
  const [busy, setBusy]                 = useState<string | null>(null)
  const [converting, setConverting]     = useState<Submission | null>(null)
  const [selectedRow, setSelectedRow]   = useState<Submission | null>(null)
  const [detail, setDetail]             = useState<SubmissionDetail | null>(null)
  const [detailLoaded, setDetailLoaded] = useState(false)

  const totalLeads = leadsByTier.reduce((s, r) => s + r.count, 0)
  const maxTier    = Math.max(...leadsByTier.map(r => r.count), 1)
  const maxStatus  = Math.max(...submissionsByStatus.map(r => r.count), 1)

  const filtered = statusFilter === 'all'
    ? recentSubmissions
    : recentSubmissions.filter(s => s.status === statusFilter)

  async function handleValidate(id: string) {
    setBusy(id)
    await validateSubmission(id)
    setBusy(null)
    closeDetail()
  }

  async function handleReject(id: string) {
    setBusy(id)
    await rejectSubmission(id)
    setBusy(null)
    closeDetail()
  }

  async function handleConvert(sub: Submission) {
    setBusy(sub.id)
    const result = await convertLeadToContact(sub.id)
    setBusy(null)
    setConverting(null)
    if ('contactId' in result) {
      router.push(`/contacts/${result.contactId}`)
    }
  }

  async function openDetail(s: Submission) {
    setSelectedRow(s)
    setDetail(null)
    setDetailLoaded(false)
    const d = await getSubmissionDetail(s.id)
    setDetail(d)
    setDetailLoaded(true)
  }

  function closeDetail() {
    setSelectedRow(null)
    setDetail(null)
    setDetailLoaded(false)
  }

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
          <KpiCard label="Plantillas"        value={templates.length}  color="#7C3AED" icon="surveys"   />
          <KpiCard label="Encuestas totales" value={totalSubmissions}   color="#3B82F6" icon="note"      />
          <KpiCard label="Pendientes"        value={pending}           color={pending > 0 ? '#F59E0B' : '#10B981'} icon="alert" />
          <KpiCard label="Leads generados"   value={totalLeads}        color="#10B981" icon="contacts"  />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

          {/* Templates */}
          <div className="bg-card border border-border/30 rounded-xl p-5">
            <h2 className="text-[13px] font-semibold mb-4">Plantillas</h2>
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

          {/* Tier + status charts */}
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
                          <div className="h-full rounded-full"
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
                        <div className="h-full rounded-full"
                          style={{ width: `${(s.count / maxStatus) * 100}%`, background: STATUS_COLOR[s.status] ?? '#8888AA' }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Submissions table */}
        <div className="bg-card border border-border/30 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 flex items-center justify-between" style={{ borderBottom: '0.5px solid #2A2A45' }}>
            <h2 className="text-[13px] font-semibold">Encuestas recientes</h2>
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="bg-[#12121F] border border-[#2A2A45] rounded-md px-2.5 py-1 text-[11.5px] outline-none focus:border-[#7C3AED]">
              <option value="all">Todos</option>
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
            <div className="divide-y divide-[#1A1A2E]">
              {filtered.map(s => (
                <div key={s.id}
                  onClick={() => openDetail(s)}
                  className="px-5 py-3.5 hover:bg-[#12121F] transition-colors cursor-pointer">
                  <div className="flex items-start justify-between gap-4">

                    {/* Lead info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[12.5px] font-medium">
                          {s.leadName ?? <span className="text-muted italic">Sin nombre</span>}
                        </span>
                        {s.leadCompany && (
                          <span className="text-[11px] text-muted truncate">— {s.leadCompany}</span>
                        )}
                      </div>
                      <div className="flex items-center gap-3 mt-1 flex-wrap">
                        <span className="text-[10.5px] text-muted">{s.surveyorName}</span>
                        <span className="text-[10.5px] text-muted">·</span>
                        <span className="text-[10.5px] text-muted">{s.templateName}</span>
                        {s.address && (
                          <>
                            <span className="text-[10.5px] text-muted">·</span>
                            <span className="text-[10.5px] text-muted truncate max-w-[200px]">{s.address}</span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Score + tier */}
                    <div className="flex items-center gap-4 shrink-0">
                      <div className="text-right">
                        <ScoreBar score={s.leadScore} />
                        <div className="mt-1">
                          <Chip color={TIER_COLOR[s.leadTier] ?? '#8888AA'}>
                            {TIER_LABEL[s.leadTier] ?? s.leadTier}
                          </Chip>
                        </div>
                      </div>
                      <Chip color={STATUS_COLOR[s.status] ?? '#8888AA'}>
                        {STATUS_LABEL[s.status] ?? s.status}
                      </Chip>
                      <span className="text-[10.5px] text-muted">{fmtDate(s.createdAt)}</span>
                    </div>
                  </div>

                  {s.alreadyConverted && (
                    <div className="mt-2 text-[10.5px] text-[#10B981] flex items-center gap-1">
                      <Icon name="check" size={10} /> Ya convertido a contacto CRM
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Detail modal */}
      {selectedRow && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60"
          onClick={closeDetail}>
          <div
            role="dialog"
            aria-modal="true"
            className="bg-card border border-border/30 rounded-xl w-[560px] max-h-[85vh] max-w-full mx-4 flex flex-col overflow-hidden"
            onClick={e => e.stopPropagation()}>

            {/* Header */}
            <div className="px-5 py-4 flex items-start justify-between shrink-0"
              style={{ borderBottom: '0.5px solid #2A2A45' }}>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[14px] font-semibold">
                    {selectedRow.leadName ?? <span className="text-muted italic">Sin nombre</span>}
                  </span>
                  {selectedRow.leadCompany && (
                    <span className="text-[12px] text-muted truncate">— {selectedRow.leadCompany}</span>
                  )}
                </div>
                <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                  <ScoreBar score={selectedRow.leadScore} />
                  <Chip color={TIER_COLOR[selectedRow.leadTier] ?? '#8888AA'}>
                    {TIER_LABEL[selectedRow.leadTier] ?? selectedRow.leadTier}
                  </Chip>
                  <Chip color={STATUS_COLOR[selectedRow.status] ?? '#8888AA'}>
                    {STATUS_LABEL[selectedRow.status] ?? selectedRow.status}
                  </Chip>
                </div>
                <div className="text-[10.5px] text-muted mt-1.5">
                  {selectedRow.surveyorName} · {selectedRow.templateName} · {fmtDate(selectedRow.createdAt)}
                </div>
              </div>
              <button onClick={closeDetail} className="text-muted hover:text-ink ml-4 shrink-0"
                aria-label="Cerrar">
                <Icon name="x" size={16} />
              </button>
            </div>

            {/* Scrollable body */}
            <div className="overflow-y-auto flex-1 px-5 py-4 space-y-5">

              {/* Location + contact data */}
              {(selectedRow.address || detail?.latitude || detail?.lead?.phone || detail?.lead?.email) && (
                <div>
                  <h3 className="text-[11px] text-muted uppercase tracking-wider mb-2">Ubicación</h3>
                  {selectedRow.address && (
                    <p className="text-[12.5px] mb-1">{selectedRow.address}</p>
                  )}
                  {detail?.latitude && detail.longitude && (
                    <a
                      href={`https://maps.google.com/?q=${detail.latitude},${detail.longitude}`}
                      target="_blank" rel="noreferrer"
                      className="text-[11px] text-[#7C3AED] hover:underline inline-block mb-1">
                      Ver en mapa
                    </a>
                  )}
                  {detail?.lead?.phone && (
                    <p className="text-[11px] text-muted">Tel: {detail.lead.phone}</p>
                  )}
                  {detail?.lead?.email && (
                    <p className="text-[11px] text-muted">Email: {detail.lead.email}</p>
                  )}
                </div>
              )}

              {/* Answers */}
              {!detailLoaded ? (
                <div className="flex items-center justify-center py-8">
                  <span className="text-[11.5px] text-muted">Cargando respuestas…</span>
                </div>
              ) : detail === null ? (
                <p className="text-[12px] text-muted py-2">Error al cargar respuestas</p>
              ) : detail.answers.length === 0 ? (
                <p className="text-[12px] text-muted py-2">Sin respuestas registradas</p>
              ) : (
                <div>
                  <h3 className="text-[11px] text-muted uppercase tracking-wider mb-3">Respuestas</h3>
                  <div className="space-y-3">
                    {detail.answers.map((a, i) => (
                      <div key={i}>
                        <div className="text-[10.5px] text-muted mb-0.5">{a.label}</div>
                        <div className="text-[12.5px]">{a.value || '—'}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Photos */}
              {detail && detail.photos.length > 0 && (
                <div>
                  <h3 className="text-[11px] text-muted uppercase tracking-wider mb-3">
                    Fotos ({detail.photos.length})
                  </h3>
                  <div className="grid grid-cols-3 gap-2">
                    {detail.photos.map(p => (
                      <a key={p.id} href={p.url} target="_blank" rel="noreferrer">
                        <img
                          src={p.url}
                          alt={p.originalName}
                          className="w-full aspect-square object-cover rounded-lg border border-border/30 hover:opacity-80 transition-opacity"
                        />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Actions footer */}
            {(selectedRow.status === 'pending' || (selectedRow.status === 'validated' && !selectedRow.alreadyConverted)) && (
              <div className="px-5 py-3.5 flex items-center gap-2 shrink-0"
                style={{ borderTop: '0.5px solid #2A2A45' }}>
                {selectedRow.status === 'pending' && (
                  <>
                    <button
                      onClick={() => handleValidate(selectedRow.id)}
                      disabled={busy === selectedRow.id}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-md text-[11.5px] font-medium text-[#10B981] border border-[#10B98130] hover:bg-[#10B98115] disabled:opacity-50 transition-colors">
                      <Icon name="check" size={12} />
                      Validar
                    </button>
                    <button
                      onClick={() => handleReject(selectedRow.id)}
                      disabled={busy === selectedRow.id}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-md text-[11.5px] font-medium text-[#EF4444] border border-[#EF444430] hover:bg-[#EF444415] disabled:opacity-50 transition-colors">
                      <Icon name="x" size={12} />
                      Rechazar
                    </button>
                  </>
                )}
                {!selectedRow.alreadyConverted && (
                  <button
                    onClick={() => { closeDetail(); setConverting(selectedRow) }}
                    disabled={busy === selectedRow.id}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-md text-[11.5px] font-medium text-[#7C3AED] border border-[#7C3AED30] hover:bg-[#7C3AED15] disabled:opacity-50 transition-colors">
                    <Icon name="contacts" size={12} />
                    Convertir a contacto
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Conversion confirmation modal */}
      {converting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="bg-card border border-border/30 rounded-xl p-5 w-[380px] mx-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-[14px] font-semibold">Convertir a contacto CRM</h2>
              <button onClick={() => setConverting(null)} className="text-muted hover:text-ink">
                <Icon name="x" size={16} />
              </button>
            </div>

            <div className="rounded-lg p-3 mb-4" style={{ background: '#7C3AED15', border: '0.5px solid #7C3AED30' }}>
              <div className="text-[12.5px] font-medium">{converting.leadName ?? 'Sin nombre'}</div>
              {converting.leadCompany && <div className="text-[11px] text-muted mt-0.5">{converting.leadCompany}</div>}
              <div className="flex items-center gap-2 mt-2">
                <Chip color={TIER_COLOR[converting.leadTier] ?? '#8888AA'}>
                  {TIER_LABEL[converting.leadTier]} · {converting.leadScore}pts
                </Chip>
                <span className="text-[11px] text-muted">{converting.surveyorName}</span>
              </div>
            </div>

            <p className="text-[12px] text-muted mb-4">
              Se creará un nuevo contacto CRM con los datos de esta encuesta. La urgencia se asignará según el nivel del lead
              ({converting.leadTier === 'high' ? 'caliente' : converting.leadTier === 'medium' ? 'tibio' : 'frío'}).
              Se registrará una actividad con el contexto de la encuesta.
            </p>

            <div className="flex items-center gap-2">
              <button onClick={() => setConverting(null)}
                className="flex-1 py-2 rounded-lg text-[12.5px] text-muted border border-[#2A2A45] hover:text-ink">
                Cancelar
              </button>
              <button
                onClick={() => handleConvert(converting)}
                disabled={busy === converting.id}
                className="flex-1 py-2 rounded-lg text-[12.5px] font-medium text-white disabled:opacity-50"
                style={{ background: '#7C3AED' }}>
                {busy === converting.id ? 'Convirtiendo…' : 'Convertir y abrir contacto'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
