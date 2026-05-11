# Survey Submission Detail Modal Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Show full survey submission content (answers, photos, location) in a modal when clicking any row in the Encuestas page, with action buttons moved to the modal footer.

**Architecture:** Two changes — add `getSubmissionDetail` Server Action in `actions.ts` (returns answers, photos, coordinates), then update `surveys-client.tsx` to open a detail modal on row click. Modal renders immediately with already-loaded list data for the header; answers and photos load async from the server action. Action buttons are removed from the row and placed in the modal footer.

**Tech Stack:** Next.js 15 Server Actions, Prisma, React useState, Tailwind CSS

---

## Archivos modificados

| Archivo | Cambio |
|---------|--------|
| `src/app/(crm)/surveys/actions.ts` | Agregar tipo `SubmissionDetail` + función `getSubmissionDetail(id)` |
| `src/app/(crm)/surveys/surveys-client.tsx` | Estado modal, handlers, modal JSX, quitar botones de la fila |

---

## Task 1: Server Action — `getSubmissionDetail`

**Files:**
- Modify: `src/app/(crm)/surveys/actions.ts`

- [ ] **Step 1: Agregar tipo `SubmissionDetail` y función `getSubmissionDetail` al final del archivo**

El archivo actualmente termina en línea 71 con `}`. Agregar exactamente esto al final (después de la última línea):

```ts
export type SubmissionDetail = {
  latitude:  number | null
  longitude: number | null
  lead: {
    phone: string | null
    email: string | null
  } | null
  answers: { label: string; fieldType: string; value: string }[]
  photos:  { id: string; url: string; originalName: string }[]
}

export async function getSubmissionDetail(id: string): Promise<SubmissionDetail | null> {
  const session = await getSession()
  if (!session) return null

  const sub = await prisma.surveySubmission.findUnique({
    where: { id },
    include: {
      lead:    { select: { phone: true, email: true } },
      answers: {
        include: { field: { select: { label: true, fieldType: true, order: true } } },
        orderBy: { field: { order: 'asc' } },
      },
      photos: {
        select:  { id: true, url: true, originalName: true },
        orderBy: { createdAt: 'asc' },
      },
    },
  })

  if (!sub) return null

  return {
    latitude:  sub.latitude  ?? null,
    longitude: sub.longitude ?? null,
    lead: sub.lead
      ? { phone: sub.lead.phone ?? null, email: sub.lead.email ?? null }
      : null,
    answers: sub.answers
      .filter(a => a.field.fieldType !== 'photo')
      .map(a => ({ label: a.field.label, fieldType: a.field.fieldType, value: a.value })),
    photos: sub.photos.map(p => ({ id: p.id, url: p.url, originalName: p.originalName })),
  }
}
```

- [ ] **Step 2: Verificar TypeScript**

```powershell
npx tsc --noEmit
```

Expected: sin output (sin errores).

- [ ] **Step 3: Commit**

```bash
git add src/app/(crm)/surveys/actions.ts
git commit -m "feat: add getSubmissionDetail server action"
```

---

## Task 2: Detail modal in surveys-client.tsx

**Files:**
- Modify: `src/app/(crm)/surveys/surveys-client.tsx`

Context del archivo actual (387 líneas):
- Línea 7: import de actions
- Líneas 86–88: estado `statusFilter`, `busy`, `converting`
- Líneas 98–108: `handleValidate` y `handleReject`
- Líneas 110–118: `handleConvert`
- Líneas 252–334: el bloque de filas (`filtered.map(s => ...)`)
- Líneas 340–383: modal de conversión existente

- [ ] **Step 1: Agregar imports de `getSubmissionDetail` y `SubmissionDetail`**

Reemplazar la línea 7:
```tsx
import { validateSubmission, rejectSubmission, convertLeadToContact } from './actions'
```
Por:
```tsx
import { validateSubmission, rejectSubmission, convertLeadToContact, getSubmissionDetail } from './actions'
import type { SubmissionDetail } from './actions'
```

