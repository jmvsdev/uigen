import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="min-h-screen bg-app flex items-center justify-center p-6">
      <div className="text-center space-y-4">
        <div className="text-[64px] font-bold text-[#2A2A45] leading-none select-none">404</div>
        <h1 className="text-[18px] font-semibold text-ink">Página no encontrada</h1>
        <p className="text-[13px] text-muted max-w-xs mx-auto">
          La página que buscas no existe o fue movida.
        </p>
        <Link href="/dashboard"
          className="inline-block mt-2 px-4 py-2 bg-purple2 hover:bg-[#8B4DF2] text-white
            rounded-lg text-[13px] font-semibold transition-colors">
          Ir al inicio
        </Link>
      </div>
    </div>
  )
}
