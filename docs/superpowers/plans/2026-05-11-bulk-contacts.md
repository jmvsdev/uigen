# Bulk Contacts Operations Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add multi-select checkboxes to the contacts list with a bulk urgency-change action and per-selection CSV export.

**Architecture:** Three independent changes — new `bulkUpdateUrgency` Server Action, `ids` query param support on the export API route, and UI changes in `contacts-client.tsx` (checkbox column, selection state, floating action bar). Tasks 1 and 2 can be done in any order; Task 3 depends on both.

**Tech Stack:** Next.js 15 Server Actions, Prisma `updateMany`, React useState/useMemo, Tailwind CSS

---

## Archivos modificados

| Archivo | Cambio |
|---------|--------|
| `src/app/(crm)/contacts/actions.ts` | Agregar `bulkUpdateUrgency(ids, urgency)` al final |
| `src/app/api/export/contacts/route.ts` | Agregar soporte `?ids=id1,id2,...` en el filtro WHERE |
| `src/app/(crm)/contacts/contacts-client.tsx` | Checkboxes, selection state, barra de acciones |

---

## Task 1: Server Action — `bulkUpdateUrgency`

**Files:**
- Modify: `src/app/(crm)/contacts/actions.ts`

Context: El archivo termina en la línea 139 con la función `completeFollowUp`. Las primeras 5 líneas son:
```ts
'use server'
import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { getSession } from '@/lib/auth'
```

- [ ] **Step 1: Agregar `bulkUpdateUrgency` al final del archivo**

Agregar después de la última `}` (línea 139):

```ts
export async function bulkUpdateUrgency(ids: string[], urgency: string) {
  const session = await getSession()
  if (!session) return { error: 'No autorizado' }
  if (!ids.length) return { error: 'Sin contactos seleccionados' }

  await prisma.contact.updateMany({
    where: { id: { in: ids } },
    data:  { urgency },
  })

  revalidatePath('/contacts')
  return { success: true }
}
```

- [ ] **Step 2: Verificar TypeScript**

```powershell
npx tsc --noEmit
```

Expected: sin output.

- [ ] **Step 3: Commit**

```bash
git add src/app/(crm)/contacts/actions.ts
git commit -m "feat: add bulkUpdateUrgency server action"
```

---

## Task 2: Export API — soporte de `?ids=`

**Files:**
- Modify: `src/app/api/export/contacts/route.ts`

Context: El archivo actualmente filtra usando `type`, `city`, `urgency`, `search` del query string (líneas 19-33). La variable `where` se construye en un objeto literal.

- [ ] **Step 1: Agregar soporte de `ids` en el query string**

Reemplazar el bloque de construcción del `where` (líneas 19-33 actuales):

```ts
  const { searchParams } = req.nextUrl
  const type    = searchParams.get('type')    ?? ''
  const city    = searchParams.get('city')    ?? ''
  const urgency = searchParams.get('urgency') ?? ''
  const search  = searchParams.get('search')  ?? ''

  const where: Prisma.ContactWhereInput = {
    ...(session.role !== 'admin'
      ? { OR: [{ sellerId: session.userId }, { sellerId: null }] }
      : {}),
    ...(type    ? { type }    : {}),
    ...(city    ? { city }    : {}),
    ...(urgency ? { urgency } : {}),
    ...(search  ? { institution: { contains: search } } : {}),
  }
```

Por:

```ts
  const { searchParams } = req.nextUrl
  const idsParam = searchParams.get('ids') ?? ''
  const ids      = idsParam ? idsParam.split(',').filter(Boolean) : null
  const type     = searchParams.get('type')    ?? ''
  const city     = searchParams.get('city')    ?? ''
  const urgency  = searchParams.get('urgency') ?? ''
  const search   = searchParams.get('search')  ?? ''

  const scopeFilter: Prisma.ContactWhereInput = session.role !== 'admin'
    ? { OR: [{ sellerId: session.userId }, { sellerId: null }] }
    : {}

  const where: Prisma.ContactWhereInput = ids
    ? { ...scopeFilter, id: { in: ids } }
    : {
        ...scopeFilter,
        ...(type    ? { type }    : {}),
        ...(city    ? { city }    : {}),
        ...(urgency ? { urgency } : {}),
        ...(search  ? { institution: { contains: search } } : {}),
      }
```

- [ ] **Step 2: Verificar TypeScript**

```powershell
npx tsc --noEmit
```

Expected: sin output.

- [ ] **Step 3: Commit**

```bash
git add src/app/api/export/contacts/route.ts
git commit -m "feat: add ids query param to contacts export endpoint"
```

---

## Task 3: Contacts Client — checkboxes, selection, action bar

**Files:**
- Modify: `src/app/(crm)/contacts/contacts-client.tsx`

