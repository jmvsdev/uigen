"use client"

import { useEffect } from "react"
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet"
import L from "leaflet"
import "leaflet/dist/leaflet.css"

// Fix Leaflet's default icon paths in webpack/Next.js environments
delete (L.Icon.Default.prototype as unknown as Record<string, unknown>)._getIconUrl
L.Icon.Default.mergeOptions({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
})

const activeIcon = new L.Icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
})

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

function FitBounds({ markers }: { markers: SurveyorMarker[] }) {
  const map = useMap()
  useEffect(() => {
    const pts = markers
      .filter((m) => m.location)
      .map((m) => [m.location!.latitude, m.location!.longitude] as [number, number])
    if (pts.length > 0) {
      try {
        map.fitBounds(pts, { padding: [40, 40], maxZoom: 15 })
      } catch {
        // ignore
      }
    }
  }, [map, markers])
  return null
}

export default function MapInner({ surveyors }: { surveyors: SurveyorMarker[] }) {
  const active = surveyors.filter((s) => s.location !== null)
  const center: [number, number] =
    active.length > 0
      ? [active[0].location!.latitude, active[0].location!.longitude]
      : [19.4326, -99.1332] // Mexico City default

  return (
    <MapContainer center={center} zoom={12} style={{ height: "100%", width: "100%" }}>
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      />
      <FitBounds markers={surveyors} />
      {surveyors
        .filter((s) => s.location)
        .map((s) => (
          <Marker
            key={s.id}
            position={[s.location!.latitude, s.location!.longitude]}
            icon={activeIcon}
          >
            <Popup>
              <div className="text-sm">
                <p className="font-semibold">{s.name}</p>
                <p className="text-gray-500">{s.email}</p>
                <p className="text-gray-400 text-xs mt-1">
                  Actualizado:{" "}
                  {new Date(s.location!.recordedAt).toLocaleTimeString("es-MX", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
                <p className="text-gray-400 text-xs">
                  {s.location!.latitude.toFixed(5)}, {s.location!.longitude.toFixed(5)}
                </p>
              </div>
            </Popup>
          </Marker>
        ))}
    </MapContainer>
  )
}
