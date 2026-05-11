# Follow-ups Dashboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Hacer visible y accionable el widget de seguimientos pendientes en el dashboard, con badge en el nav y botón de completar inline.

**Architecture:** 4 cambios independientes sobre archivos existentes — server action en contacts/actions.ts, query adicional en layout.tsx, actualización de tipos en shell.tsx, y refactor del widget en dashboard-client.tsx.

**Tech Stack:** Next.js 15 Server Actions, Prisma, React useState, Tailwind CSS

---

## Archivos modificados

| Archivo | Cambio |
|---------|--------|
| `src/app/(crm)/contacts/actions.ts` | Agregar `completeFollowUp(contactId)` |
| `src/app/(crm)/layout.tsx` | Agregar query `followUps` badge count, pasar al Shell |
| `src/components/shell.tsx` | Tipo badges + badgeKey Dashboard + color badge |
| `src/app/(crm)/dashboard/dashboard-client.tsx` | Widget siempre visible, estado vacío, botón check |

---

## Task 1: Server Action — `completeFollowUp`

**Files:**
- Modify: `src/app/(crm)/contacts/actions.ts`

- [ ] **Step 1: Agregar `completeFollowUp` al final de `contacts/actions.ts`**

Agregar después de `deleteActivity` (al final del archivo):

```ts
export async function completeFollowUp(contactId: string) {
  const session = await getSession()
  if (!session) return { error: 'No autorizado' }

  const now = new Date()
  await prisma.$transaction([
    prisma.contact.update({
      where: { id: contactId },
      data: { nextFollowUp: null, lastContact: now },
    }),
    prisma.activity.create({
      data: {
        contactId,
        type:     'note',
        notes:    'Seguimiento completado',
        date:     now,
        sellerId: session.userId,
      },
    }),
  ])

  revalidatePath('/dashboard')
  revalidatePath(`/contacts/${contactId}`)
  return { ok: true }
}
```

- [ ] **Step 2: Verificar que TypeScript no reporta errores**

```powershell
npx tsc --noEmit
```

Expected: sin output (sin errores).

- [ ] **Step 3: Commit**

```bash
git add src/app/(crm)/contacts/actions.ts
git commit -m "feat: add completeFollowUp server action"
```

---

## Task 2: Layout — badge count de follow-ups

**Files:**
- Modify: `src/app/(crm)/layout.tsx`

- [ ] **Step 1: Reemplazar el contenido completo de `layout.tsx`**

```tsx
import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { getScopedPrisma } from '@/lib/prisma-rls'
import { Shell } from '@/components/shell'

export default async function CRMLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await getSession()
  if (!session) redirect('/login')

  const { db } = await getScopedPrisma()
  const in60 = new Date(Date.now() + 60 * 86400000)

  const endOfToday = new Date()
  endOfToday.setHours(23, 59, 59, 999)

  const [user, pendingSurveys, expiringContracts, pendingFollowUps] = await Promise.all([
    prisma.user.findUnique({ where: { id: session.userId }, select: { name: true } }),
    db.surveySubmission.count({ where: { status: 'pending' } }),
    db.contract.count({ where: { fechaVence: { lte: in60 }, estado: { not: 'Cancelado' } } }),
    db.contact.count({ where: { nextFollowUp: { not: null, lte: endOfToday } } }),
  ])

  return (
    <Shell
      session={session}
      userName={user?.name ?? null}
      badges={{ surveys: pendingSurveys, contracts: expiringContracts, followUps: pendingFollowUps }}
    >
      {children}
    </Shell>
  )
}
```

- [ ] **Step 2: Verificar TypeScript**

```powershell
npx tsc --noEmit
```

Expected: errores en `shell.tsx` porque el tipo `badges` aún no incluye `followUps` — se corrige en Task 3.

- [ ] **Step 3: Commit (junto con Task 3)**

No commitear aún — esperar a que shell.tsx esté actualizado.

---

## Task 3: Shell — tipo badges + badgeKey Dashboard

**Files:**
- Modify: `src/components/shell.tsx`

- [ ] **Step 1: Actualizar el tipo `ShellProps` — línea 22**

Cambiar:
```tsx
badges?: { surveys: number; contracts: number }
```
Por:
```tsx
badges?: { surveys: number; contracts: number; followUps: number }
```

- [ ] **Step 2: Actualizar el array NAV — línea 9 (item Dashboard)**

Cambiar:
```tsx
{ href: '/dashboard', label: 'Dashboard',  icon: 'dashboard', badgeKey: null      },
```
Por:
```tsx
{ href: '/dashboard', label: 'Dashboard',  icon: 'dashboard', badgeKey: 'followUps' as const },
```

- [ ] **Step 3: Actualizar el color del badge — línea 61**

Cambiar:
```tsx
style={{ background: item.badgeKey === 'contracts' ? '#EF4444' : '#F59E0B' }}>
```
Por:
```tsx
style={{ background: (item.badgeKey === 'contracts' || item.badgeKey === 'followUps') ? '#EF4444' : '#F59E0B' }}>
```

- [ ] **Step 4: Verificar TypeScript**

```powershell
npx tsc --noEmit
```

Expected: sin output.

- [ ] **Step 5: Commit tareas 2 y 3 juntas**

