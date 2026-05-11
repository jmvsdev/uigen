'use client'

import { usePathname, useRouter } from 'next/navigation'
import { logout } from '@/app/login/actions'
import { Icon } from '@/components/ui/icon'
import type { SessionPayload } from '@/lib/auth'

const NAV = [
  { href: '/dashboard', label: 'Dashboard',  icon: 'dashboard', badgeKey: 'followUps' as const },
  { href: '/contacts',  label: 'Contactos',  icon: 'contacts',  badgeKey: null      },
  { href: '/pipeline',  label: 'Pipeline',   icon: 'pipeline',  badgeKey: null      },
  { href: '/contracts', label: 'Contratos',  icon: 'contracts', badgeKey: 'contracts' as const },
  { href: '/projects',  label: 'Proyectos',  icon: 'projects',  badgeKey: null      },
  { href: '/surveys',   label: 'Encuestas',  icon: 'surveys',   badgeKey: 'surveys' as const  },
  { href: '/reports',   label: 'Reportes',   icon: 'bars',      badgeKey: null      },
]

interface ShellProps {
  children: React.ReactNode
  session: SessionPayload
  userName: string | null
  badges?: { surveys: number; contracts: number; followUps: number }
}

export function Shell({ children, session, userName, badges }: ShellProps) {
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
        <nav className="flex-1 px-2.5 py-3 space-y-0.5 overflow-y-auto">
          {NAV.map(item => {
            const active = pathname.startsWith(item.href)
            const badgeCount = item.badgeKey ? (badges?.[item.badgeKey] ?? 0) : 0
            return (
              <button key={item.href} onClick={() => router.push(item.href)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-[12.5px] font-medium transition-colors
                  ${active
                    ? 'bg-[#1f1f33] text-ink'
                    : 'text-muted hover:text-ink hover:bg-[#17172a]'}`}>
                <Icon name={item.icon} size={15} />
                <span>{item.label}</span>
                <span className="ml-auto flex items-center gap-1.5">
                  {badgeCount > 0 && (
                    <span className="flex items-center justify-center min-w-[16px] h-4 px-1 rounded-full text-[9px] font-bold text-white"
                      style={{ background: (item.badgeKey === 'contracts' || item.badgeKey === 'followUps') ? '#EF4444' : '#F59E0B' }}>
                      {badgeCount}
                    </span>
                  )}
                  {active && <span className="w-1 h-4 rounded-full bg-purple2" />}
                </span>
              </button>
            )
          })}

          {session.role === 'admin' && (
            <>
              <div className="pt-3 pb-1 px-3">
                <span className="text-[9px] text-muted uppercase tracking-wider">Admin</span>
              </div>
              <button onClick={() => router.push('/admin/users')}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-[12.5px] font-medium transition-colors
                  ${pathname.startsWith('/admin/users')
                    ? 'bg-[#1f1f33] text-ink'
                    : 'text-muted hover:text-ink hover:bg-[#17172a]'}`}>
                <Icon name="contacts" size={15} />
                <span>Usuarios</span>
                {pathname.startsWith('/admin/users') && (
                  <span className="ml-auto w-1 h-4 rounded-full bg-purple2" />
                )}
              </button>
            </>
          )}
        </nav>

        {/* Footer */}
        <div className="px-3.5 py-2.5 flex items-center gap-2.5" style={{ borderTop: '0.5px solid #2A2A45' }}>
          <button onClick={() => router.push('/profile')}
            className="flex items-center gap-2.5 min-w-0 flex-1 hover:opacity-80 transition-opacity text-left">
            <div className="w-7 h-7 rounded-full bg-green2 flex items-center justify-center
              text-white text-[10px] font-semibold shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <div className="text-[11.5px] font-medium truncate">{userName ?? session.email}</div>
              <div className="text-[9.5px] text-muted truncate">{session.email}</div>
            </div>
          </button>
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
