"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"

export function ValidationButtons({
  submissionId,
  currentStatus,
}: {
  submissionId: string
  currentStatus: string
}) {
  const [status, setStatus] = useState(currentStatus)
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const update = async (newStatus: string) => {
    setLoading(true)
    const res = await fetch(`/api/survey/submissions/${submissionId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    })
    if (res.ok) {
      setStatus(newStatus)
      router.refresh()
    }
    setLoading(false)
  }

  if (status === "validated") {
    return (
      <div className="flex items-center gap-3">
        <span className="rounded-full px-3 py-1 bg-green-100 text-green-700 text-sm font-medium">✓ Validado</span>
        <button
          onClick={() => update("pending")}
          disabled={loading}
          className="text-sm text-gray-500 hover:text-gray-700 disabled:opacity-50"
        >
          Revertir a pendiente
        </button>
      </div>
    )
  }

  if (status === "rejected") {
    return (
      <div className="flex items-center gap-3">
        <span className="rounded-full px-3 py-1 bg-red-100 text-red-700 text-sm font-medium">✗ Rechazado</span>
        <button
          onClick={() => update("pending")}
          disabled={loading}
          className="text-sm text-gray-500 hover:text-gray-700 disabled:opacity-50"
        >
          Revertir a pendiente
        </button>
      </div>
    )
  }

  return (
    <div className="flex gap-2">
      <button
        onClick={() => update("validated")}
        disabled={loading}
        className="rounded-lg bg-green-600 hover:bg-green-700 text-white text-sm font-medium px-4 py-2 disabled:opacity-50 transition-colors"
      >
        {loading ? "..." : "Validar"}
      </button>
      <button
        onClick={() => update("rejected")}
        disabled={loading}
        className="rounded-lg bg-red-500 hover:bg-red-600 text-white text-sm font-medium px-4 py-2 disabled:opacity-50 transition-colors"
      >
        {loading ? "..." : "Rechazar"}
      </button>
    </div>
  )
}
