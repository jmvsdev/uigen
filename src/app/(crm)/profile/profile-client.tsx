'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Icon } from '@/components/ui/icon'
import { updateName, changePassword } from './actions'

const ROLE_LABEL: Record<string, string> = { admin: 'Administrador', surveyor: 'Vendedor' }

const inputClass = `w-full bg-card border border-border/50 rounded-lg px-3 py-2 text-[12.5px]
  text-ink focus:outline-none focus:border-purple2/50`

export function ProfileClient({
  name, email, role,
}: {
  name: string | null
  email: string
  role: string
}) {
  const router = useRouter()
  const [saving, setSaving]         = useState(false)
  const [pwSaving, setPwSaving]     = useState(false)
  const [nameMsg, setNameMsg]       = useState('')
  const [pwMsg, setPwMsg]           = useState('')
  const [pwSuccess, setPwSuccess]   = useState(false)

  const initials = (name ?? email).substring(0, 2).toUpperCase()

  async function handleName(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSaving(true); setNameMsg('')
    const res = await updateName(new FormData(e.currentTarget))
    setSaving(false)
    setNameMsg('error' in res ? (res.error ?? '') : 'Nombre actualizado')
    if (!('error' in res)) router.refresh()
  }

  async function handlePassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setPwSaving(true); setPwMsg(''); setPwSuccess(false)
    const res = await changePassword(new FormData(e.currentTarget))
    setPwSaving(false)
    if ('error' in res) {
      setPwMsg(res.error ?? '')
    } else {
      setPwSuccess(true)
      setPwMsg('Contraseña actualizada correctamente')
      ;(e.target as HTMLFormElement).reset()
    }
  }

  return (
    <div className="max-w-lg mx-auto p-6 space-y-5">
      {/* Breadcrumb */}
      <Link href="/dashboard"
        className="flex items-center gap-1.5 text-[11.5px] text-muted hover:text-ink transition-colors w-fit">
        <Icon name="chevron" size={12} className="rotate-180" />
        Dashboard
      </Link>

      {/* Header */}
      <div className="flex items-center gap-4">
        <div className="w-14 h-14 rounded-full bg-purple2 flex items-center justify-center
          text-white text-[18px] font-semibold shrink-0">
          {initials}
        </div>
        <div>
          <h1 className="text-[18px] font-semibold">{name ?? email}</h1>
          <p className="text-[12px] text-muted mt-0.5">
            {email} · {ROLE_LABEL[role] ?? role}
          </p>
        </div>
      </div>

      {/* Name section */}
      <div className="bg-panel border border-border/30 rounded-xl p-5">
        <h2 className="text-[13px] font-semibold mb-4">Nombre para mostrar</h2>
        <form onSubmit={handleName} className="space-y-3">
          <input
            name="name"
            defaultValue={name ?? ''}
            placeholder="Tu nombre completo"
            className={inputClass}
          />
          {nameMsg && (
            <p className="text-[11.5px]" style={{ color: nameMsg.includes('ctualiz') ? '#10B981' : '#EF4444' }}>
              {nameMsg}
            </p>
          )}
          <div className="flex justify-end">
            <button type="submit" disabled={saving}
              className="px-4 py-2 bg-purple2 hover:bg-[#8B4DF2] text-white rounded-lg
                text-[12.5px] font-semibold transition-colors disabled:opacity-60">
              {saving ? 'Guardando...' : 'Guardar nombre'}
            </button>
          </div>
        </form>
      </div>

      {/* Password section */}
      <div className="bg-panel border border-border/30 rounded-xl p-5">
        <h2 className="text-[13px] font-semibold mb-4">Cambiar contraseña</h2>
        <form onSubmit={handlePassword} className="space-y-3">
          <div>
            <label className="text-[11px] text-muted block mb-1">Contraseña actual *</label>
            <input name="current" type="password" required className={inputClass} />
          </div>
          <div>
            <label className="text-[11px] text-muted block mb-1">Nueva contraseña * (mín. 6 caracteres)</label>
            <input name="next" type="password" required minLength={6} className={inputClass} />
          </div>
          <div>
            <label className="text-[11px] text-muted block mb-1">Confirmar nueva contraseña *</label>
            <input name="confirm" type="password" required className={inputClass} />
          </div>
          {pwMsg && (
            <p className="text-[11.5px]" style={{ color: pwSuccess ? '#10B981' : '#EF4444' }}>
              {pwMsg}
            </p>
          )}
          <div className="flex justify-end">
            <button type="submit" disabled={pwSaving}
              className="px-4 py-2 bg-purple2 hover:bg-[#8B4DF2] text-white rounded-lg
                text-[12.5px] font-semibold transition-colors disabled:opacity-60">
              {pwSaving ? 'Guardando...' : 'Cambiar contraseña'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
