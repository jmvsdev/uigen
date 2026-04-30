'use client'

import { useState } from 'react'
import { login } from './actions'
import { Icon } from '@/components/ui/icon'

export function LoginForm() {
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const result = await login(new FormData(e.currentTarget))
    if (result?.error) {
      setError(result.error)
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}
      className="w-full max-w-[360px] bg-panel border border-border/30 rounded-xl p-8 space-y-5">

      {/* Logo */}
      <div className="flex items-center gap-3 mb-2">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm"
          style={{ background: 'linear-gradient(135deg,#7C3AED 0%,#370850 100%)' }}>G</div>
        <div>
          <div className="text-[14px] font-semibold">Gestum CRM</div>
          <div className="text-[10px] text-muted uppercase tracking-wider">Equipos médicos · MX</div>
        </div>
      </div>

      {/* Fields */}
      <div className="space-y-1">
        <label className="text-[11px] text-muted">Correo electrónico</label>
        <input name="email" type="email" required autoComplete="email"
          className="w-full bg-card border border-border/50 rounded-lg px-3 py-2 text-[13px] text-ink
            focus:outline-none focus:border-purple2/60 placeholder:text-muted/50" />
      </div>

      <div className="space-y-1">
        <label className="text-[11px] text-muted">Contraseña</label>
        <input name="password" type="password" required autoComplete="current-password"
          className="w-full bg-card border border-border/50 rounded-lg px-3 py-2 text-[13px] text-ink
            focus:outline-none focus:border-purple2/60 placeholder:text-muted/50" />
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-2 bg-[#2a1a1a] border border-[#EF4444]/30 rounded-lg px-3 py-2">
          <Icon name="alert" size={14} className="text-[#EF4444] shrink-0" />
          <span className="text-[12px] text-[#EF4444]">{error}</span>
        </div>
      )}

      <button type="submit" disabled={loading}
        className="w-full bg-purple2 hover:bg-[#8B4DF2] text-white rounded-lg py-2.5 text-[13px]
          font-semibold transition-colors disabled:opacity-60">
        {loading ? 'Iniciando sesión...' : 'Iniciar sesión'}
      </button>
    </form>
  )
}
