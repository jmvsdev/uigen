'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Modal } from '@/components/ui/modal'
import { Icon } from '@/components/ui/icon'
import { createUser, updateUser, resetPassword, toggleActive } from './actions'

type User = {
  id: string
  name: string | null
  email: string
  role: string
  isActive: boolean
  createdAt: Date
}

const ROLE_LABEL: Record<string, string> = { admin: 'Administrador', surveyor: 'Vendedor' }
const ROLE_COLOR: Record<string, string> = { admin: '#7C3AED', surveyor: '#3B82F6' }

const inputClass = `w-full bg-card border border-border/50 rounded-lg px-3 py-2 text-[12.5px]
  text-ink focus:outline-none focus:border-purple2/50`

function initials(user: User) {
  return (user.name ?? user.email).substring(0, 2).toUpperCase()
}

export function UsersClient({ users, currentUserId }: { users: User[]; currentUserId: string }) {
  const router = useRouter()
  const [saving, setSaving]           = useState(false)
  const [error, setError]             = useState('')
  const [createOpen, setCreateOpen]   = useState(false)
  const [editingUser, setEditingUser] = useState<User | null>(null)
  const [resetUser, setResetUser]     = useState<User | null>(null)

  async function handleCreate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSaving(true); setError('')
    const res = await createUser(new FormData(e.currentTarget))
    setSaving(false)
    if ('error' in res) { setError(res.error ?? ''); return }
    setCreateOpen(false)
    router.refresh()
  }

  async function handleEdit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!editingUser) return
    setSaving(true); setError('')
    const res = await updateUser(editingUser.id, new FormData(e.currentTarget))
    setSaving(false)
    if ('error' in res) { setError(res.error ?? ''); return }
    setEditingUser(null)
    router.refresh()
  }

  async function handleReset(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!resetUser) return
    setSaving(true); setError('')
    const res = await resetPassword(resetUser.id, new FormData(e.currentTarget))
    setSaving(false)
    if ('error' in res) { setError(res.error ?? ''); return }
    setResetUser(null)
    router.refresh()
  }

  async function handleToggle(user: User) {
    const res = await toggleActive(user.id, !user.isActive)
    if ('error' in res) { alert(res.error); return }
    router.refresh()
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-6 py-4 flex items-center justify-between" style={{ borderBottom: '0.5px solid #2A2A45' }}>
        <div>
          <h1 className="text-[16px] font-semibold">Usuarios</h1>
          <p className="text-[11px] text-muted mt-0.5">{users.length} usuarios registrados</p>
        </div>
        <button onClick={() => { setCreateOpen(true); setError('') }}
          className="flex items-center gap-1.5 bg-purple2 hover:bg-[#8B4DF2] text-white
            rounded-lg px-3 py-1.5 text-[12.5px] font-semibold transition-colors">
          <Icon name="plus" size={14} /> Nuevo usuario
        </button>
      </div>

      {/* Table header */}
      <div className="grid grid-cols-[2fr_1fr_100px_120px] px-6 py-2 text-[10px] text-muted uppercase tracking-wider"
        style={{ borderBottom: '0.5px solid #2A2A45' }}>
        <div>Usuario</div>
        <div>Rol</div>
        <div>Estado</div>
        <div></div>
      </div>

      {/* Rows */}
      <div className="flex-1 overflow-y-auto">
        {users.map(u => (
          <div key={u.id}
            className="grid grid-cols-[2fr_1fr_100px_120px] px-6 py-3 items-center"
            style={{ borderBottom: '0.5px solid #1A1A2E' }}>

            {/* Name + email */}
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-[11px] font-semibold shrink-0"
                style={{ background: u.isActive ? '#7C3AED' : '#333355' }}>
                {initials(u)}
              </div>
              <div className="min-w-0">
                <div className="text-[12.5px] font-medium truncate">{u.name ?? '—'}</div>
                <div className="text-[10.5px] text-muted truncate">{u.email}</div>
              </div>
              {u.id === currentUserId && (
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#1A1A2E] text-muted shrink-0">tú</span>
              )}
            </div>

            {/* Role */}
            <div>
              <span className="text-[11px] px-2 py-0.5 rounded-full font-medium"
                style={{ background: ROLE_COLOR[u.role] + '22', color: ROLE_COLOR[u.role] }}>
                {ROLE_LABEL[u.role] ?? u.role}
              </span>
            </div>

            {/* Status */}
            <div>
              <span className="text-[11px] font-medium" style={{ color: u.isActive ? '#10B981' : '#8888AA' }}>
                {u.isActive ? 'Activo' : 'Inactivo'}
              </span>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-1.5 justify-end">
              <button onClick={() => { setEditingUser(u); setError('') }}
                className="text-[11px] text-muted hover:text-ink border border-border/40 rounded px-2 py-1 transition-colors">
                Editar
              </button>
              <button onClick={() => { setResetUser(u); setError('') }}
                className="text-[11px] text-muted hover:text-ink border border-border/40 rounded px-2 py-1 transition-colors">
                Clave
              </button>
              {u.id !== currentUserId && (
                <button onClick={() => handleToggle(u)}
                  className="text-[11px] border rounded px-2 py-1 transition-colors"
                  style={u.isActive
                    ? { color: '#EF4444', borderColor: '#EF444440' }
                    : { color: '#10B981', borderColor: '#10B98140' }}>
                  {u.isActive ? 'Desactivar' : 'Activar'}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Create modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Nuevo usuario">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="text-[11px] text-muted block mb-1">Nombre</label>
            <input name="name" className={inputClass} placeholder="Nombre completo" />
          </div>
          <div>
            <label className="text-[11px] text-muted block mb-1">Email *</label>
            <input name="email" type="email" required className={inputClass} placeholder="correo@empresa.com" />
          </div>
          <div>
            <label className="text-[11px] text-muted block mb-1">Contraseña * (mín. 6 caracteres)</label>
            <input name="password" type="password" required minLength={6} className={inputClass} />
          </div>
          <div>
            <label className="text-[11px] text-muted block mb-1">Rol</label>
            <select name="role" className={inputClass}>
              <option value="surveyor">Vendedor</option>
              <option value="admin">Administrador</option>
            </select>
          </div>
          {error && <p className="text-[11.5px] text-[#EF4444]">{error}</p>}
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" onClick={() => setCreateOpen(false)}
              className="px-4 py-2 text-[12.5px] text-muted hover:text-ink">Cancelar</button>
            <button type="submit" disabled={saving}
              className="px-4 py-2 bg-purple2 hover:bg-[#8B4DF2] text-white rounded-lg text-[12.5px] font-semibold disabled:opacity-60">
              {saving ? 'Creando...' : 'Crear usuario'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit modal */}
      <Modal open={!!editingUser} onClose={() => setEditingUser(null)} title="Editar usuario">
        {editingUser && (
          <form onSubmit={handleEdit} className="space-y-4">
            <div>
              <label className="text-[11px] text-muted block mb-1">Nombre</label>
              <input name="name" defaultValue={editingUser.name ?? ''} className={inputClass} />
            </div>
            <div>
              <label className="text-[11px] text-muted block mb-1">Email *</label>
              <input name="email" type="email" required defaultValue={editingUser.email} className={inputClass} />
            </div>
            <div>
              <label className="text-[11px] text-muted block mb-1">Rol</label>
              <select name="role" defaultValue={editingUser.role} className={inputClass}>
                <option value="surveyor">Vendedor</option>
                <option value="admin">Administrador</option>
              </select>
            </div>
            {error && <p className="text-[11.5px] text-[#EF4444]">{error}</p>}
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setEditingUser(null)}
                className="px-4 py-2 text-[12.5px] text-muted hover:text-ink">Cancelar</button>
              <button type="submit" disabled={saving}
                className="px-4 py-2 bg-purple2 hover:bg-[#8B4DF2] text-white rounded-lg text-[12.5px] font-semibold disabled:opacity-60">
                {saving ? 'Guardando...' : 'Guardar cambios'}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Reset password modal */}
      <Modal open={!!resetUser} onClose={() => setResetUser(null)} title="Cambiar contraseña">
        {resetUser && (
          <form onSubmit={handleReset} className="space-y-4">
            <p className="text-[12px] text-muted">
              Nueva contraseña para <span className="text-ink font-medium">{resetUser.name ?? resetUser.email}</span>
            </p>
            <div>
              <label className="text-[11px] text-muted block mb-1">Nueva contraseña * (mín. 6 caracteres)</label>
              <input name="password" type="password" required minLength={6} className={inputClass} autoFocus />
            </div>
            {error && <p className="text-[11.5px] text-[#EF4444]">{error}</p>}
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setResetUser(null)}
                className="px-4 py-2 text-[12.5px] text-muted hover:text-ink">Cancelar</button>
              <button type="submit" disabled={saving}
                className="px-4 py-2 bg-purple2 hover:bg-[#8B4DF2] text-white rounded-lg text-[12.5px] font-semibold disabled:opacity-60">
                {saving ? 'Guardando...' : 'Cambiar contraseña'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  )
}
