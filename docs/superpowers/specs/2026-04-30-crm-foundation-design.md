# CRM Gestum — Foundation + Contactos Design

**Fecha:** 2026-04-30
**Alcance:** Fase 1 de la migración JSX → Next.js

---

## Goal

Migrar el prototipo browser-based (`CRM Gestum.html`) a una app Next.js 15 real con:
- Autenticación JWT (login obligatorio)
- Base de datos Prisma con datos reales (hospitales AMM)
- Shell/sidebar SPA funcional
- Página de Contactos completamente operativa

Las páginas restantes (Pipeline, Dashboard, Proyectos, Encuestas, Reportes) son Fase 2+.

---

## Decisiones de diseño

| Decisión | Elección |
|---|---|
| Datos | Prisma — todo conectado a BD |
| Auth | Requerida — login obligatorio |
| Navegación | SPA-like — sidebar client-side, una sola URL base |
| Patrón de datos | Server Components + Server Actions |
| Scope Fase 1 | Foundation (Auth + Schema + Shell) + Contactos |

---

## Arquitectura

### Patrón de datos

- **Lectura:** Server Components llaman `prisma.*` directamente — sin API routes, sin fetch desde el cliente
- **Mutaciones:** Server Actions con `revalidatePath()` para refrescar datos
- **Navegación:** `Shell` es un Client Component con `useState` para la sección activa y `useRouter().push()` para cambiar de página
- **Sesión:** `(crm)/layout.tsx` llama `getSession()` al renderizar — redirige a `/login` si no hay sesión

---

## Estructura de archivos

```
src/
  app/
    layout.tsx                    ← root layout (globals.css, fuentes)
    page.tsx                      ← redirect → /dashboard
    login/
      page.tsx                    ← formulario login
      actions.ts                  ← Server Actions: login(), logout()
    (crm)/
      layout.tsx                  ← verifica sesión, renderiza <Shell>
      dashboard/
        page.tsx                  ← placeholder "próximamente"
      contacts/
        page.tsx                  ← lista de contactos (Server Component)
        [id]/
          page.tsx                ← detalle de contacto (Server Component)
        actions.ts                ← createContact(), updateContact()

  components/
    shell.tsx                     ← sidebar + navegación (Client Component)
    ui/
      icon.tsx                    ← migrado de primitives.jsx
      button.tsx                  ← migrado de primitives.jsx
      chip.tsx                    ← migrado de primitives.jsx
      modal.tsx                   ← migrado de primitives.jsx
      avatar.tsx                  ← migrado de primitives.jsx

  lib/                            ← ya existe, no se toca
    auth.ts
    prisma.ts
    ...

prisma/
  schema.prisma                   ← + modelos Contact, Deal, Activity
  seed.ts                         ← + datos de hospitales AMM (data.jsx → BD)
```

---

## Prisma schema — modelos nuevos

Se agregan al `schema.prisma` existente (conservando todos los modelos actuales):

```prisma
model Contact {
  id               String     @id @default(cuid())
  institution      String
  type             String     // "Hospital privado" | "Clínica" | "Consultorio"
  city             String
  phone            String     @default("")
  email            String     @default("")
  address          String     @default("")
  contactName      String     @default("")
  contactTitle     String     @default("")
  source           String     @default("Directorio AMM")
  nivelAtencion    String     @default("")
  urgency          String     @default("sin calificar")  // "sin calificar" | "urgente" | "calificado" | "no interesado"
  currentEquipment String     @default("[]")  // JSON array serializado
  beds             Int?
  budgetMx         Int?
  decisionMaker    String?
  validado         Boolean?
  cluster          Int?
  consecutivo      Int?
  firstContact     DateTime?
  lastContact      DateTime?
  createdAt        DateTime   @default(now())
  updatedAt        DateTime   @updatedAt

  seller           User?      @relation("ContactSeller", fields: [sellerId], references: [id])
  sellerId         String?
  deals            Deal[]
  activities       Activity[]
}

model Deal {
  id          String    @id @default(cuid())
  stage       String    @default("prospect")
  amount      Float
  probability Int       @default(10)
  equipment   String    @default("[]")  // JSON array serializado
  notes       String    @default("")
  daysInStage Int       @default(0)
  closingDate DateTime?
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt

  contact     Contact   @relation(fields: [contactId], references: [id], onDelete: Cascade)
  contactId   String
  seller      User?     @relation("DealSeller", fields: [sellerId], references: [id])
  sellerId    String?
}

model Activity {
  id        String   @id @default(cuid())
  type      String   // "call" | "email" | "visit" | "note"
  date      DateTime
  notes     String   @default("")
  createdAt DateTime @default(now())

  contact   Contact  @relation(fields: [contactId], references: [id], onDelete: Cascade)
  contactId String
  seller    User?    @relation("ActivitySeller", fields: [sellerId], references: [id])
  sellerId  String?
}
```