Context del archivo (190 líneas):
- Línea 1: `'use client'`
- Líneas 1-6: imports (`useState`, `useMemo`, `Link`, `Icon`, `Chip`, `URGENCY_COLORS`)
- Línea 42: `export function ContactsClient({ contacts, onAdd }: ...)`
- Líneas 49-53: estado actual (`search`, `typeFilter`, `cityFilter`, `urgencyFilter`, `sortBy`)
- Líneas 55-75: `useMemo` para `filtered`
- Líneas 77-188: JSX del componente
- Líneas 154-187: tabla con header y filas

- [ ] **Step 1: Actualizar imports**

Reemplazar las primeras 6 líneas:
```tsx
'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { Icon } from '@/components/ui/icon'
import { Chip, URGENCY_COLORS } from '@/components/ui/chip'
```
Por:
```tsx
'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Icon } from '@/components/ui/icon'
import { Chip, URGENCY_COLORS } from '@/components/ui/chip'
import { bulkUpdateUrgency } from './actions'
```

- [ ] **Step 2: Agregar estado y lógica de selección en el componente**

Después de la línea `const [sortBy, setSortBy] = useState<SortKey>('institution')` (línea 53), agregar:

```tsx
  const [selected, setSelected]                 = useState<Set<string>>(new Set())
  const [urgencyPickerOpen, setUrgencyPickerOpen] = useState(false)
  const [bulkBusy, setBulkBusy]                 = useState(false)
  const router = useRouter()
```

- [ ] **Step 3: Agregar helpers de selección y URL de exportación**

Después del bloque `useMemo` de `filtered` (después de la línea `}, [contacts, typeFilter, cityFilter, urgencyFilter, search, sortBy])`), agregar:

```tsx
  function toggleSelect(id: string) {
    setSelected(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id); else next.add(id)
      return next
    })
  }

  function toggleSelectAll() {
    const allSelected = filtered.length > 0 && filtered.every(c => selected.has(c.id))
    setSelected(allSelected ? new Set() : new Set(filtered.map(c => c.id)))
  }

  async function handleBulkUrgency(urgency: string) {
    setBulkBusy(true)
    setUrgencyPickerOpen(false)
    await bulkUpdateUrgency([...selected], urgency)
    setSelected(new Set())
    setBulkBusy(false)
    router.refresh()
  }

  const exportSelectedUrl = useMemo(() => {
    if (selected.size === 0) return '#'
    return `/api/export/contacts?ids=${[...selected].join(',')}`
  }, [selected])
```

- [ ] **Step 4: Actualizar la fila del header de la tabla**

Reemplazar:
```tsx
        <div className="grid grid-cols-[2fr_1fr_1fr_120px] px-6 py-2 text-[10px] text-muted uppercase tracking-wider"
          style={{ borderBottom: '0.5px solid #2A2A45' }}>
          <div>Institución</div>
          <div>Ciudad</div>
          <div>Urgencia</div>
          <div>Último contacto</div>
        </div>
```
Por:
```tsx
        <div className="grid grid-cols-[28px_2fr_1fr_1fr_120px] px-4 py-2 text-[10px] text-muted uppercase tracking-wider"
          style={{ borderBottom: '0.5px solid #2A2A45' }}>
          <input
            type="checkbox"
            checked={filtered.length > 0 && filtered.every(c => selected.has(c.id))}
            onChange={toggleSelectAll}
            className="w-3.5 h-3.5 accent-[#7C3AED] cursor-pointer"
          />
          <div>Institución</div>
          <div>Ciudad</div>
          <div>Urgencia</div>
          <div>Último contacto</div>
        </div>
```

- [ ] **Step 5: Reemplazar las filas de datos — Link → div con checkbox**

Reemplazar el bloque de filas:
```tsx
        {filtered.map(c => (
          <Link key={c.id} href={`/contacts/${c.id}`}
            className="grid grid-cols-[2fr_1fr_1fr_120px] px-6 py-3 items-center hover:bg-[#12121F] transition-colors cursor-pointer"
            style={{ borderBottom: '0.5px solid #1A1A2E' }}>
            <div>
              <div className="text-[12.5px] font-medium truncate pr-4">{c.institution}</div>
              <div className="text-[10.5px] text-muted mt-0.5">{c.type}</div>
            </div>
            <div className="text-[12px] text-muted">{c.city}</div>
            <div>
              <Chip color={URGENCY_COLORS[c.urgency] ?? '#8888AA'}>
                {c.urgency}
              </Chip>
            </div>
            <div className="text-[11px] text-muted">{formatDate(c.lastContact)}</div>
          </Link>
        ))}
```
Por:
```tsx
        {filtered.map(c => (
          <div key={c.id}
            className={`grid grid-cols-[28px_2fr_1fr_1fr_120px] px-4 py-3 items-center transition-colors
              ${selected.has(c.id) ? 'bg-[#7C3AED10]' : 'hover:bg-[#12121F]'}`}
            style={{ borderBottom: '0.5px solid #1A1A2E' }}>
            <input
              type="checkbox"
              checked={selected.has(c.id)}
              onChange={() => toggleSelect(c.id)}
              className="w-3.5 h-3.5 accent-[#7C3AED] cursor-pointer"
            />
            <Link href={`/contacts/${c.id}`} className="flex flex-col min-w-0 pr-4">
              <div className="text-[12.5px] font-medium truncate">{c.institution}</div>
              <div className="text-[10.5px] text-muted mt-0.5">{c.type}</div>
            </Link>
            <div className="text-[12px] text-muted">{c.city}</div>
            <div>
              <Chip color={URGENCY_COLORS[c.urgency] ?? '#8888AA'}>
                {c.urgency}
              </Chip>
            </div>
            <div className="text-[11px] text-muted">{formatDate(c.lastContact)}</div>
          </div>
        ))}
```

