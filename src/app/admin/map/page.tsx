import { LiveMap } from "@/components/survey/LiveMap"

export default function AdminMapPage() {
  return (
    <div className="h-[calc(100vh-6rem)] flex flex-col">
      <div className="mb-4 flex-shrink-0">
        <h1 className="text-2xl font-bold text-gray-900">Mapa en vivo</h1>
        <p className="text-sm text-gray-500">Ubicación en tiempo real de los encuestadores (actualiza cada 5 seg)</p>
      </div>
      <div className="flex-1 min-h-0">
        <LiveMap />
      </div>
    </div>
  )
}
