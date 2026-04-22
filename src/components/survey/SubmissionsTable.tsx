"use client"

import Link from "next/link"
import { useState } from "react"

const TIER_CLS: Record<string, string> = {
  high: "bg-green-100 text-green-800",
  medium: "bg-yellow-100 text-yellow-800",
  low: "bg-gray-100 text-gray-600",
}
const TIER_LABEL: Record<string, string> = { high: "Alto", medium: "Medio", low: "Bajo" }

interface Submission {
  id: string
  status: string
  leadTier: string
  leadScore: number
  latitude: number | null
  longitude: number | null
  createdAt: Date
  template: { name: string }
  surveyor: { name: string | null; email: string }
  _count: { photos: number; answers: number }
}

export function SubmissionsTable({ submissions }: { submissions: Submission[] }) {
  const [validating, setValidating] = useState<string | null>(null)

  const updateStatus = async (id: string, status: string) => {
    setValidating(id)
    try {
      await fetch(`/api/survey/submissions/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      })
      window.location.reload()
    } finally {
      setValidating(null)
    }
  }

  if (submissions.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-gray-300 bg-white p-10 text-center">
        <p className="text-gray-400">No hay encuestas con este filtro.</p>
      </div>
    )
  }

  return (
    <div className="rounded-xl bg-white border border-gray-200 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 bg-gray-50">
              <th className="text-left px-4 py-3 font-medium text-gray-500">Encuesta</th>
              <th className="text-left px-4 py-3 font-medium text-gray-500">Encuestador</th>
              <th className="text-left px-4 py-3 font-medium text-gray-500">Lead</th>
              <th className="text-left px-4 py-3 font-medium text-gray-500">GPS</th>
              <th className="text-left px-4 py-3 font-medium text-gray-500">Estado</th>
              <th className="text-left px-4 py-3 font-medium text-gray-500">Fecha</th>
              <th className="text-left px-4 py-3 font-medium text-gray-500">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {submissions.map((s) => (
              <tr key={s.id} className="border-b border-gray-50 hover:bg-slate-50 transition-colors">
                <td className="px-4 py-3">
                  <Link href={`/admin/submissions/${s.id}`} className="font-medium text-blue-600 hover:underline">
                    {s.template.name}
                  </Link>
                  <p className="text-xs text-gray-400">
                    {s._count.answers} resp · {s._count.photos} foto(s)
                  </p>
                </td>
                <td className="px-4 py-3 text-gray-700">{s.surveyor.name ?? s.surveyor.email}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${TIER_CLS[s.leadTier]}`}>
                    {TIER_LABEL[s.leadTier]}
                  </span>
                  <span className="ml-1 text-xs text-gray-400">{s.leadScore}pts</span>
                </td>
                <td className="px-4 py-3 text-xs text-gray-400">
                  {s.latitude ? (
                    <a
                      href={`https://www.openstreetmap.org/?mlat=${s.latitude}&mlon=${s.longitude}&zoom=15`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-500 hover:underline"
                    >
                      {s.latitude.toFixed(4)}, {s.longitude!.toFixed(4)}
                    </a>
                  ) : (
                    "—"
                  )}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      s.status === "validated"
                        ? "bg-green-100 text-green-700"
                        : s.status === "rejected"
                        ? "bg-red-100 text-red-700"
                        : "bg-blue-100 text-blue-700"
                    }`}
                  >
                    {s.status === "validated" ? "Validado" : s.status === "rejected" ? "Rechazado" : "Pendiente"}
                  </span>
                </td>
                <td className="px-4 py-3 text-gray-400 whitespace-nowrap">
                  {new Date(s.createdAt).toLocaleDateString("es-MX", {
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </td>
                <td className="px-4 py-3">
                  {s.status === "pending" && (
                    <div className="flex gap-1">
                      <button
                        onClick={() => updateStatus(s.id, "validated")}
                        disabled={validating === s.id}
                        className="rounded px-2 py-1 text-xs bg-green-600 hover:bg-green-700 text-white disabled:opacity-50 transition-colors"
                      >
                        Validar
                      </button>
                      <button
                        onClick={() => updateStatus(s.id, "rejected")}
                        disabled={validating === s.id}
                        className="rounded px-2 py-1 text-xs bg-red-500 hover:bg-red-600 text-white disabled:opacity-50 transition-colors"
                      >
                        Rechazar
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
