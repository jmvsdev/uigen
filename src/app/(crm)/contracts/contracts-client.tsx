'use client'

import { useState, useMemo } from 'react'
import { Icon } from '@/components/ui/icon'
import { Chip } from '@/components/ui/chip'
import { ContractFormModal, type ContractRow } from './contract-form-modal'

type ContactOption = { id: string; institution: string }

const SEMAFORO_COLOR: Record<string, string> = {
  verde:    '#10B981',
  amarillo: '#F59E0B',
  rojo:     '#EF4444',
  gris:     '#8888AA',
}

const ESTADO_COLOR: Record<string, string> = {
  'Activo':        '#10B981',
  'Por renovar':   '#F59E0B',
  'En renovación': '#3B82F6',
  'Vencido':       '#EF4444',
  'Cancelado':     '#8888AA',
}

function diasRestantes(fechaVence: string): number {
  return Math.ceil((new Date(fechaVence).getTime() - Date.now()) / 86400000)
}

function semaforo(estado: string, fechaVence: string): string {
  if (estado === 'Cancelado') return 'gris'
  const d = diasRestantes(fechaVence)
  if (d > 60) return 'verde'
  if (d > 30) return 'amarillo'
  return 'rojo'
}

function fmtDias(dias: number): string {
  if (dias < 0)   return `Venció hace ${Math.abs(dias)}d`
  if (dias === 0) return 'Vence hoy'
  return `${dias}d`
}

function fmtMonto(n: number, moneda: string): string {
  return '$' + n.toLocaleString('es-MX', { maximumFractionDigits: 0 }) + ' ' + moneda
}