- [ ] **Step 2: Agregar estado para el modal de detalle**

Después de la línea:
```tsx
  const [converting, setConverting]     = useState<Submission | null>(null)
```
Agregar:
```tsx
  const [selectedRow, setSelectedRow]   = useState<Submission | null>(null)
  const [detail, setDetail]             = useState<SubmissionDetail | null>(null)
```

- [ ] **Step 3: Agregar `openDetail` y `closeDetail` después de `handleConvert`**

Después del bloque completo de `handleConvert` (el que termina con `}`), agregar:

```tsx
  async function openDetail(s: Submission) {
    setSelectedRow(s)
    setDetail(null)
    const d = await getSubmissionDetail(s.id)
    setDetail(d)
  }

  function closeDetail() {
    setSelectedRow(null)
    setDetail(null)
  }
```

- [ ] **Step 4: Actualizar `handleValidate` y `handleReject` para cerrar el modal al completar**

Reemplazar:
```tsx
  async function handleValidate(id: string) {
    setBusy(id)
    await validateSubmission(id)
    setBusy(null)
  }

  async function handleReject(id: string) {
    setBusy(id)
    await rejectSubmission(id)
    setBusy(null)
  }
```
Por:
```tsx
  async function handleValidate(id: string) {
    setBusy(id)
    await validateSubmission(id)
    setBusy(null)
    closeDetail()
  }

  async function handleReject(id: string) {
    setBusy(id)
    await rejectSubmission(id)
    setBusy(null)
    closeDetail()
  }
```

- [ ] **Step 5: Reemplazar el bloque de la fila — agregar `onClick`, quitar botones de acción**

Buscar y reemplazar el bloque completo de la fila (dentro del `filtered.map(s => ...)`), desde:
```tsx
                <div key={s.id} className="px-5 py-3.5 hover:bg-[#12121F] transition-colors">
```
hasta el cierre `</div>` que corresponde a esa fila (inclusive los bloques de botones de acción y el badge "Ya convertido"), por:

```tsx
                <div key={s.id}
                  onClick={() => openDetail(s)}
                  className="px-5 py-3.5 hover:bg-[#12121F] transition-colors cursor-pointer">
                  <div className="flex items-start justify-between gap-4">

                    {/* Lead info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[12.5px] font-medium">
                          {s.leadName ?? <span className="text-muted italic">Sin nombre</span>}
                        </span>
                        {s.leadCompany && (
                          <span className="text-[11px] text-muted truncate">— {s.leadCompany}</span>
                        )}
                      </div>
                      <div className="flex items-center gap-3 mt-1 flex-wrap">
                        <span className="text-[10.5px] text-muted">{s.surveyorName}</span>
                        <span className="text-[10.5px] text-muted">·</span>
                        <span className="text-[10.5px] text-muted">{s.templateName}</span>
                        {s.address && (
                          <>
                            <span className="text-[10.5px] text-muted">·</span>
                            <span className="text-[10.5px] text-muted truncate max-w-[200px]">{s.address}</span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Score + tier */}
                    <div className="flex items-center gap-4 shrink-0">
                      <div className="text-right">
                        <ScoreBar score={s.leadScore} />
                        <div className="mt-1">
                          <Chip color={TIER_COLOR[s.leadTier] ?? '#8888AA'}>
                            {TIER_LABEL[s.leadTier] ?? s.leadTier}
                          </Chip>
                        </div>
                      </div>
                      <Chip color={STATUS_COLOR[s.status] ?? '#8888AA'}>
                        {STATUS_LABEL[s.status] ?? s.status}
                      </Chip>
                      <span className="text-[10.5px] text-muted">{fmtDate(s.createdAt)}</span>
                    </div>
                  </div>

                  {s.alreadyConverted && (
                    <div className="mt-2 text-[10.5px] text-[#10B981] flex items-center gap-1">
                      <Icon name="check" size={10} /> Ya convertido a contacto CRM
                    </div>
                  )}
                </div>
```

