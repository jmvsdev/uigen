'use client'

import Link from 'next/link'
import { Chip } from '@/components/ui/chip'

const STAGE_LABEL: Record<string, string> = {
  prospect: 'Prospecto', qualified: 'Calificado', proposal: 'Propuesta',
  negotiation: 'Negociación', won: 'Ganado', lost: 'Perdido',
}
const STAGE_COLOR: Record<string, string> = {
  prospect: '#8888AA', qualified: '#3B82F6', proposal: '#F59E0B',
  negotiation: '#7C3AED', won: '#10B981', lost: '#EF4444',
}
const URGENCY_COLOR: Record<string, string> = {
  caliente: '#EF4444', tibio: '#F59E0B', frio: '#3B82F6', 'sin calificar': '#8888AA',
}
const ESTADO_COLOR: Record<string, string> = {
  'Activo': '#10B981', 'Por renovar': '#F59E0B', 'En renovación': '#3B82F6',
  'Vencido': '#EF4444', 'Cancelado': '#8888AA',
}

function fmtMXN(n: number) {
  if (n >= 1_000_000) return '$' + (n / 1_000_000).toFixed(1) + 'M MXN'
  if (n >= 1_000)     return '$' + (n / 1_000).toFixed(0) + 'K MXN'
  return '$' + n.toLocaleString('es-MX') + ' MXN'
}

function HBar({ label, value, max, color, sub }: {
  label: string; value: number; max: number; color: string; sub?: string
}) {
  return (
    <div>
      <div className="flex items-center justify-between mb-1 text-[12px]">
        <span className="font-medium" style={{ color }}>{label}</span>
        <div className="flex items-center gap-3 text-[11px]">
          {sub && <span className="text-muted">{sub}</span>}
          <span className="font-semibold">{value}</span>
        </div>
      </div>
      <div className="h-2 bg-[#1A1A2E] rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all"
          style={{ width: `${max > 0 ? (value / max) * 100 : 0}%`, background: color }} />
      </div>
    </div>
  )
}

type UrgencyRow  = { label: string; count: number }
type TypeRow     = { label: string; count: number }
type StageRow    = { stage: string; count: number; value: number }
type EstadoRow   = { estado: string; count: number; monto: number }
type ContactRow  = { id: string; institution: string; city: string; urgency: string; deals: number; activities: number }

