'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Icon } from '@/components/ui/icon'
import { Chip, URGENCY_COLORS } from '@/components/ui/chip'
import { bulkUpdateUrgency } from './actions'

type ContactRow = {
  id: string
  institution: string
  type: string
  city: string
  phone: string
  urgency: string
  lastContact: Date | null
}

const CITIES = [
  'Apodaca', 'Cadereyta Jiménez', 'García', 'General Escobedo',
  'Guadalupe', 'Juárez', 'Monterrey', 'San Nicolás de los Garza',
  'San Pedro Garza García', 'Santa Catarina', 'Santiago',
]

const TYPES = ['Hospital privado', 'Clínica', 'Consultorio']
const URGENCIES = ['caliente', 'tibio', 'frio', 'sin calificar']
const URGENCY_LABEL: Record<string, string> = { caliente: 'Caliente', tibio: 'Tibio', frio: 'Frío', 'sin calificar': 'Sin calificar' }

function formatDate(d: Date | null): string {
  if (!d) return '—'
  const now = new Date()
  const diff = Math.floor((now.getTime() - new Date(d).getTime()) / 86400000)
  if (diff === 0) return 'hoy'
  if (diff === 1) return 'ayer'
  if (diff < 7) return `hace ${diff} días`
  return new Date(d).toLocaleDateString('es-MX', { day: '2-digit', month: 'short' })
}

const URGENCY_RANK: Record<string, number> = { caliente: 0, tibio: 1, frio: 2, 'sin calificar': 3 }

type SortKey = 'institution' | 'lastContact' | 'urgency'

