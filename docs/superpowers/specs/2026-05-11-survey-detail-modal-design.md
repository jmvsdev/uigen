# Survey Submission Detail Modal — Spec

**Fecha:** 2026-05-11
**Estado:** Aprobado

## Objetivo

Ver el contenido completo de una encuesta (respuestas, fotos, ubicación) al hacer clic en una fila de la tabla "Encuestas recientes", antes de validar, rechazar o convertir.

---

## Comportamiento esperado

1. Clic en cualquier parte de una fila abre el modal de detalle.
2. Los botones de acción (Validar, Rechazar, Convertir) se mueven al pie del modal; desaparecen de la fila.
3. El modal muestra 5 secciones: Header, Ubicación, Respuestas, Fotos, Acciones.
4. Cerrar el modal: botón X o clic en el overlay.
5. Después de validar / rechazar / convertir desde el modal, éste se cierra y la lista se refresca.

---

## Arquitectura

### Server Action — `getSubmissionDetail`

Nueva acción en `src/app/(crm)/surveys/actions.ts`:

```ts
export async function getSubmissionDetail(id: string): Promise<SubmissionDetail | null> {
  const session = await getSession()
  if (!session) return null

  const sub = await prisma.surveySubmission.findUnique({
    where: { id },
    include: {
      template:  { select: { name: true } },
      surveyor:  { select: { name: true } },
      lead:      true,
      answers:   { include: { field: { select: { label: true, fieldType: true, order: true } } },
                   orderBy:  { field: { order: 'asc' } } },
      photos:    { select: { id: true, url: true, originalName: true }, orderBy: { createdAt: 'asc' } },
    },
  })

  if (!sub) return null

  return {
    id:           sub.id,
    status:       sub.status,
    leadScore:    sub.leadScore,
    leadTier:     sub.leadTier,
    address:      sub.address ?? null,
    latitude:     sub.latitude ?? null,
    longitude:    sub.longitude ?? null,
    createdAt:    sub.createdAt.toISOString(),
    templateName: sub.template.name,
    surveyorName: sub.surveyor.name ?? '',
    lead: sub.lead ? {
      name:    sub.lead.name,
      company: sub.lead.company,
      phone:   sub.lead.phone,
      email:   sub.lead.email,
    } : null,
    answers: sub.answers.map(a => ({
      label:     a.field.label,
      fieldType: a.field.fieldType,
      value:     a.value,
    })),
    photos: sub.photos.map(p => ({
      id:           p.id,
      url:          p.url,
      originalName: p.originalName,
    })),
    alreadyConverted: !!sub.lead && sub.status === 'validated',
  }
}
```

El tipo `SubmissionDetail` se define en el mismo archivo como interfaz TypeScript exportada.

### Trigger

En `surveys-client.tsx`, la fila actual (`<div key={s.id} ...>`) recibe `onClick={() => openDetail(s.id)}` y `cursor-pointer`.

El estado del modal:

```ts
const [detail, setDetail]           = useState<SubmissionDetail | null>(null)
const [detailLoading, setDetailLoading] = useState(false)

async function openDetail(id: string) {
  setDetailLoading(true)
  const d = await getSubmissionDetail(id)
  setDetail(d)
  setDetailLoading(false)
}
```

### Modal — secciones

**Header**
- Nombre y empresa del lead (o "Sin nombre")
- Chip de tier, score bar, chip de estado
- Encuestador · Plantilla · Fecha

**Ubicación** (solo si `address` o coordenadas presentes)
- Dirección de texto
- Si hay `latitude`/`longitude`: enlace "Ver en mapa" → `https://maps.google.com/?q=LAT,LNG`

**Respuestas**
- Lista de `{ label, value }` ordenada por `field.order`
- Campos de tipo `photo` se omiten (se muestran en sección Fotos)
- Valores vacíos se muestran como `—`

**Fotos** (solo si `photos.length > 0`)
- Grid 3×N de miniaturas (imagen del `url`)
- Click en miniatura abre en pestaña nueva

**Acciones** (misma lógica que la fila, pero dentro del modal)
- Botones: Validar / Rechazar (si `status === 'pending'`), Convertir (si no `alreadyConverted`)
- Click en Validar / Rechazar llama la action y cierra el modal
- Click en Convertir abre el modal de confirmación existente (reutilizar `converting` state)

### Botones de acción en la fila

Los botones (Validar / Rechazar / Convertir) **se eliminan de la fila** — el único punto de entrada a las acciones es el modal.

---

## Archivos modificados

| Archivo | Cambio |
|---------|--------|
| `src/app/(crm)/surveys/actions.ts` | Agregar `getSubmissionDetail` + tipo `SubmissionDetail` |
| `src/app/(crm)/surveys/surveys-client.tsx` | Agregar estado `detail`, `openDetail`, modal de detalle; quitar botones de la fila |

`surveys/page.tsx` — sin cambios (ya carga `recentSubmissions` con suficiente data para la lista).

---

## Fuera de scope

- Edición de respuestas desde el modal.
- Paginación de respuestas/fotos.
- Lightbox con navegación entre fotos.
- Link directo a encuesta por URL.
