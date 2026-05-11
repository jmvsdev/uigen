# Bulk Operations on Contacts — Spec

**Fecha:** 2026-05-11
**Estado:** Aprobado

## Objetivo

Permitir seleccionar múltiples contactos en la lista para aplicar operaciones en masa: cambiar urgencia y exportar selección a CSV.

---

## Comportamiento esperado

1. Cada fila de la lista de contactos muestra un checkbox al inicio.
2. El header tiene un checkbox "seleccionar todo" que aplica a los contactos filtrados actualmente.
3. Cuando ≥1 contacto está seleccionado, aparece una barra de acciones fija en la parte inferior de la lista.
4. La barra muestra: "N seleccionado(s)" + botón "Cambiar urgencia ▾" + botón "Exportar selección" + botón "Deseleccionar".
5. "Cambiar urgencia" abre un pequeño popover con las opciones de urgencia; al elegir, aplica a todos los seleccionados y cierra la barra.
6. "Exportar selección" genera un CSV con solo los contactos seleccionados (llama `/api/export/contacts?ids=...`).
7. Al cambiar los filtros activos, la selección se mantiene; el "seleccionar todo" solo aplica a los filtrados.

---

## Arquitectura

### Server Action — `bulkUpdateUrgency`

Nueva acción en `src/app/(crm)/contacts/actions.ts`:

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

### Export API — soporte de `ids`

`src/app/api/export/contacts/route.ts` — agregar soporte para `?ids=id1,id2,...`:

```ts
const idsParam = searchParams.get('ids') ?? ''
const ids = idsParam ? idsParam.split(',').filter(Boolean) : null

const where: Prisma.ContactWhereInput = ids
  ? {
      id: { in: ids },
      ...(session.role !== 'admin'
        ? { OR: [{ sellerId: session.userId }, { sellerId: null }] }
        : {}),
    }
  : {
      // existing filter logic unchanged
    }
```

### Contacts Client — selección y barra de acciones

**Nuevos imports:** `useRouter` de `next/navigation`, `bulkUpdateUrgency` de `./actions`.

**Estado nuevo:**
```ts
const [selected, setSelected]                 = useState<Set<string>>(new Set())
const [urgencyPickerOpen, setUrgencyPickerOpen] = useState(false)
const [bulkBusy, setBulkBusy]                 = useState(false)
const router = useRouter()
```

**Helpers:**
```ts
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
```

**URL de exportación** (calculada con useMemo):
```ts
const exportSelectedUrl = useMemo(() => {
  if (selected.size === 0) return '#'
  return `/api/export/contacts?ids=${[...selected].join(',')}`
}, [selected])
```

**Grid columns** — agregar columna de checkbox:
- Header y filas cambian de `grid-cols-[2fr_1fr_1fr_120px]` a `grid-cols-[28px_2fr_1fr_1fr_120px]`
- Cada fila `<Link>` se convierte en `<div>` (el clic en institución navega via `<Link>` interno)

**Checkbox en header:**
```tsx
<input type="checkbox"
  checked={filtered.length > 0 && filtered.every(c => selected.has(c.id))}
  onChange={toggleSelectAll}
  className="w-3.5 h-3.5 accent-[#7C3AED] cursor-pointer" />
```

**Checkbox en fila + fila con highlight:**
```tsx
<div key={c.id}
  className={`grid grid-cols-[28px_2fr_1fr_1fr_120px] px-4 py-3 items-center transition-colors
    ${selected.has(c.id) ? 'bg-[#7C3AED10]' : 'hover:bg-[#12121F]'}`}
  style={{ borderBottom: '0.5px solid #1A1A2E' }}>
  <input type="checkbox"
    checked={selected.has(c.id)}
    onChange={() => toggleSelect(c.id)}
    className="w-3.5 h-3.5 accent-[#7C3AED] cursor-pointer" />
  <Link href={`/contacts/${c.id}`} className="flex flex-col min-w-0 pr-4">
    <div className="text-[12.5px] font-medium truncate">{c.institution}</div>
    <div className="text-[10.5px] text-muted mt-0.5">{c.type}</div>
  </Link>
  ...
</div>
```

**Barra de acciones fija (sticky bottom):**
```tsx
{selected.size > 0 && (
  <div className="sticky bottom-0 bg-[#0D0D1A] border-t border-border/40 px-6 py-3 flex items-center gap-3 z-10">
    <span className="text-[12px] text-muted">
      {selected.size} seleccionado{selected.size !== 1 ? 's' : ''}
    </span>
    <div className="relative">
      <button onClick={() => setUrgencyPickerOpen(p => !p)} disabled={bulkBusy}
        className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border/50
          text-[12px] hover:border-purple2/50 transition-colors disabled:opacity-50">
        Cambiar urgencia <Icon name="chevron" size={11} className="rotate-90" />
      </button>
      {urgencyPickerOpen && (
        <div className="absolute bottom-full mb-2 left-0 bg-card border border-border/30 rounded-xl overflow-hidden shadow-xl min-w-[140px]">
          {URGENCIES.map(u => (
            <button key={u} onClick={() => handleBulkUrgency(u)}
              className="w-full text-left px-3 py-2.5 text-[12px] hover:bg-[#12121F] transition-colors flex items-center gap-2">
              <span className="w-2 h-2 rounded-full" style={{ background: URGENCY_COLORS[u] ?? '#8888AA' }} />
              {URGENCY_LABEL[u]}
            </button>
          ))}
        </div>
      )}
    </div>
    <a href={exportSelectedUrl} download="contactos-seleccion.csv"
      className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border/50
        text-[12px] hover:border-border transition-colors text-muted hover:text-ink">
      <Icon name="download" size={13} />
      Exportar selección
    </a>
    <button onClick={() => setSelected(new Set())}
      className="ml-auto flex items-center gap-1 text-[11.5px] text-muted hover:text-ink">
      <Icon name="x" size={12} /> Deseleccionar
    </button>
  </div>
)}
```

---

## Archivos modificados

| Archivo | Cambio |
|---------|--------|
| `src/app/(crm)/contacts/actions.ts` | Agregar `bulkUpdateUrgency(ids, urgency)` |
| `src/app/(crm)/contacts/contacts-client.tsx` | Checkboxes, barra de acciones, importar bulkUpdateUrgency |
| `src/app/api/export/contacts/route.ts` | Soporte `?ids=` en el query param |

---

## Fuera de scope

- Eliminación masiva (riesgo de pérdida de datos, requiere UI de confirmación elaborada)
- Cambio masivo de vendedor asignado
- Importación de contactos vía CSV