export function ContactsClient({
  contacts,
  onAdd,
}: {
  contacts: ContactRow[]
  onAdd: () => void
}) {
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [cityFilter, setCityFilter] = useState('')
  const [urgencyFilter, setUrgencyFilter] = useState('')
  const [sortBy, setSortBy] = useState<SortKey>('institution')

  const [selected, setSelected]                 = useState<Set<string>>(new Set())
  const [urgencyPickerOpen, setUrgencyPickerOpen] = useState(false)
  const [bulkBusy, setBulkBusy]                 = useState(false)
  const router = useRouter()

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    const list = contacts.filter(c => {
      if (typeFilter && c.type !== typeFilter) return false
      if (cityFilter && c.city !== cityFilter) return false
      if (urgencyFilter && c.urgency !== urgencyFilter) return false
      if (q && !c.institution.toLowerCase().includes(q) && !c.phone.includes(q)) return false
      return true
    })
    if (sortBy === 'lastContact') {
      list.sort((a, b) => {
        if (!a.lastContact && !b.lastContact) return 0
        if (!a.lastContact) return 1
        if (!b.lastContact) return -1
        return new Date(b.lastContact).getTime() - new Date(a.lastContact).getTime()
      })
    } else if (sortBy === 'urgency') {
      list.sort((a, b) => (URGENCY_RANK[a.urgency] ?? 9) - (URGENCY_RANK[b.urgency] ?? 9))
    }
    return list
  }, [contacts, typeFilter, cityFilter, urgencyFilter, search, sortBy])

  function toggleSelect(id: string) {
    setSelected(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id); else next.add(id)
      return next
    })
  }

  function toggleSelectAll() {
    const allSelected = filtered.length > 0 && filtered.every(c => selected.has(c.id))
    setSelected(allSelected ? new Set() : new Set(filtered.map(c => c.id)))
  }

  async function handleBulkUrgency(urgency: string) {
    setBulkBusy(true)
    setUrgencyPickerOpen(false)
    await bulkUpdateUrgency([...selected], urgency)
    setSelected(new Set())
    setBulkBusy(false)
    router.refresh()
  }

  const exportSelectedUrl = useMemo(() => {
    if (selected.size === 0) return '#'
    return `/api/export/contacts?ids=${[...selected].join(',')}`
  }, [selected])

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-6 py-4 flex items-center justify-between" style={{ borderBottom: '0.5px solid #2A2A45' }}>
        <div>
          <h1 className="text-[16px] font-semibold">Contactos</h1>
          <p className="text-[11px] text-muted mt-0.5">{filtered.length} de {contacts.length} instituciones</p>
        </div>
        <div className="flex items-center gap-2">
          <a
            href={`/api/export/contacts?type=${encodeURIComponent(typeFilter)}&city=${encodeURIComponent(cityFilter)}&urgency=${encodeURIComponent(urgencyFilter)}&search=${encodeURIComponent(search)}`}
            download="contactos.csv"
            className="flex items-center gap-1.5 border border-border/50 hover:border-border
              text-muted hover:text-ink rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition-colors">
            <Icon name="download" size={14} />
            Exportar
          </a>
          <button onClick={onAdd}
            className="flex items-center gap-1.5 bg-purple2 hover:bg-[#8B4DF2] text-white
              rounded-lg px-3 py-1.5 text-[12.5px] font-semibold transition-colors">
            <Icon name="plus" size={14} />
            Agregar
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="px-6 py-2.5 flex items-center gap-2 flex-wrap" style={{ borderBottom: '0.5px solid #2A2A45' }}>
        <div className="relative">
          <Icon name="search" size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Institución o teléfono..."
            className="pl-7 pr-3 py-1.5 bg-card border border-border/50 rounded-lg text-[12px]
              text-ink placeholder:text-muted/60 focus:outline-none focus:border-purple2/50 w-52"
          />
        </div>

        <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)}
          className="bg-card border border-border/50 rounded-lg px-2.5 py-1.5 text-[12px]
            text-muted focus:outline-none focus:border-purple2/50">
          <option value="">Todos los tipos</option>
          {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
        </select>

        <select value={cityFilter} onChange={e => setCityFilter(e.target.value)}
          className="bg-card border border-border/50 rounded-lg px-2.5 py-1.5 text-[12px]
            text-muted focus:outline-none focus:border-purple2/50">
          <option value="">Todas las ciudades</option>
          {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>

        <select value={urgencyFilter} onChange={e => setUrgencyFilter(e.target.value)}
          className="bg-card border border-border/50 rounded-lg px-2.5 py-1.5 text-[12px]
            text-muted focus:outline-none focus:border-purple2/50">
          <option value="">Todas las urgencias</option>
          {URGENCIES.map(u => <option key={u} value={u}>{URGENCY_LABEL[u]}</option>)}
        </select>

        <select value={sortBy} onChange={e => setSortBy(e.target.value as SortKey)}
          className="bg-card border border-border/50 rounded-lg px-2.5 py-1.5 text-[12px]
            text-muted focus:outline-none focus:border-purple2/50 ml-auto">
          <option value="institution">A → Z</option>
          <option value="lastContact">Último contacto</option>
          <option value="urgency">Urgencia</option>
        </select>

        {(typeFilter || cityFilter || urgencyFilter || search) && (
          <button onClick={() => { setTypeFilter(''); setCityFilter(''); setUrgencyFilter(''); setSearch('') }}
            className="text-[11px] text-muted hover:text-ink flex items-center gap-1">
            <Icon name="x" size={12} /> Limpiar
          </button>
        )}
      </div>

      {/* Table */}
      <div className="flex-1 overflow-y-auto">
        {/* Header row */}
        <div className="grid grid-cols-[28px_2fr_1fr_1fr_120px] px-4 py-2 text-[10px] text-muted uppercase tracking-wider"
          style={{ borderBottom: '0.5px solid #2A2A45' }}>
          <input
            type="checkbox"
            aria-label="Seleccionar todos"
            checked={filtered.length > 0 && filtered.every(c => selected.has(c.id))}
            onChange={toggleSelectAll}
            className="w-3.5 h-3.5 accent-[#7C3AED] cursor-pointer"
          />
          <div>Institución</div>
          <div>Ciudad</div>
          <div>Urgencia</div>
          <div>Último contacto</div>
        </div>

        {filtered.length === 0 && (
          <div className="flex items-center justify-center py-20 text-muted text-sm">
            Sin resultados para los filtros actuales
          </div>
        )}

        {filtered.map(c => (
          <div key={c.id}
            className={`grid grid-cols-[28px_2fr_1fr_1fr_120px] px-4 py-3 items-center transition-colors
              ${selected.has(c.id) ? 'bg-[#7C3AED10]' : 'hover:bg-[#12121F]'}`}
            style={{ borderBottom: '0.5px solid #1A1A2E' }}>
            <input
              type="checkbox"
              aria-label={`Seleccionar ${c.institution}`}
              checked={selected.has(c.id)}
              onChange={() => toggleSelect(c.id)}
              className="w-3.5 h-3.5 accent-[#7C3AED] cursor-pointer"
            />
            <Link href={`/contacts/${c.id}`} className="flex flex-col min-w-0 pr-4">
              <div className="text-[12.5px] font-medium truncate">{c.institution}</div>
              <div className="text-[10.5px] text-muted mt-0.5">{c.type}</div>
            </Link>
            <div className="text-[12px] text-muted">{c.city}</div>
            <div>
              <Chip color={URGENCY_COLORS[c.urgency] ?? '#8888AA'}>
                {c.urgency}
              </Chip>
            </div>
            <div className="text-[11px] text-muted">{formatDate(c.lastContact)}</div>
          </div>
        ))}
      </div>

      {/* Bulk action bar */}
      {selected.size > 0 && (
        <div className="bg-[#0D0D1A] border-t border-border/40 px-6 py-3 flex items-center gap-3 z-10 shrink-0">
          <span className="text-[12px] text-muted">
            {selected.size} seleccionado{selected.size !== 1 ? 's' : ''}
          </span>

          <div className="relative">
            <button
              onClick={() => setUrgencyPickerOpen(p => !p)}
              disabled={bulkBusy}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border/50
                text-[12px] hover:border-purple2/50 transition-colors disabled:opacity-50">
              Cambiar urgencia
              <Icon name="chevron" size={11} className="rotate-90" />
            </button>
            {urgencyPickerOpen && (
              <div className="absolute bottom-full mb-2 left-0 bg-card border border-border/30 rounded-xl overflow-hidden shadow-xl min-w-[148px] z-20">
                {URGENCIES.map(u => (
                  <button key={u} onClick={() => handleBulkUrgency(u)}
                    className="w-full text-left px-3 py-2.5 text-[12px] hover:bg-[#12121F] transition-colors flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ background: URGENCY_COLORS[u] ?? '#8888AA' }} />
                    {URGENCY_LABEL[u]}
                  </button>
                ))}
              </div>
            )}
          </div>

          <a
            href={exportSelectedUrl}
            download="contactos-seleccion.csv"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border/50
              text-[12px] text-muted hover:text-ink hover:border-border transition-colors">
            <Icon name="download" size={13} />
            Exportar selección
          </a>

          <button
            onClick={() => setSelected(new Set())}
            className="ml-auto flex items-center gap-1 text-[11.5px] text-muted hover:text-ink transition-colors">
            <Icon name="x" size={12} />
            Deseleccionar
          </button>
        </div>
      )}
    </div>
  )
}
