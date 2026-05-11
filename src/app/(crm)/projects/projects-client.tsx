'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Icon } from '@/components/ui/icon'
import { createProject, deleteProject } from './actions'

type Project = {
  id: string
  name: string
  userId: string | null
  userName: string | null
  messageCount: number
  createdAt: string
  updatedAt: string
}

type User = { id: string; name: string | null; email: string }

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function ProjectsClient({ projects, users }: { projects: Project[]; users: User[] }) {
  const [modalOpen, setModalOpen] = useState(false)
  const [name, setName] = useState('')
  const [userId, setUserId] = useState('')
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState<string | null>(null)

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    setSaving(true)
    await createProject({ name: name.trim(), userId: userId || null })
    setName('')
    setUserId('')
    setSaving(false)
    setModalOpen(false)
  }

  async function handleDelete(id: string) {
    if (!confirm('¿Eliminar este proyecto?')) return
    setDeleting(id)
    await deleteProject(id)
    setDeleting(null)
  }

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      <div className="px-6 py-4 flex items-center justify-between" style={{ borderBottom: '0.5px solid #2A2A45' }}>
        <div>
          <h1 className="text-[16px] font-semibold">Proyectos</h1>
          <p className="text-[11px] text-muted mt-0.5">{projects.length} proyecto{projects.length !== 1 ? 's' : ''}</p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium text-white"
          style={{ background: '#7C3AED' }}>
          <Icon name="plus" size={13} />
          Nuevo proyecto
        </button>
      </div>

      <div className="p-6">
        {projects.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-3" style={{ background: '#7C3AED20' }}>
              <Icon name="projects" size={22} className="text-[#7C3AED]" />
            </div>
            <p className="text-[14px] font-medium">Sin proyectos</p>
            <p className="text-[12px] text-muted mt-1">Crea el primer proyecto para comenzar.</p>
            <button
              onClick={() => setModalOpen(true)}
              className="mt-4 flex items-center gap-1.5 px-4 py-2 rounded-lg text-[12px] font-medium text-white"
              style={{ background: '#7C3AED' }}>
              <Icon name="plus" size={13} />
              Nuevo proyecto
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {projects.map(p => (
              <div key={p.id} className="relative group">
                <Link href={`/projects/${p.id}`}
                  className="block bg-card border border-border/30 rounded-xl p-4 hover:border-[#3a3a5a] transition-colors">
                  <div className="flex items-start justify-between gap-2">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ background: '#7C3AED20' }}>
                      <Icon name="projects" size={15} className="text-[#7C3AED]" />
                    </div>
                    <div className="w-5 h-5" /> {/* spacer so button doesn't overlap */}
                  </div>
                  <div className="mt-2.5">
                    <div className="text-[13px] font-semibold leading-snug">{p.name}</div>
                    {p.userName && (
                      <div className="text-[11px] text-muted mt-0.5">{p.userName}</div>
                    )}
                  </div>
                  <div className="mt-3 pt-2.5 flex items-center justify-between text-[10.5px] text-muted" style={{ borderTop: '0.5px solid #2A2A45' }}>
                    <span>{p.messageCount} nota{p.messageCount !== 1 ? 's' : ''}</span>
                    <span>{fmtDate(p.updatedAt)}</span>
                  </div>
                </Link>
                <button
                  onClick={() => handleDelete(p.id)}
                  disabled={deleting === p.id}
                  className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 p-1 rounded text-muted hover:text-[#EF4444] transition-all z-10">
                  <Icon name="x" size={13} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="bg-card border border-border/30 rounded-xl p-5 w-[360px] mx-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-[14px] font-semibold">Nuevo proyecto</h2>
              <button onClick={() => setModalOpen(false)} className="text-muted hover:text-ink">
                <Icon name="x" size={16} />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3">
              <div>
                <label className="text-[11px] text-muted block mb-1">Nombre del proyecto *</label>
                <input
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Ej. Hospital Christus — Ultrasonidos 2026"
                  required
                  className="w-full bg-[#12121F] border border-[#2A2A45] rounded-md px-3 py-2 text-[12.5px] outline-none focus:border-[#7C3AED]"
                />
              </div>
              <div>
                <label className="text-[11px] text-muted block mb-1">Responsable</label>
                <select
                  value={userId}
                  onChange={e => setUserId(e.target.value)}
                  className="w-full bg-[#12121F] border border-[#2A2A45] rounded-md px-3 py-2 text-[12.5px] outline-none focus:border-[#7C3AED]">
                  <option value="">Sin asignar</option>
                  {users.map(u => (
                    <option key={u.id} value={u.id}>{u.name ?? u.email}</option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="flex-1 py-2 rounded-lg text-[12.5px] font-medium text-muted border border-[#2A2A45] hover:text-ink">
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving || !name.trim()}
                  className="flex-1 py-2 rounded-lg text-[12.5px] font-medium text-white disabled:opacity-50"
                  style={{ background: '#7C3AED' }}>
                  {saving ? 'Creando…' : 'Crear proyecto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
