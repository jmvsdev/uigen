'use client'

import { usePathname, useRouter } from 'next/navigation'
import { logout } from '@/app/login/actions'
import { Icon } from '@/components/ui/icon'
import type { SessionPayload } from '@/lib/auth'

const NAV = [
  { href: '/dashboard', label: 'Dashboard',  icon: 'dashboard' },
  { href: '/contacts',  label: 'Contactos',  icon: 'contacts'  },
  { href: '/pipeline',  label: 'Pipeline',   icon: 'pipeline'  },
  { href: '/contracts', label: 'Contratos',  icon: 'contracts' },
  { href: '/projects',  label: 'Proyectos',  icon: 'projects'  },
  { href: '/surveys',   label: 'Encuestas',  icon: 'surveys'   },
  { href: '/reports',   label: 'Reportes',   icon: 'bars'      },
]

interface ShellProps {
  children: React.ReactNode
  session: SessionPayload
  userName: string | null
}

export function Shell({ children, session, userName }: ShellProps) {
  const pathname = usePathname()
  const router = useRouter()

  const initials = (userName ?? session.email).substring(0, 2).toUpperCase()

  return (
    <div className="flex h-screen bg-app text-ink overflow-hidden">
      {/* Sidebar */}
      <aside className="w-[240px] shrink-0 bg-panel flex flex-col" style={{ borderRight: '0.5px solid #2A2A45' }}>
        {/* Header */}
        <div className="px-5 py-4 flex items-center gap-2.5" style={{ borderBottom: '0.5px solid #2A2A45' }}>
          <div className="w-7 h-7 rounded-md flex items-center justify-center text-white font-bold text-[12px]"
            style={{ background: 'linear-gradient(135deg,#7C3AED 0%,#370850 100%)' }}>G</div>
          <div>
            <div className="text-[13px] font-semibold tracking-tight">Gestum CRM</div>
            <div className="text-[9px] text-muted uppercase tracking-wider">Equipos médicos · MX</div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-2.5 py-3 space-y-0.5">
          {NAV.map(item => {
            const active = pathname.startsWith(item.href)
            return (
              <button key={item.href} onClick={() => router.push(item.href)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-[12.5px] font-medium transition-colors
                  ${active
                    ? 'bg-[#1f1f33] text-ink'
                    : 'text-muted hover:text-ink hover:bg-[#17172a]'}`}>
                <Icon name={item.icon} size={15} />
                <span>{item.label}</span>
                {active && <span className="ml-auto w-1 h-4 rounded-full bg-purple2" />}
              </button>
            )
          })}
        </nav>

        {/* Footer */}
        <div className="px-3.5 py-2.5 flex items-center gap-2.5" style={{ borderTop: '0.5px solid #2A2A45' }}>
          <div className="w-7 h-7 rounded-full bg-green2 flex items-center justify-center
            text-white text-[10px] font-semibold shrink-0">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[11.5px] font-medium truncate">{userName ?? session.email}</div>
            <div className="text-[9.5px] text-muted truncate">{session.email}</div>
          </div>
          <form action={logout}>
            <button type="submit" className="text-muted hover:text-ink" title="Cerrar sesión">
              <Icon name="logout" size={13} />
            </button>
          </form>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 min-w-0 overflow-y-auto">
        {children}
      </main>
    </div>
  )
}
