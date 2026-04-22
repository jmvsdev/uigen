"use client"

import { useState } from "react"
import Link from "next/link"

const TIER_CLS: Record<string, string> = {
  high: "bg-green-100 text-green-800 border-green-200",
  medium: "bg-yellow-100 text-yellow-800 border-yellow-200",
  low: "bg-gray-100 text-gray-600 border-gray-200",
}
const TIER_LABEL: Record<string, string> = { high: "Alto", medium: "Medio", low: "Bajo" }

const STATUS_OPTIONS = [
  { value: "new", label: "Nuevo" },
  { value: "contacted", label: "Contactado" },
  { value: "converted", label: "Convertido" },
  { value: "discarded", label: "Descartado" },
]

interface Lead {
  id: string
  tier: string
  score: number
  status: string
  name: string | null
  phone: string | null
  email: string | null
  company: string | null
  notes: string | null
  createdAt: Date
  submission: {
    id: string
    template: { name: string }
    surveyor: { name: string | null; email: string }
  }
}

export function LeadsTable({ leads }: { leads: Lead[] }) {
  const [updating, setUpdating] = useState<string | null>(null)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [localData, setLocalData] = useState<Record<string, Partial<Lead>>>({})

  const update = async (id: string, data: Partial<Lead>) => {
    setUpdating(id)
    const res = await fetch(`/api/admin/leads/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    })
    if (res.ok) {
      setLocalData((prev) => ({ ...prev, [id]: { ...(prev[id] ?? {}), ...data } }))
    }
    setUpdating(null)
  }

  if (leads.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center">
        <p className="text-gray-400">No hay leads con este filtro.</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {leads.map((lead) => {
        const merged = { ...lead, ...(localData[lead.id] ?? {}) }
        const isExpanded = expanded === lead.id
        return (
          <div
            key={lead.id}
            className={`rounded-xl bg-white border overflow-hidden transition-all ${
              merged.tier === "high"
                ? "border-green-200"
                : merged.tier === "medium"
                ? "border-yellow-200"
                : "border-gray-200"
            }`}
          >
            <div className="p-4 flex items-start gap-3">
              {/* Tier badge */}
              <span
                className={`rounded-lg px-2.5 py-1 text-xs font-bold border flex-shrink-0 ${TIER_CLS[merged.tier]}`}
              >
                {TIER_LABEL[merged.tier]}
                <br />
                <span className="font-normal">{merged.score}pts</span>
              </span>

              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium text-gray-900">{merged.name ?? merged.submission.template.name}</p>
                    <p className="text-xs text-gray-500">
                      Encuesta: {merged.submission.template.name} · Encuestador:{" "}
                      {merged.submission.surveyor.name ?? merged.submission.surveyor.email}
                    </p>
                    {merged.phone && <p className="text-xs text-gray-600 mt-0.5">📞 {merged.phone}</p>}
                    {merged.email && <p className="text-xs text-gray-600">✉ {merged.email}</p>}
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <select
                      value={merged.status}
                      disabled={updating === lead.id}
                      onChange={(e) => update(lead.id, { status: e.target.value })}
                      className="text-xs border border-gray-200 rounded-lg px-2 py-1 focus:outline-none focus:border-blue-400"
                    >
                      {STATUS_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={() => setExpanded(isExpanded ? null : lead.id)}
                      className="text-xs text-blue-600 hover:text-blue-800"
                    >
                      {isExpanded ? "Cerrar" : "Editar"}
                    </button>
                    <Link
                      href={`/admin/submissions/${lead.submission.id}`}
                      className="text-xs text-gray-400 hover:text-gray-600"
                    >
                      Ver →
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            {/* Expanded editor */}
            {isExpanded && (
              <LeadEditor lead={merged} onSave={(d) => update(lead.id, d)} saving={updating === lead.id} />
            )}
          </div>
        )
      })}
    </div>
  )
}

function LeadEditor({
  lead,
  onSave,
  saving,
}: {
  lead: Partial<Lead>
  onSave: (d: Partial<Lead>) => void
  saving: boolean
}) {
  const [form, setForm] = useState({
    name: lead.name ?? "",
    phone: lead.phone ?? "",
    email: lead.email ?? "",
    company: lead.company ?? "",
    notes: lead.notes ?? "",
  })

  const input =
    "w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"

  return (
    <div className="border-t border-gray-100 bg-gray-50 p-4">
      <div className="grid sm:grid-cols-2 gap-3 mb-3">
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Nombre</label>
          <input
            value={form.name}
            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            className={input}
            placeholder="Nombre del contacto"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Teléfono</label>
          <input
            value={form.phone}
            onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
            className={input}
            placeholder="+52 55 0000 0000"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Email</label>
          <input
            value={form.email}
            onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
            className={input}
            placeholder="email@empresa.com"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-500 mb-1">Empresa</label>
          <input
            value={form.company}
            onChange={(e) => setForm((p) => ({ ...p, company: e.target.value }))}
            className={input}
            placeholder="Nombre de la empresa"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-medium text-gray-500 mb-1">Notas</label>
          <textarea
            value={form.notes}
            onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
            rows={2}
            className={input}
            placeholder="Observaciones del lead..."
          />
        </div>
      </div>
      <button
        onClick={() => onSave(form)}
        disabled={saving}
        className="rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 disabled:opacity-50 transition-colors"
      >
        {saving ? "Guardando..." : "Guardar cambios"}
      </button>
    </div>
  )
}
