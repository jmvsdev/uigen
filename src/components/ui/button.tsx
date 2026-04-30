import { Icon } from './icon'

interface ButtonProps {
  children?: React.ReactNode
  onClick?: () => void
  variant?: 'primary' | 'ghost' | 'outline' | 'danger' | 'green'
  size?: 'sm' | 'md' | 'lg'
  icon?: string
  type?: 'button' | 'submit'
  disabled?: boolean
  className?: string
}

export function Button({
  children, onClick, variant = 'ghost', size = 'md',
  icon, type = 'button', disabled = false, className = '',
}: ButtonProps) {
  const pads = size === 'sm' ? 'px-2.5 py-1.5 text-[12px]'
             : size === 'lg' ? 'px-4 py-2.5 text-[14px]'
             : 'px-3 py-2 text-[13px]'
  const base = 'inline-flex items-center gap-1.5 rounded-lg font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed'
  const variants = {
    primary: 'bg-purple2 text-white hover:bg-[#8B4DF2]',
    green:   'bg-green2 text-white hover:bg-[#2AC18F]',
    ghost:   'text-ink hover:bg-[#1f1f33]',
    outline: 'text-ink hover:bg-[#1f1f33] hairline',
    danger:  'text-[#EF4444] hover:bg-[#2a1a1f] hairline',
  }
  return (
    <button type={type} onClick={onClick} disabled={disabled}
      className={`${base} ${pads} ${variants[variant]} ${className}`}>
      {icon && <Icon name={icon} size={size === 'sm' ? 13 : 14} />}
      {children}
    </button>
  )
}
