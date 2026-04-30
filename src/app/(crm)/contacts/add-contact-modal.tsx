'use client'

import { useState } from 'react'
import { Modal } from '@/components/ui/modal'
import { createContact } from './actions'

const TYPES = ['Hospital privado', 'Clínica', 'Consultorio']
const CITIES = [
  'Apodaca', 'Cadereyta Jiménez', 'García', 'General Escobedo',
  'Guadalupe', 'Juárez', 'Monterrey', 'San Nicolás de los Garza',
  'San Pedro Garza García', 'Santa Catarina', 'Santiago',
]

export function AddContactModal({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const result = await createContact(new FormData(e.currentTarget))

    if (result?.error) {
      setError(result.error)
      setLoading(false)
    } else {
      onClose()
      setLoading(false)
    }
  }

  const inputClass = `w-full bg-card border border-border/50 rounded-lg px-3 py-2 text-[12.5px]
    text-ink focus:outline-none focus:border-purple2/50 placeholder:text-muted/50`

  return (
    <Modal open={open} onClose={onClose} title="Agregar institución">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="text-[11px] text-muted block mb-1">Institución *</label>
          <input name="institution" required placeholder="Nombre de la institución"
            className={inputClass} />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-[11px] text-muted block mb-1">Tipo *</label>
            <select name="type" required className={inputClass}>
              <option value="">Seleccionar...</option>
              {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[11px] text-muted block mb-1">Ciudad *</label>
            <select name="city" required className={inputClass}>
              <option value="">Seleccionar...</option>
              {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-[11px] text-muted block mb-1">Teléfono</label>
            <input name="phone" placeholder="+52 81 ..." className={inputClass} />
          </div>
          <div>
            <label className="text-[11px] text-muted block mb-1">Email</label>
            <input name="email" type="email" placeholder="contacto@..." className={inputClass} />
          </div>
        </div>

        <div>
          <label className="text-[11px] text-muted block mb-1">Dirección</label>
          <input name="address" placeholder="Calle, Col., Ciudad, CP" className={inputClass} />
        </div>

        <div>
          <label className="text-[11px] text-muted block mb-1">Urgencia</label>
          <select name="urgency" className={inputClass}>
            <option value="sin calificar">Sin calificar</option>
            <option value="calificado">Calificado</option>
            <option value="urgente">Urgente</option>
            <option value="no interesado">No interesado</option>
          </select>
        </div>

        {error && (
          <p className="text-[12px] text-[#EF4444]">{error}</p>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose}
            className="px-4 py-2 text-[12.5px] text-muted hover:text-ink transition-colors">
            Cancelar
          </button>
          <button type="submit" disabled={loading}
            className="px-4 py-2 bg-purple2 hover:bg-[#8B4DF2] text-white rounded-lg
              text-[12.5px] font-semibold transition-colors disabled:opacity-60">
            {loading ? 'Guardando...' : 'Agregar'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
