# Follow-ups en Dashboard — Spec

**Fecha:** 2026-05-11
**Estado:** Aprobado

## Objetivo

Hacer visibles y accionables los seguimientos pendientes (`nextFollowUp`) desde el dashboard, con badge en el nav lateral y botón de completar inline.

---

## Comportamiento esperado

1. El sidebar muestra un badge rojo en **Dashboard** cuando hay contactos con `nextFollowUp <= hoy` (vencidos o para hoy).
2. El widget "Seguimientos pendientes" en el dashboard es **siempre visible**:
   - Con datos: lista de contactos ordenados por fecha (más urgente primero), con colores rojo/amarillo/verde.
   - Sin datos: estado vacío "Todo al día ✓" en verde.
3. Cada fila del widget tiene un **botón de check (✓)** que al presionarse:
   - Llama a `completeFollowUp(contactId)`.
   - La acción borra `nextFollowUp` (→ `null`) y crea una actividad `{ type: 'note', notes: 'Seguimiento completado' }`.
   - El dashboard se refresca y la fila desaparece.
4. El widget muestra follow-ups dentro de los próximos **7 días** (incluyendo vencidos); el badge solo cuenta **vencidos + hoy**.

---

## Arquitectura

### Datos (badge count)

`layout.tsx` ya consulta badges en paralelo. Se agrega:

```ts
db.contact.count({
  where: { nextFollowUp: { not: null, lte: startOfTomorrow } }
})
```

`startOfTomorrow` = `new Date()` con hora `23:59:59` del día actual, para incluir todo hoy.

### Shell badges

```ts
// shell.tsx — tipo actualizado
badges?: { surveys: number; contracts: number; followUps: number }

// NAV — Dashboard
{ href: '/dashboard', label: 'Dashboard', icon: 'dashboard', badgeKey: 'followUps' }
```

Color del badge: `#EF4444` (rojo, mismo que contratos).

### Server Action

`src/app/(crm)/contacts/actions.ts` — nueva acción pública (cualquier rol):

```ts
export async function completeFollowUp(contactId: string) {
  const session = await getSession()
  if (!session) return { error: 'No autorizado' }

  await prisma.$transaction([
    prisma.contact.update({
      where: { id: contactId },
      data: { nextFollowUp: null },
    }),
    prisma.activity.create({
      data: {
        contactId,
        type:     'note',
        notes:    'Seguimiento completado',
        sellerId: session.userId,
      },
    }),
  ])

  revalidatePath('/dashboard')
  return { ok: true }
}
```

### Dashboard page

`dashboard/page.tsx` — separar overdue del resto no es necesario en el server; el coloreado ya lo hace el cliente con `days < 0`.

El widget sigue recibiendo `followUps: FollowUp[]` sin cambios estructurales.

### Dashboard client

**Widget — siempre visible:**

```tsx
<div className="bg-card border border-border/30 rounded-xl p-5">
  <h2>Seguimientos pendientes · {followUps.length}</h2>
  {followUps.length === 0 ? (
    <EmptyState /> // "Todo al día ✓"
  ) : (
    followUps.map(f => <FollowUpRow key={f.id} f={f} onComplete={handleComplete} />)
  )}
</div>
```

**Botón check — UI optimista:**

El cliente maneja `completing: Set<string>` para deshabilitar el botón mientras la acción procesa. Al completar llama `router.refresh()`.

---

## Archivos modificados

| Archivo | Cambio |
|---------|--------|
| `src/app/(crm)/layout.tsx` | Agregar query `followUps` count, pasar a Shell |
| `src/components/shell.tsx` | Agregar `followUps` al tipo badges, `badgeKey: 'followUps'` en Dashboard |
| `src/app/(crm)/dashboard/dashboard-client.tsx` | Widget siempre visible, estado vacío, botón check con UI optimista |
| `src/app/(crm)/contacts/actions.ts` | Agregar `completeFollowUp()` |

`dashboard/page.tsx` — sin cambios (ya consulta followUps).

---

## Fuera de scope

- Snooze / posponer follow-up desde el dashboard (se hace desde el detalle del contacto).
- Notificaciones push o email.
- Follow-ups para Deals (solo Contacts por ahora).
