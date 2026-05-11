'use client'

import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Icon } from '@/components/ui/icon'
import { addMessage, deleteMessage, updateProject } from '../actions'

type Message = { id: string; text: string; date: string; userId: string | null; userName: string | null }
type User    = { id: string; name: string | null; email: string }
type Project = { id: string; name: string; userId: string | null; userName: string | null; createdAt: string; updatedAt: string }

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

function fmtDateShort(iso: string) {
  const d = new Date(iso)
  const now = new Date()
  const diff = Math.floor((now.getTime() - d.getTime()) / 86400000)
  if (diff === 0) return `hoy ${d.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}`
  if (diff === 1) return `ayer ${d.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}`
  return fmtDate(iso)
}

function initials(name: string | null, email: string | null): string {
  return ((name ?? email) ?? '?').substring(0, 2).toUpperCase()
}

const inputCls = `w-full bg-card border border-border/50 rounded-lg px-3 py-2 text-[12.5px]
  text-ink focus:outline-none focus:border-purple2/50`

export function ProjectDetailClient({
  project, messages: initialMessages, users, currentUserId, isAdmin,
}: {
  project:       Project
  messages:      Message[]
  users:         User[]
  currentUserId: string
  isAdmin:       boolean
}) {
  const [messages, setMessages]   = useState(initialMessages)
  const [text, setText]           = useState('')
  const [sending, setSending]     = useState(false)
  const [editOpen, setEditOpen]   = useState(false)
  const [editSaving, setEditSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const router = useRouter()
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function handleSend(e: React.FormEvent) {
    e.preventDefault()
    if (!text.trim()) return
    setSending(true)
    await addMessage(project.id, text)
    setText('')
    setSending(false)
    router.refresh()
  }

  async function handleDelete(msgId: string) {
    if (!confirm('¿Eliminar esta nota?')) return
    setDeletingId(msgId)
    await deleteMessage(project.id, msgId)
    setDeletingId(null)
    router.refresh()
  }

  async function handleEdit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setEditSaving(true)
    await updateProject(project.id, new FormData(e.currentTarget))
    setEditSaving(false)
    setEditOpen(false)
    router.refresh()
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-6 py-4 flex items-center justify-between shrink-0" style={{ borderBottom: '0.5px solid #2A2A45' }}>
        <div className="flex items-center gap-3 min-w-0">
          <Link href="/projects" className="text-muted hover:text-ink transition-colors shrink-0">
            <Icon name="chevron" size={14} className="rotate-180" />
          </Link>
          <div className="min-w-0">
            <h1 className="text-[15px] font-semibold truncate">{project.name}</h1>
            <p className="text-[11px] text-muted mt-0.5">
              {project.userName ? `Responsable: ${project.userName}` : 'Sin responsable'}
              {' · '}
              {messages.length} nota{messages.length !== 1 ? 's' : ''}
            </p>
          </div>
        </div>
        <button onClick={() => setEditOpen(true)}
          className="flex items-center gap-1.5 text-[12.5px] text-muted hover:text-ink
            border border-border/50 rounded-lg px-3 py-1.5 transition-colors shrink-0">
          <Icon name="edit" size={13} /> Editar
        </button>
      </div>

      {/* Messages feed */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center py-20">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-3" style={{ background: '#7C3AED20' }}>
              <Icon name="note" size={22} className="text-[#7C3AED]" />
            </div>
            <p className="text-[13px] font-medium">Sin notas aún</p>
            <p className="text-[11.5px] text-muted mt-1">Escribe la primera nota o avance del proyecto.</p>
          </div>
        ) : (
          messages.map(m => {
            const isOwn = m.userId === currentUserId
            const canDelete = isOwn || isAdmin
            return (
              <div key={m.id} className="group flex items-start gap-3">
                <div className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-white text-[10px] font-semibold"
                  style={{ background: isOwn ? '#7C3AED' : '#2A2A45' }}>
                  {initials(m.userName, null)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[11.5px] font-medium">{m.userName ?? 'Usuario'}</span>
                    <span className="text-[10px] text-muted">{fmtDateShort(m.date)}</span>
                  </div>
                  <div className="bg-card border border-border/20 rounded-xl rounded-tl-sm px-3.5 py-2.5 text-[12.5px] leading-relaxed whitespace-pre-wrap break-words">
                    {m.text}
                  </div>
                </div>
                {canDelete && (
                  <button onClick={() => handleDelete(m.id)} disabled={deletingId === m.id}
                    className="opacity-0 group-hover:opacity-100 mt-7 text-muted hover:text-[#EF4444] transition-all disabled:opacity-30 shrink-0">
                    <Icon name="x" size={12} />
                  </button>
                )}
              </div>
            )
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSend}
        className="shrink-0 px-6 py-4 flex items-end gap-3"
        style={{ borderTop: '0.5px solid #2A2A45' }}>
        <textarea
          value={text}
          onChange={e => setText(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) handleSend(e as unknown as React.FormEvent) }}
          rows={2}
          placeholder="Escribe una nota o avance… (Ctrl+Enter para enviar)"
          className="flex-1 bg-card border border-border/50 rounded-xl px-3.5 py-2.5 text-[12.5px]
            text-ink focus:outline-none focus:border-purple2/50 resize-none placeholder:text-muted/60"
        />
        <button type="submit" disabled={sending || !text.trim()}
          className="px-4 py-2.5 bg-purple2 hover:bg-[#8B4DF2] text-white rounded-xl
            text-[12.5px] font-semibold transition-colors disabled:opacity-50 shrink-0">
          {sending ? '…' : 'Enviar'}
        </button>
      </form>

      {/* Edit modal */}
      {editOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="bg-card border border-border/30 rounded-xl p-5 w-[380px] mx-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-[14px] font-semibold">Editar proyecto</h2>
              <button onClick={() => setEditOpen(false)} className="text-muted hover:text-ink">
                <Icon name="x" size={16} />
              </button>
            </div>
            <form onSubmit={handleEdit} className="space-y-3">
              <div>
                <label className="text-[11px] text-muted block mb-1">Nombre *</label>
                <input name="name" required defaultValue={project.name} className={inputCls} />
              </div>
              <div>
                <label className="text-[11px] text-muted block mb-1">Responsable</label>
                <select name="userId" defaultValue={project.userId ?? ''} className={inputCls}>
                  <option value="">Sin asignar</option>
                  {users.map(u => (
                    <option key={u.id} value={u.id}>{u.name ?? u.email}</option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <button type="button" onClick={() => setEditOpen(false)}
                  className="flex-1 py-2 rounded-lg text-[12.5px] text-muted border border-border/50 hover:text-ink">
                  Cancelar
                </button>
                <button type="submit" disabled={editSaving}
                  className="flex-1 py-2 rounded-lg text-[12.5px] font-medium text-white disabled:opacity-50"
                  style={{ background: '#7C3AED' }}>
                  {editSaving ? 'Guardando…' : 'Guardar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