Se debe agregar también en el modelo `User`:
```prisma
  contactsAsseller  Contact[]  @relation("ContactSeller")
  dealsAsseller     Deal[]     @relation("DealSeller")
  activitiesAsSeller Activity[] @relation("ActivitySeller")
```

### Seed

El `seed.ts` migra los ~127 hospitales de `src/data.jsx` a la tabla `Contact`. Los datos de encuestas existentes se mantienen intactos.

---

## Login (`/login`)

- **`login/page.tsx`:** Server Component que renderiza un Client Component `<LoginForm>`
- **`<LoginForm>`:** `useState` para email/password/error. `onSubmit` llama Server Action `login()`
- **`login/actions.ts` — `login(formData)`:**
  1. `prisma.user.findUnique({ where: { email } })`
  2. `bcrypt.compare(password, user.password)`
  3. Si válido: `createSession(user.id, user.email)` → `redirect('/dashboard')`
  4. Si inválido: `return { error: 'Correo o contraseña incorrectos' }`
- **`login/actions.ts` — `logout()`:**
  1. `deleteSession()` → `redirect('/login')`
- Si ya hay sesión activa al cargar `/login`: `redirect('/dashboard')`

---

## Shell (`components/shell.tsx`)

Client Component. Recibe `session: SessionPayload` como prop.

- `useState` para la sección activa (string: `'dashboard'` | `'contacts'` | etc.)
- Al montar: inicializa sección activa desde `usePathname()`
- Items del sidebar: Dashboard, Contactos, Pipeline, Proyectos, Encuestas, Reportes
- Navegación: `router.push('/contacts')` — Next.js mantiene el layout, solo cambia el `children`
- Footer: nombre y email del usuario desde `session.email`
- Botón logout: importa `logout` de `@/app/login/actions` y lo llama directamente (Client Components pueden llamar Server Actions importándolos)

### `(crm)/layout.tsx`

```tsx
// Server Component
const session = await getSession()
if (!session) redirect('/login')
return <Shell session={session}>{children}</Shell>
```

---

## Página de Contactos

### Lista — `/contacts` (Server Component)

```tsx
const contacts = await prisma.contact.findMany({
  orderBy: { institution: 'asc' },
  include: { seller: { select: { name: true } } }
})
```

Renderiza `<ContactsClient contacts={contacts} />` — Client Component para filtros y búsqueda.

**`<ContactsClient>`:**
- `useState` para filtro de tipo, ciudad, urgencia y búsqueda de texto
- Filtra el array en cliente (sin refetch — los datos ya llegaron del servidor)
- Columnas: Institución, Tipo, Ciudad, Urgencia, Último contacto, acción "Ver →"
- Botón "+ Agregar" abre `<AddContactModal>`

### Detalle — `/contacts/[id]` (Server Component)

```tsx
const contact = await prisma.contact.findUnique({
  where: { id: params.id },
  include: { deals: true, activities: { orderBy: { date: 'desc' } }, seller: true }
})
if (!contact) notFound()
```

Muestra: datos de la institución, historial de actividades, deals asociados.
Botón "Editar" abre `<EditContactModal>` (Client Component).

### Server Actions — `contacts/actions.ts`

```ts
'use server'

export async function createContact(formData: FormData) {
  // Valida campos requeridos
  // prisma.contact.create(...)
  revalidatePath('/contacts')
}

export async function updateContact(id: string, formData: FormData) {
  // prisma.contact.update({ where: { id }, data: {...} })
  revalidatePath('/contacts')
  revalidatePath(`/contacts/${id}`)
}
```

---

## Componentes UI migrados (`components/ui/`)

Los componentes de `src/primitives.jsx` se reescriben como módulos ES con imports explícitos:

| Componente | Archivo destino | Notas |
|---|---|---|
| `Icon` | `ui/icon.tsx` | Mismos SVG paths, props idénticas |
| `Button` | `ui/button.tsx` | variants: primary, ghost, danger |
| `Chip` | `ui/chip.tsx` | Colores por variant |
| `Modal` | `ui/modal.tsx` | Client Component con `useEffect` para scroll lock |
| `Avatar` | `ui/avatar.tsx` | Initials + color |

---

## Páginas placeholder (Fase 2)

`/dashboard/page.tsx` renderiza:
```tsx
<div className="flex items-center justify-center h-full">
  <p className="text-muted">Dashboard — próximamente</p>
</div>
```

Las rutas de Pipeline, Proyectos, Encuestas, Reportes se agregan como placeholders similares para que el sidebar funcione sin errores 404.

---

## Lo que NO entra en Fase 1

- Dashboard con KPIs reales
- Pipeline / Kanban
- Proyectos
- Encuestas / Reportes
- Módulo de contratos (tiene su propio spec)
- Detalle de deal
- Subida de fotos