- [ ] **Step 6: Agregar el modal de detalle antes del modal de conversión**

Buscar la línea:
```tsx
      {/* Conversion confirmation modal */}
```
Agregar ANTES de esa línea:

```tsx
      {/* Detail modal */}
      {selectedRow && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60"
          onClick={closeDetail}>
          <div
            className="bg-card border border-border/30 rounded-xl w-[560px] max-h-[85vh] max-w-full mx-4 flex flex-col overflow-hidden"
            onClick={e => e.stopPropagation()}>

            {/* Header */}
            <div className="px-5 py-4 flex items-start justify-between shrink-0"
              style={{ borderBottom: '0.5px solid #2A2A45' }}>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[14px] font-semibold">
                    {selectedRow.leadName ?? <span className="text-muted italic">Sin nombre</span>}
                  </span>
                  {selectedRow.leadCompany && (
                    <span className="text-[12px] text-muted truncate">— {selectedRow.leadCompany}</span>
                  )}
                </div>
                <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                  <ScoreBar score={selectedRow.leadScore} />
                  <Chip color={TIER_COLOR[selectedRow.leadTier] ?? '#8888AA'}>
                    {TIER_LABEL[selectedRow.leadTier] ?? selectedRow.leadTier}
                  </Chip>
                  <Chip color={STATUS_COLOR[selectedRow.status] ?? '#8888AA'}>
                    {STATUS_LABEL[selectedRow.status] ?? selectedRow.status}
                  </Chip>
                </div>
                <div className="text-[10.5px] text-muted mt-1.5">
                  {selectedRow.surveyorName} · {selectedRow.templateName} · {fmtDate(selectedRow.createdAt)}
                </div>
              </div>
              <button onClick={closeDetail} className="text-muted hover:text-ink ml-4 shrink-0"
                aria-label="Cerrar">
                <Icon name="x" size={16} />
              </button>
            </div>

            {/* Scrollable body */}
            <div className="overflow-y-auto flex-1 px-5 py-4 space-y-5">

              {/* Location + contact data */}
              {(selectedRow.address || detail?.latitude || detail?.lead?.phone || detail?.lead?.email) && (
                <div>
                  <h3 className="text-[11px] text-muted uppercase tracking-wider mb-2">Ubicación</h3>
                  {selectedRow.address && (
                    <p className="text-[12.5px] mb-1">{selectedRow.address}</p>
                  )}
                  {detail?.latitude && detail.longitude && (
                    <a
                      href={`https://maps.google.com/?q=${detail.latitude},${detail.longitude}`}
                      target="_blank" rel="noreferrer"
                      className="text-[11px] text-[#7C3AED] hover:underline inline-block mb-1">
                      Ver en mapa
                    </a>
                  )}
                  {detail?.lead?.phone && (
                    <p className="text-[11px] text-muted">Tel: {detail.lead.phone}</p>
                  )}
                  {detail?.lead?.email && (
                    <p className="text-[11px] text-muted">Email: {detail.lead.email}</p>
                  )}
                </div>
              )}

              {/* Answers */}
              {detail === null ? (
                <div className="flex items-center justify-center py-8">
                  <span className="text-[11.5px] text-muted">Cargando respuestas…</span>
                </div>
              ) : detail.answers.length === 0 ? (
                <p className="text-[12px] text-muted py-2">Sin respuestas registradas</p>
              ) : (
                <div>
                  <h3 className="text-[11px] text-muted uppercase tracking-wider mb-3">Respuestas</h3>
                  <div className="space-y-3">
                    {detail.answers.map((a, i) => (
                      <div key={i}>
                        <div className="text-[10.5px] text-muted mb-0.5">{a.label}</div>
                        <div className="text-[12.5px]">{a.value || '—'}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Photos */}
              {detail && detail.photos.length > 0 && (
                <div>
                  <h3 className="text-[11px] text-muted uppercase tracking-wider mb-3">
                    Fotos ({detail.photos.length})
                  </h3>
                  <div className="grid grid-cols-3 gap-2">
                    {detail.photos.map(p => (
                      <a key={p.id} href={p.url} target="_blank" rel="noreferrer">
                        <img
                          src={p.url}
                          alt={p.originalName}
                          className="w-full aspect-square object-cover rounded-lg border border-border/30 hover:opacity-80 transition-opacity"
                        />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Actions footer */}
            {(selectedRow.status === 'pending' || (selectedRow.status === 'validated' && !selectedRow.alreadyConverted)) && (
              <div className="px-5 py-3.5 flex items-center gap-2 shrink-0"
                style={{ borderTop: '0.5px solid #2A2A45' }}>
                {selectedRow.status === 'pending' && (
                  <>
                    <button
                      onClick={() => handleValidate(selectedRow.id)}
                      disabled={busy === selectedRow.id}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-md text-[11.5px] font-medium text-[#10B981] border border-[#10B98130] hover:bg-[#10B98115] disabled:opacity-50 transition-colors">
                      <Icon name="check" size={12} />
                      Validar
                    </button>
                    <button
                      onClick={() => handleReject(selectedRow.id)}
                      disabled={busy === selectedRow.id}
                      className="flex items-center gap-1 px-3 py-1.5 rounded-md text-[11.5px] font-medium text-[#EF4444] border border-[#EF444430] hover:bg-[#EF444415] disabled:opacity-50 transition-colors">
                      <Icon name="x" size={12} />
                      Rechazar
                    </button>
                  </>
                )}
                {!selectedRow.alreadyConverted && (
                  <button
                    onClick={() => { closeDetail(); setConverting(selectedRow) }}
                    disabled={busy === selectedRow.id}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-md text-[11.5px] font-medium text-[#7C3AED] border border-[#7C3AED30] hover:bg-[#7C3AED15] disabled:opacity-50 transition-colors">
                    <Icon name="contacts" size={12} />
                    Convertir a contacto
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

```

- [ ] **Step 7: Verificar TypeScript**

```powershell
npx tsc --noEmit
```

Expected: sin output (sin errores).

- [ ] **Step 8: Commit**

```bash
git add src/app/(crm)/surveys/surveys-client.tsx
git commit -m "feat: survey submission detail modal with answers, photos, and inline actions"
```

---

## Task 3: Verificación manual

- [ ] **Step 1: Levantar el servidor de desarrollo**

```powershell
npm run dev
```

- [ ] **Step 2: Navegar a `/surveys`**

Abrir http://localhost:3000/surveys

- [ ] **Step 3: Verificar que las filas ya no tienen botones de acción visibles**

Las filas deben mostrar solo la información del lead (nombre, empresa, score, tier, estado, fecha). Sin botones.

- [ ] **Step 4: Hacer clic en una fila**

El modal debe abrirse inmediatamente con el header del lead. La sección de respuestas debe mostrar "Cargando respuestas…" mientras carga.

- [ ] **Step 5: Verificar que las respuestas cargan**

Tras ~1 segundo, las respuestas deben aparecer con label y value. Campos de tipo `photo` no deben aparecer en la lista de respuestas.

- [ ] **Step 6: Verificar las acciones desde el modal**

1. Para una encuesta `pending`: el footer muestra Validar + Rechazar + Convertir.
2. Click Validar → modal se cierra, la fila cambia a "Validado" en la lista.
3. Abrir el modal de otra fila pending → click Rechazar → modal se cierra, fila cambia a "Rechazado".

- [ ] **Step 7: Verificar cierre del modal**

- Click en el overlay (área fuera del panel) → modal se cierra.
- Click en el botón X → modal se cierra.
- Escape no es necesario (fuera de scope).
