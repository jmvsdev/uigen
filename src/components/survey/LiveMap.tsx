"use client"

import { useEffect, useState, useRef } from "react"
import dynamic from "next/dynamic"

interface SurveyorMarker {
  id: string
  name: string
  email: string
  location: {
    latitude: number
    longitude: number
    accuracy?: number | null
    recordedAt: string
  } | null
}

// Dynamically import Leaflet components to avoid SSR issues
const MapComponents = dynamic(() => import("./MapInner"), { ssr: false, loading: () => <MapPlaceholder /> })

function MapPlaceholder() {
  return (
    <div className="w-full h-full flex items-center justify-center bg-slate-100 rounded-xl">
      <p className="text-gray-400 text-sm">Cargando mapa...</p>
    </div>
  )
}

export function LiveMap() {
  const [surveyors, setSurveyors] = useState<SurveyorMarker[]>([])
  const [connected, setConnected] = useState(false)
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null)
  const eventSourceRef = useRef<EventSource | null>(null)

  useEffect(() => {
    const es = new EventSource("/api/admin/locations/stream")
    eventSourceRef.current = es

    es.onopen = () => setConnected(true)
    es.onerror = () => setConnected(false)
    es.onmessage = (e) => {
      try {
        const data: SurveyorMarker[] = JSON.parse(e.data)
        setSurveyors(data)
        setLastUpdate(new Date())
      } catch {
        /* ignore parse errors */
      }
    }

    return () => {
      es.close()
    }
  }, [])

  const active = surveyors.filter((s) => s.location !== null)

  return (
    <div className="flex flex-col h-full gap-4">
      {/* Status bar */}
      <div className="flex items-center gap-3 flex-shrink-0">
        <span className={`inline-flex items-center gap-1.5 text-sm ${connected ? "text-green-600" : "text-gray-400"}`}>
          <span
            className={`w-2 h-2 rounded-full ${connected ? "bg-green-500 animate-pulse" : "bg-gray-400"}`}
          />
          {connected ? "En vivo" : "Desconectado"}
        </span>
        {lastUpdate && (
          <span className="text-xs text-gray-400">
            Actualizado:{" "}
            {lastUpdate.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
          </span>
        )}
        <span className="ml-auto text-sm text-gray-600">
          {active.length} / {surveyors.length} encuestadores activos
        </span>
      </div>

      {/* Map */}
      <div className="flex-1 rounded-xl overflow-hidden border border-gray-200 min-h-[400px]">
        <MapComponents surveyors={surveyors} />
      </div>

      {/* Surveyor list */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 flex-shrink-0">
        {surveyors.map((s) => (
          <div key={s.id} className="rounded-xl border border-gray-200 bg-white p-3">
            <div className="flex items-center gap-2">
              <span
                className={`w-2 h-2 rounded-full flex-shrink-0 ${s.location ? "bg-green-500" : "bg-gray-300"}`}
              />
              <span className="font-medium text-sm text-gray-900 truncate">{s.name}</span>
            </div>
            {s.location ? (
              <p className="text-xs text-gray-400 mt-1 pl-4">
                {s.location.latitude.toFixed(5)}, {s.location.longitude.toFixed(5)}
                <br />
                {new Date(s.location.recordedAt).toLocaleTimeString("es-MX", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
            ) : (
              <p className="text-xs text-gray-400 mt-1 pl-4">Sin ubicación reciente</p>
            )}
          </div>
        ))}
        {surveyors.length === 0 && (
          <p className="text-sm text-gray-400 col-span-full py-2">No hay encuestadores registrados.</p>
        )}
      </div>
    </div>
  )
}
