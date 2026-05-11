'use client'

import { useEffect } from 'react'
import Link from 'next/link'

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="min-h-screen bg-app flex items-center justify-center p-6">
      <div className="text-center space-y-4">
        <div className="text-[48px] leading-none select-none">⚠</div>
        <h1 className="text-[18px] font-semibold text-ink">Algo salió mal</h1>
        <p className="text-[13px] text-muted max-w-xs mx-auto">
          Ocurrió un error inesperado. Puedes intentar de nuevo o regresar al inicio.
        </p>
        <div className="flex items-center justify-center gap-3 mt-2">
          <button onClick={reset}
            className="px-4 py-2 border border-border/50 hover:border-border text-muted
              hover:text-ink rounded-lg text-[13px] transition-colors">
            Intentar de nuevo
          </button>
          <Link href="/dashboard"
            className="px-4 py-2 bg-purple2 hover:bg-[#8B4DF2] text-white
              rounded-lg text-[13px] font-semibold transition-colors">
            Ir al inicio
          </Link>
        </div>
      </div>
    </div>
  )
}