export function ReportsClient({
  contactsByUrgency, contactsByType, dealsByStage, contractsByEstado, topContacts,
}: {
  contactsByUrgency: UrgencyRow[]
  contactsByType:    TypeRow[]
  dealsByStage:      StageRow[]
  contractsByEstado: EstadoRow[]
  topContacts:       ContactRow[]
}) {
  const maxUrgency = Math.max(...contactsByUrgency.map(r => r.count), 1)
  const maxType    = Math.max(...contactsByType.map(r => r.count), 1)
  const maxStage   = Math.max(...dealsByStage.map(r => r.count), 1)
  const maxEstado  = Math.max(...contractsByEstado.map(r => r.count), 1)
  const totalContacts = contactsByUrgency.reduce((s, r) => s + r.count, 0)
  const pipelineTotal = dealsByStage.filter(r => !['won','lost'].includes(r.stage)).reduce((s, r) => s + r.value, 0)
  const contractTotal = contractsByEstado.filter(r => r.estado === 'Activo').reduce((s, r) => s + r.monto, 0)

  const URGENCY_ORDER = ['caliente', 'tibio', 'frio', 'sin calificar']
  const sortedUrgency = [...contactsByUrgency].sort((a, b) =>
    URGENCY_ORDER.indexOf(a.label) - URGENCY_ORDER.indexOf(b.label))
  const STAGE_ORDER = ['prospect', 'qualified', 'proposal', 'negotiation', 'won', 'lost']
  const sortedStage = [...dealsByStage].sort((a, b) =>
    STAGE_ORDER.indexOf(a.stage) - STAGE_ORDER.indexOf(b.stage))

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      <div className="px-6 py-4" style={{ borderBottom: '0.5px solid #2A2A45' }}>
        <h1 className="text-[16px] font-semibold">Reportes</h1>
        <p className="text-[11px] text-muted mt-0.5">{totalContacts} contactos · {fmtMXN(pipelineTotal)} en pipeline · {fmtMXN(contractTotal)} en contratos activos</p>
      </div>

      <div className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-4">

        {/* Contactos por urgencia */}
        <Card title="Contactos por urgencia">
          <div className="space-y-3">
            {sortedUrgency.map(r => (
              <HBar key={r.label} label={r.label} value={r.count} max={maxUrgency}
                color={URGENCY_COLOR[r.label] ?? '#8888AA'}
                sub={totalContacts > 0 ? `${Math.round(r.count / totalContacts * 100)}%` : undefined} />
            ))}
          </div>
        </Card>

        {/* Contactos por tipo */}
        <Card title="Contactos por tipo de institución">
          <div className="space-y-3">
            {contactsByType.map(r => (
              <HBar key={r.label} label={r.label} value={r.count} max={maxType}
                color="#7C3AED"
                sub={totalContacts > 0 ? `${Math.round(r.count / totalContacts * 100)}%` : undefined} />
            ))}
          </div>
        </Card>

        {/* Pipeline por etapa */}
        <Card title="Pipeline por etapa">
          {dealsByStage.length === 0 ? (
            <p className="text-muted text-sm py-4 text-center">Sin oportunidades</p>
          ) : (
            <div className="space-y-3">
              {sortedStage.map(r => (
                <HBar key={r.stage} label={STAGE_LABEL[r.stage] ?? r.stage} value={r.count}
                  max={maxStage} color={STAGE_COLOR[r.stage] ?? '#8888AA'}
                  sub={r.value > 0 ? fmtMXN(r.value) : undefined} />
              ))}
            </div>
          )}
        </Card>

        {/* Contratos por estado */}
        <Card title="Contratos por estado">
          {contractsByEstado.length === 0 ? (
            <p className="text-muted text-sm py-4 text-center">Sin contratos</p>
          ) : (
            <div className="space-y-3">
              {contractsByEstado.map(r => (
                <HBar key={r.estado} label={r.estado} value={r.count} max={maxEstado}
                  color={ESTADO_COLOR[r.estado] ?? '#8888AA'}
                  sub={r.monto > 0 ? fmtMXN(r.monto) : undefined} />
              ))}
            </div>
          )}
        </Card>

        {/* Top contactos */}
        <div className="lg:col-span-2">
          <Card title="Contactos con más actividad">
            {topContacts.length === 0 ? (
              <p className="text-muted text-sm py-4 text-center">Sin datos</p>
            ) : (
              <div className="divide-y divide-[#1A1A2E]">
                {topContacts.map(c => (
                  <Link key={c.id} href={`/contacts/${c.id}`}
                    className="flex items-center justify-between py-2.5 hover:bg-[#12121F] -mx-3 px-3 rounded transition-colors">
                    <div className="flex-1 min-w-0 pr-4">
                      <div className="text-[12.5px] font-medium truncate">{c.institution}</div>
                      <div className="text-[10.5px] text-muted">{c.city}</div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Chip color={URGENCY_COLOR[c.urgency] ?? '#8888AA'}>{c.urgency}</Chip>
                      <div className="text-center min-w-[48px]">
                        <div className="text-[14px] font-semibold">{c.deals}</div>
                        <div className="text-[9px] text-muted uppercase">negocios</div>
                      </div>
                      <div className="text-center min-w-[48px]">
                        <div className="text-[14px] font-semibold">{c.activities}</div>
                        <div className="text-[9px] text-muted uppercase">actividades</div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-card border border-border/30 rounded-xl p-5">
      <h2 className="text-[13px] font-semibold mb-4">{title}</h2>
      {children}
    </div>
  )
}