```bash
git add src/app/(crm)/layout.tsx src/components/shell.tsx
git commit -m "feat: add follow-ups badge count to nav Dashboard item"
```

---

## Task 4: Dashboard client — widget siempre visible + check button

**Files:**
- Modify: `src/app/(crm)/dashboard/dashboard-client.tsx`

- [ ] **Step 1: Agregar imports al inicio del archivo**

Reemplazar las primeras 5 líneas:
```tsx
'use client'

import Link from 'next/link'
import { Icon } from '@/components/ui/icon'
import { Chip } from '@/components/ui/chip'
```
Por:
```tsx
'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Icon } from '@/components/ui/icon'
import { Chip } from '@/components/ui/chip'
import { completeFollowUp } from '@/app/(crm)/contacts/actions'
```

- [ ] **Step 2: Agregar estado y handler en el componente `DashboardClient`**

Después de la línea `const maxValue = Math.max(...)`, agregar:

```tsx
  const router = useRouter()
  const [completing, setCompleting] = useState<Set<string>>(new Set())

  async function handleComplete(id: string) {
    setCompleting(prev => new Set(prev).add(id))
    await completeFollowUp(id)
    setCompleting(prev => { const s = new Set(prev); s.delete(id); return s })
    router.refresh()
  }
```

- [ ] **Step 3: Reemplazar el bloque del widget de seguimientos**

Buscar y reemplazar el bloque completo que empieza en:
```tsx
        {/* Seguimientos pendientes */}
        {followUps.length > 0 && (
```
y termina antes de `{/* Contratos por vencer */}`, por:

```tsx
        {/* Seguimientos pendientes — siempre visible */}
        <div className="bg-card border border-border/30 rounded-xl p-5">
          <h2 className="text-[13px] font-semibold mb-4 flex items-center gap-2">
            <Icon name="calendar" size={14} className="text-[#7C3AED]" />
            Seguimientos pendientes
            {followUps.length > 0 && (
              <span className="text-[11px] font-normal text-muted">· {followUps.length}</span>
            )}
          </h2>
          {followUps.length === 0 ? (
            <div className="flex items-center gap-2 py-2 text-[12px]" style={{ color: '#10B981' }}>
              <Icon name="check" size={14} />
              <span>Todo al día</span>
            </div>
          ) : (
            <div className="space-y-1">
              {followUps.map(f => {
                const days  = Math.ceil((new Date(f.nextFollowUp).getTime() - Date.now()) / 86400000)
                const color = days < 0 ? '#EF4444' : days === 0 ? '#F59E0B' : '#10B981'
                const label = days < 0  ? `Vencido hace ${Math.abs(days)}d`
                            : days === 0 ? 'Hoy'
                            : `En ${days}d`
                const done  = completing.has(f.id)
                return (
                  <div key={f.id}
                    className="flex items-center gap-3 rounded-lg hover:bg-[#12121F] -mx-2 px-2 py-2 transition-colors group">
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ background: color }} />
                    <Link href={`/contacts/${f.id}`} className="flex-1 min-w-0">
                      <div className="text-[12px] font-medium truncate">{f.institution}</div>
                      <div className="text-[10.5px] text-muted">{f.city}</div>
                    </Link>
                    <span className="text-[11px] font-medium shrink-0" style={{ color }}>{label}</span>
                    <button
                      onClick={() => handleComplete(f.id)}
                      disabled={done}
                      title="Marcar completado"
                      className="shrink-0 opacity-0 group-hover:opacity-100 w-6 h-6 rounded-md flex items-center
                        justify-center hover:bg-[#10B98120] transition-all disabled:opacity-30"
                      style={{ color: '#10B981' }}>
                      <Icon name="check" size={12} />
                    </button>
                  </div>
                )
              })}
            </div>
          )}
        </div>

```

- [ ] **Step 4: Verificar TypeScript**

```powershell
npx tsc --noEmit
```

Expected: sin output.

- [ ] **Step 5: Commit**

```bash
git add src/app/(crm)/dashboard/dashboard-client.tsx
git commit -m "feat: follow-up widget always visible, empty state, inline complete button"
```

---

## Task 5: Verificación manual

- [ ] **Step 1: Levantar el servidor de desarrollo**

```powershell
npm run dev
```

- [ ] **Step 2: Verificar badge cuando no hay follow-ups**

1. Abrir http://localhost:3000/dashboard
2. El widget "Seguimientos pendientes" debe mostrar "Todo al día ✓" en verde.
3. No debe haber badge rojo en el item Dashboard del nav.

- [ ] **Step 3: Asignar un follow-up de prueba para hoy**

Ir a cualquier contacto → sección "Próximo seguimiento" → seleccionar la fecha de hoy → guardar.

- [ ] **Step 4: Verificar badge y widget con datos**

1. Volver al Dashboard.
2. Badge rojo con número "1" debe aparecer en el item Dashboard del nav.
3. El widget debe mostrar el contacto con etiqueta "Hoy" en amarillo.

- [ ] **Step 5: Verificar botón de completar**

1. Hover sobre la fila del contacto — debe aparecer el botón ✓ verde.
2. Click en ✓.
3. La fila desaparece, el badge del nav baja a 0.
4. Ir al detalle del contacto → historial debe mostrar "Seguimiento completado".
