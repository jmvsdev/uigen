"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { useRouter } from "next/navigation"

interface SurveyField {
  id: string
  label: string
  fieldType: string
  options?: string | null
  isRequired: boolean
  order: number
}

interface SurveyTemplate {
  id: string
  name: string
  description?: string | null
  fields: SurveyField[]
}

export function SurveyForm({ template }: { template: SurveyTemplate }) {
  const router = useRouter()
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [photos, setPhotos] = useState<Array<{ fieldId: string; file: File; preview: string }>>([])
  const [uploadedPhotos, setUploadedPhotos] = useState<
    Array<{ filename: string; originalName: string; mimeType: string; size: number; url: string }>
  >([])
  const [location, setLocation] = useState<{ latitude: number; longitude: number } | null>(null)
  const [locationStatus, setLocationStatus] = useState<"idle" | "loading" | "ok" | "denied">("idle")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const locationRef = useRef<{ latitude: number; longitude: number } | null>(null)

  // Capture GPS on mount
  useEffect(() => {
    setLocationStatus("loading")
    if (!navigator.geolocation) {
      setLocationStatus("denied")
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { latitude: pos.coords.latitude, longitude: pos.coords.longitude }
        setLocation(coords)
        locationRef.current = coords
        setLocationStatus("ok")
        // Push location to server silently
        fetch("/api/survey/location", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(coords),
        }).catch(() => null)
      },
      () => setLocationStatus("denied"),
      { timeout: 10000, enableHighAccuracy: true }
    )
  }, [])

  const setAnswer = useCallback((fieldId: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [fieldId]: value }))
  }, [])

  const handlePhotoChange = async (fieldId: string, file: File) => {
    const preview = URL.createObjectURL(file)
    setPhotos((prev) => [...prev.filter((p) => p.fieldId !== fieldId), { fieldId, file, preview }])

    // Upload immediately
    const fd = new FormData()
    fd.append("photo", file)
    const res = await fetch("/api/survey/photos", { method: "POST", body: fd })
    if (res.ok) {
      const data = await res.json()
      setUploadedPhotos((prev) => [...prev, data])
      setAnswer(fieldId, data.url)
    }
  }

  const validate = () => {
    for (const field of template.fields) {
      if (field.isRequired && !answers[field.id]?.trim()) {
        return `El campo "${field.label}" es obligatorio.`
      }
    }
    return null
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const validationError = validate()
    if (validationError) {
      setError(validationError)
      return
    }

    setSubmitting(true)
    setError(null)

    const payload = {
      templateId: template.id,
      latitude: locationRef.current?.latitude,
      longitude: locationRef.current?.longitude,
      answers: Object.entries(answers).map(([fieldId, value]) => ({ fieldId, value })),
      photos: uploadedPhotos,
    }

    try {
      const res = await fetch("/api/survey/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error ?? "Error al enviar la encuesta")
      }
      const data = await res.json()
      router.push(`/survey/my-submissions?submitted=${data.submissionId}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error desconocido")
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* GPS indicator */}
      <div className="flex items-center gap-2 text-sm rounded-lg border border-gray-200 bg-white px-4 py-3">
        <span
          className={
            locationStatus === "ok"
              ? "text-green-600"
              : locationStatus === "denied"
              ? "text-red-500"
              : "text-yellow-500"
          }
        >
          {locationStatus === "ok" ? "✓" : locationStatus === "denied" ? "✗" : "○"}
        </span>
        <span className="text-gray-600">
          {locationStatus === "ok"
            ? `GPS capturado (${location?.latitude.toFixed(5)}, ${location?.longitude.toFixed(5)})`
            : locationStatus === "denied"
            ? "Sin acceso a GPS — la encuesta continuará sin ubicación"
            : "Obteniendo ubicación..."}
        </span>
      </div>

      {/* Fields */}
      {template.fields.map((field) => (
        <FieldInput
          key={field.id}
          field={field}
          value={answers[field.id] ?? ""}
          onChange={(v) => setAnswer(field.id, v)}
          onPhotoChange={(file) => handlePhotoChange(field.id, file)}
          photoPreview={photos.find((p) => p.fieldId === field.id)?.preview}
        />
      ))}

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-lg bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-medium py-3 transition-colors"
      >
        {submitting ? "Enviando..." : "Enviar encuesta"}
      </button>
    </form>
  )
}

function FieldInput({
  field,
  value,
  onChange,
  onPhotoChange,
  photoPreview,
}: {
  field: SurveyField
  value: string
  onChange: (v: string) => void
  onPhotoChange: (file: File) => void
  photoPreview?: string
}) {
  const options = field.options ? (JSON.parse(field.options) as string[]) : []
  const baseInput =
    "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4">
      <label className="block text-sm font-medium text-gray-900 mb-2">
        {field.label}
        {field.isRequired && <span className="ml-1 text-red-500">*</span>}
      </label>

      {field.fieldType === "textarea" && (
        <textarea
          required={field.isRequired}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          rows={3}
          className={baseInput}
        />
      )}

      {field.fieldType === "text" && (
        <input
          type="text"
          required={field.isRequired}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={baseInput}
        />
      )}

      {field.fieldType === "email" && (
        <input
          type="email"
          required={field.isRequired}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={baseInput}
        />
      )}

      {field.fieldType === "phone" && (
        <input
          type="tel"
          required={field.isRequired}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={baseInput}
        />
      )}

      {field.fieldType === "number" && (
        <input
          type="number"
          required={field.isRequired}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={baseInput}
        />
      )}

      {field.fieldType === "select" && (
        <select
          required={field.isRequired}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={baseInput}
        >
          <option value="">Selecciona una opción</option>
          {options.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      )}

      {field.fieldType === "radio" && (
        <div className="space-y-2">
          {options.map((opt) => (
            <label key={opt} className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name={field.id}
                value={opt}
                checked={value === opt}
                onChange={() => onChange(opt)}
                required={field.isRequired && !value}
                className="text-blue-600"
              />
              <span className="text-sm text-gray-700">{opt}</span>
            </label>
          ))}
        </div>
      )}

      {field.fieldType === "checkbox" && (
        <div className="space-y-2">
          {options.map((opt) => {
            const selected = value.split(",").filter(Boolean)
            return (
              <label key={opt} className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={selected.includes(opt)}
                  onChange={(e) => {
                    const next = e.target.checked ? [...selected, opt] : selected.filter((s) => s !== opt)
                    onChange(next.join(","))
                  }}
                  className="text-blue-600"
                />
                <span className="text-sm text-gray-700">{opt}</span>
              </label>
            )
          })}
        </div>
      )}

      {field.fieldType === "photo" && (
        <div>
          <input
            type="file"
            accept="image/*"
            capture="environment"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) onPhotoChange(file)
            }}
            className="text-sm text-gray-600"
          />
          {photoPreview && (
            <img
              src={photoPreview}
              alt="Preview"
              className="mt-2 rounded-lg max-h-48 object-cover border border-gray-200"
            />
          )}
        </div>
      )}
    </div>
  )
}
