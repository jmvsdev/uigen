interface ChipProps {
  children: React.ReactNode
  color?: string
  className?: string
}

export function Chip({ children, color = '#8888AA', className = '' }: ChipProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium ${className}`}
      style={{
        color,
        background: color + '18',
        border: `0.5px solid ${color}40`,
      }}
    >
      {children}
    </span>
  )
}

export const URGENCY_COLORS: Record<string, string> = {
  'urgente':       '#EF4444',
  'calificado':    '#3B82F6',
  'sin calificar': '#8888AA',
  'no interesado': '#6b7280',
}