export function ContractsClient({
  contracts,
  contacts,
}: {
  contracts: ContractRow[]
  contacts: ContactOption[]
}) {
  const [search,      setSearch]      = useState('')
  const [estadoF,     setEstadoF]     = useState('')
  const [tipoF,       setTipoF]       = useState('')
  const [modal,       setModal]       = useState<{ open: boolean; initial?: ContractRow }>({ open: false })

  const filtered = useMemo(() => {
    return contracts.filter(c => {
      if (estadoF && c.estado !== estadoF) return false
      if (tipoF   && c.tipo   !== tipoF)   return false
      if (search  && !c.numero.toLowerCase().includes(search.toLowerCase())
                  && !c.clienteNombre.toLowerCase().includes(search.toLowerCase())) return false
      return true
    })
  }, [contracts, estadoF, tipoF, search])

  const stats = useMemo(() => {
    const activos  = contracts.filter(c => c.estado === 'Activo')
    const porRenovar = contracts.filter(c => {
      const d = diasRestantes(c.fechaVence)
      return (c.estado === 'Activo' || c.estado === 'Por renovar') && d <= 60
    })
    const vencidos = contracts.filter(c => c.estado === 'Vencido')
    const total    = contracts.reduce((s, c) => s + (c.estado !== 'Cancelado' && c.estado !== 'Vencido' ? c.monto : 0), 0)
    return { activos: activos.length, porRenovar: porRenovar.length, vencidos: vencidos.length, total }
  }, [contracts])

  const inputCls = `bg-card border border-border/50 rounded-lg px-2.5 py-1.5 text-[12px]
    text-muted focus:outline-none focus:border-purple2/50`

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-6 py-4 flex items-center justify-between" style={{ borderBottom: '0.5px solid #2A2A45' }}>
        <div>
          <h1 className="text-[16px] font-semibold">Contratos</h1>
          <p className="text-[11px] text-muted mt-0.5">{filtered.length} de {contracts.length} contratos</p>
        </div>
        <button onClick={() => setModal({ open: true })}
          className="flex items-center gap-1.5 bg-purple2 hover:bg-[#8B4DF2] text-white
            rounded-lg px-3 py-1.5 text-[12.5px] font-semibold transition-colors">
          <Icon name="plus" size={14} />
          Nuevo contrato
        </button>
      </div>

      {/* Stats */}
      <div className="px-6 py-3 grid grid-cols-4 gap-3" style={{ borderBottom: '0.5px solid #2A2A45' }}>
        <StatCard label="Activos"     value={stats.activos}    color="#10B981" />
        <StatCard label="Por vencer"  value={stats.porRenovar} color="#F59E0B" />
        <StatCard label="Vencidos"    value={stats.vencidos}   color="#EF4444" />
        <StatCard label="Valor activo" value={fmtMonto(stats.total, 'MXN')} color="#7C3AED" isText />
      </div>

      {/* Filters */}
      <div className="px-6 py-2.5 flex items-center gap-2 flex-wrap" style={{ borderBottom: '0.5px solid #2A2A45' }}>
        <div className="relative">
          <Icon name="search" size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Número o cliente..."
            className="pl-7 pr-3 py-1.5 bg-card border border-border/50 rounded-lg text-[12px]
              text-ink placeholder:text-muted/60 focus:outline-none focus:border-purple2/50 w-52" />
        </div>

        <select value={estadoF} onChange={e => setEstadoF(e.target.value)} className={inputCls}>
          <option value="">Todos los estados</option>
          {['Activo','Por renovar','En renovación','Vencido','Cancelado'].map(s =>
            <option key={s} value={s}>{s}</option>
          )}
        </select>

        <select value={tipoF} onChange={e => setTipoF(e.target.value)} className={inputCls}>
          <option value="">Todos los tipos</option>
          {['Servicios','Suministros','Arrendamiento','Consultoría','Otro'].map(t =>
            <option key={t} value={t}>{t}</option>
          )}
        </select>

        {(estadoF || tipoF || search) && (
          <button onClick={() => { setEstadoF(''); setTipoF(''); setSearch('') }}
            className="text-[11px] text-muted hover:text-ink flex items-center gap-1">
            <Icon name="x" size={12} /> Limpiar
          </button>
        )}
      </div>

      {/* Table */}
      <div className="flex-1 overflow-y-auto">
        <div className="grid grid-cols-[1fr_2fr_1fr_120px_100px_90px] px-6 py-2 text-[10px] text-muted uppercase tracking-wider"
          style={{ borderBottom: '0.5px solid #2A2A45' }}>
          <div>Número</div>
          <div>Cliente</div>
          <div>Tipo</div>
          <div>Estado</div>
          <div>Vencimiento</div>
          <div className="text-right">Monto</div>
        </div>

        {filtered.length === 0 && (
          <div className="flex items-center justify-center py-20 text-muted text-sm">
            Sin contratos para los filtros actuales
          </div>
        )}

        {filtered.map(c => {
          const s    = semaforo(c.estado, c.fechaVence)
          const dias = diasRestantes(c.fechaVence)
          const dot  = SEMAFORO_COLOR[s]

          return (
            <div key={c.id}
              onClick={() => setModal({ open: true, initial: c })}
              className="grid grid-cols-[1fr_2fr_1fr_120px_100px_90px] px-6 py-3 items-center
                hover:bg-[#12121F] transition-colors cursor-pointer"
              style={{ borderBottom: '0.5px solid #1A1A2E' }}>

              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full flex-shrink-0"
                  style={{ background: dot, boxShadow: s !== 'verde' && s !== 'gris' ? `0 0 4px ${dot}` : 'none' }} />
                <span className="text-[12px] font-mono font-medium">{c.numero}</span>
              </div>

              <div className="text-[12px] truncate pr-4 text-muted">{c.clienteNombre}</div>

              <div className="text-[11.5px] text-muted">{c.tipo}</div>

              <div>
                <Chip color={ESTADO_COLOR[c.estado] ?? '#8888AA'}>{c.estado}</Chip>
              </div>

              <div>
                <div className="text-[11.5px]" style={{ color: dot }}>{fmtDias(dias)}</div>
                <div className="text-[10px] text-muted">{c.fechaVence}</div>
              </div>

              <div className="text-right text-[12px] font-medium">{fmtMonto(c.monto, c.moneda)}</div>
            </div>
          )
        })}
      </div>

      <ContractFormModal
        open={modal.open}
        initial={modal.initial}
        contacts={contacts}
        onClose={() => setModal({ open: false })}
      />
    </div>
  )
}

function StatCard({ label, value, color, isText = false }: {
  label: string; value: number | string; color: string; isText?: boolean
}) {
  return (
    <div className="bg-card border border-border/30 rounded-lg px-4 py-3">
      <div className="text-[10px] text-muted uppercase tracking-wider mb-1">{label}</div>
      <div className="text-[18px] font-semibold" style={{ color }}>
        {isText ? value : value}
      </div>
    </div>
  )
}