- [ ] **Step 6: Agregar la barra de acciones después del contenedor de la tabla**

El contenedor de la tabla es `<div className="flex-1 overflow-y-auto">` (cierra con `</div>` alrededor de la línea 187). Agregar DESPUÉS de ese `</div>` de cierre de tabla y ANTES del `</div>` de cierre del componente raíz:

```tsx
      {/* Bulk action bar */}
      {selected.size > 0 && (
        <div className="bg-[#0D0D1A] border-t border-border/40 px-6 py-3 flex items-center gap-3 z-10 shrink-0">
          <span className="text-[12px] text-muted">
            {selected.size} seleccionado{selected.size !== 1 ? 's' : ''}
          </span>

          <div className="relative">
            <button
              onClick={() => setUrgencyPickerOpen(p => !p)}
              disabled={bulkBusy}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border/50
                text-[12px] hover:border-purple2/50 transition-colors disabled:opacity-50">
              Cambiar urgencia
              <Icon name="chevron" size={11} className="rotate-90" />
            </button>
            {urgencyPickerOpen && (
              <div className="absolute bottom-full mb-2 left-0 bg-card border border-border/30 rounded-xl overflow-hidden shadow-xl min-w-[148px] z-20">
                {URGENCIES.map(u => (
                  <button key={u} onClick={() => handleBulkUrgency(u)}
                    className="w-full text-left px-3 py-2.5 text-[12px] hover:bg-[#12121F] transition-colors flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ background: URGENCY_COLORS[u] ?? '#8888AA' }} />
                    {URGENCY_LABEL[u]}
                  </button>
                ))}
              </div>
            )}
          </div>

          <a
            href={exportSelectedUrl}
            download="contactos-seleccion.csv"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border/50
              text-[12px] text-muted hover:text-ink hover:border-border transition-colors">
            <Icon name="download" size={13} />
            Exportar selección
          </a>

          <button
            onClick={() => setSelected(new Set())}
            className="ml-auto flex items-center gap-1 text-[11.5px] text-muted hover:text-ink transition-colors">
            <Icon name="x" size={12} />
            Deseleccionar
          </button>
        </div>
      )}
```

- [ ] **Step 7: Verificar TypeScript**

```powershell
npx tsc --noEmit
```

Expected: sin output.

- [ ] **Step 8: Commit**

```bash
git add src/app/(crm)/contacts/contacts-client.tsx
git commit -m "feat: bulk contact selection with urgency change and CSV export"
```

---

## Task 4: Verificación manual

- [ ] **Step 1: Levantar el servidor**

```powershell
npm run dev
```

- [ ] **Step 2: Verificar checkboxes en la lista**

Abrir http://localhost:3000/contacts. Cada fila debe mostrar un checkbox a la izquierda. El header también tiene un checkbox de "seleccionar todo".

- [ ] **Step 3: Verificar selección individual**

Hacer click en el checkbox de 2-3 filas. Deben resaltarse con fondo morado tenue. La barra de acciones debe aparecer al fondo mostrando "N seleccionados".

- [ ] **Step 4: Verificar seleccionar todo**

Click en el checkbox del header. Todos los contactos filtrados deben seleccionarse. Click de nuevo para deseleccionar todos.

- [ ] **Step 5: Verificar cambio de urgencia en masa**

1. Seleccionar 2 contactos con urgencia "frio".
2. Click "Cambiar urgencia" → popover con 4 opciones.
3. Click "Caliente".
4. La barra desaparece, los contactos ahora muestran chip "caliente".

- [ ] **Step 6: Verificar exportar selección**

1. Seleccionar 3 contactos.
2. Click "Exportar selección".
3. Se descarga un CSV con exactamente esos 3 contactos.

- [ ] **Step 7: Verificar que la navegación al detalle sigue funcionando**

Click en el nombre de la institución (texto de la fila, no el checkbox) → debe navegar a `/contacts/[id]`.
