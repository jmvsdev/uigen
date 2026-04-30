# CRM Gestum Foundation + Contactos — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Migrar el prototipo browser-based a Next.js 15 con auth JWT, base de datos Prisma con hospitales AMM, shell/sidebar SPA funcional y página de Contactos completamente operativa.

**Architecture:** Server Components leen de Prisma directamente. Client Components manejan filtros y modales. Mutations van por Server Actions con `revalidatePath()`. El shell es un Client Component con `usePathname()` para la navegación activa.

**Tech Stack:** Next.js 15, React 18, TypeScript 5, Prisma 6, SQLite, bcrypt, jose (JWT), Tailwind v4

---

## Mapa de archivos

```
Crear:
  prisma/schema.prisma              ← modificar: + Contact, Deal, Activity + User relations
  prisma/seed.ts                    ← modificar: + seedContacts()
  src/components/ui/icon.tsx        ← Icon component (SVG paths de primitives.jsx)
  src/components/ui/button.tsx      ← Button component
  src/components/ui/chip.tsx        ← Chip/Badge component
  src/components/ui/modal.tsx       ← Modal overlay (Client Component)
  src/app/login/actions.ts          ← Server Actions: login(), logout()
  src/app/login/login-form.tsx      ← Client Component: formulario
  src/app/login/page.tsx            ← Server Component: login page
  src/components/shell.tsx          ← Client Component: sidebar + nav
  src/app/(crm)/layout.tsx          ← Server Component: auth check → Shell
  src/app/(crm)/dashboard/page.tsx  ← placeholder
  src/app/(crm)/pipeline/page.tsx   ← placeholder
  src/app/(crm)/projects/page.tsx   ← placeholder
  src/app/(crm)/surveys/page.tsx    ← placeholder
  src/app/(crm)/reports/page.tsx    ← placeholder
  src/app/(crm)/contacts/page.tsx             ← Server Component: lista
  src/app/(crm)/contacts/contacts-client.tsx  ← Client Component: filtros + tabla
  src/app/(crm)/contacts/add-contact-modal.tsx ← Client Component: modal agregar
  src/app/(crm)/contacts/actions.ts            ← Server Actions: createContact, updateContact
  src/app/(crm)/contacts/[id]/page.tsx              ← Server Component: detalle
  src/app/(crm)/contacts/[id]/contact-detail-client.tsx ← Client Component

Modificar:
  src/app/page.tsx   ← redirect → /dashboard
```

---

## Task 1: Inicializar git + Extender Prisma Schema

**Files:**
- Modify: `prisma/schema.prisma`

- [ ] **Step 1: Inicializar git**

```bash
cd "C:/Users/JuanManuelVargasSanc/CRM gestum"
git init
git add .
git commit -m "chore: initial Next.js 15 setup"
```

- [ ] **Step 2: Agregar modelos Contact, Deal, Activity al schema**

Abrir `prisma/schema.prisma` y agregar al final del archivo (después del modelo `Lead`):

```prisma
// ─── CRM Models ──────────────────────────────────────────────────────────────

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
  urgency          String     @default("sin calificar")
  currentEquipment String     @default("[]")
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
  equipment   String    @default("[]")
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

- [ ] **Step 3: Agregar relaciones al modelo User existente**

En `prisma/schema.prisma`, dentro del modelo `User`, agregar al final de las relaciones:

```prisma
  contactsAsSeller   Contact[]  @relation("ContactSeller")
  dealsAsSeller      Deal[]     @relation("DealSeller")
  activitiesAsSeller Activity[] @relation("ActivitySeller")
```

El modelo User completo debe quedar así al final:
```prisma
model User {
  id          String   @id @default(cuid())
  email       String   @unique
  password    String
  name        String?
  role        String   @default("surveyor")
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  projects           Project[]
  submissions        SurveySubmission[]
  locations          SurveyorLocation[]
  contactsAsSeller   Contact[]  @relation("ContactSeller")
  dealsAsSeller      Deal[]     @relation("DealSeller")
  activitiesAsSeller Activity[] @relation("ActivitySeller")
}
```

- [ ] **Step 4: Correr migración**

```bash
npx prisma migrate dev --name add-crm-models
```

Esperado:
```
✔ Generated Prisma Client
The following migration(s) have been applied:
  20260430_add_crm_models
```

- [ ] **Step 5: Regenerar cliente Prisma**

```bash
npx prisma generate
```

- [ ] **Step 6: Commit**

```bash
git add prisma/
git commit -m "feat: add Contact, Deal, Activity Prisma models"
```

---

## Task 2: Seed de contactos (hospitales AMM)

**Files:**
- Modify: `prisma/seed.ts`

- [ ] **Step 1: Agregar función seedContacts al final de seed.ts**

En `prisma/seed.ts`, antes de la línea `main()`, agregar:

```typescript
async function seedContacts() {
  const count = await prisma.contact.count()
  if (count > 0) {
    console.log(`✓ Contacts already seeded (${count} records), skipping`)
    return
  }

  const contacts = [
    { institution: 'ORFANATO LA GRAN FAMILIA', type: 'Hospital privado', city: 'Santiago', phone: '+52 82 6266 0060', address: 'CARRETERA NACIONAL, Col. LOS RODRÍGUEZ, Santiago, NL C.P. 67300', nivelAtencion: 'SEGUNDO NIVEL', cluster: 31, consecutivo: 2 },
    { institution: 'CLINICA MATERNIDAD CORPORACION MEDICA', type: 'Clínica', city: 'Monterrey', phone: '+52 81 1309 0990', address: 'LINCOLN, Col. VALLE DE LAS MITRAS, Monterrey, NL C.P. 64300', nivelAtencion: 'SEGUNDO NIVEL', cluster: 24, consecutivo: 3 },
    { institution: 'CHRISTUS MUGUERZA SISTEMAS HOSPITALARIOS S.A DE C.V.', type: 'Hospital privado', city: 'San Pedro Garza García', phone: '', address: 'SAN PEDRO 325, Col. DEL VALLE, San Pedro Garza García, NL C.P. 66220', nivelAtencion: 'SEGUNDO NIVEL', cluster: 19, consecutivo: 5 },
    { institution: 'CLINICA HOSPITAL "SAN BARTOLO"', type: 'Clínica', city: 'General Escobedo', phone: '+52 81 8110 4549', address: 'AGUALEGUAS 114, Col. SANTA MARTHA, General Escobedo, NL C.P. 64910', nivelAtencion: 'SEGUNDO NIVEL', cluster: 30, consecutivo: 7 },
    { institution: 'SERVICIOS DE ONCOLOGIA MEDICA INTEGRAL S.A. DE C.V.A', type: 'Hospital privado', city: 'San Pedro Garza García', phone: '', address: 'JOSE VASCONCELOS 451-A, Col. DEL VALLE, San Pedro Garza García, NL C.P. 66220', nivelAtencion: 'SEGUNDO NIVEL', cluster: 19, consecutivo: 8 },
    { institution: 'CLINICA ABDO', type: 'Clínica', city: 'Guadalupe', phone: '+52 81 8360 2195', address: 'PABLO LIVAS 4403, Col. GUADALUPE VICTORIA, Guadalupe, NL C.P. 67180', nivelAtencion: 'SEGUNDO NIVEL', cluster: 27, consecutivo: 10 },
    { institution: 'CHRISTUS MUGUERZA S.A. DE C.V. / SUCURSAL SUR', type: 'Hospital privado', city: 'Monterrey', phone: '+52 81 8155 5024', address: 'CARRETERA NACIONAL 6501, Col. LA ESTANZUELA, Monterrey, NL C.P. 64988', nivelAtencion: 'SEGUNDO NIVEL', cluster: 20, consecutivo: 14 },
    { institution: 'SUPERA MEXFAM SERVICIOS MÉDICOS', type: 'Hospital privado', city: 'Guadalupe', phone: '+52 81 8394 1008', address: 'Col. CENTRAL DE CARGA, Guadalupe, NL C.P. 67129', nivelAtencion: 'SEGUNDO NIVEL', cluster: 23, consecutivo: 16 },
    { institution: 'HSP. DEL VALLE SA DE CV', type: 'Hospital privado', city: 'San Pedro Garza García', phone: '+52 81 8378 5400', address: 'SAN PEDRO 804, Col. FUENTES DEL VALLE, San Pedro Garza García, NL C.P. 66220', nivelAtencion: 'SEGUNDO NIVEL', cluster: 19, consecutivo: 18 },
    { institution: 'CLÍNICA DEL CARMEN CENTRO DE ESPECIALIDADES MEDICAS', type: 'Clínica', city: 'Guadalupe', phone: '', address: 'PLATINO 700, Col. SANTA CRUZ ARBOLEDAS, Guadalupe, NL C.P. 67196', nivelAtencion: 'SEGUNDO NIVEL', cluster: 27, consecutivo: 23 },
    { institution: 'CENTRO MÉDICO Y QUIRÚRGICO SAN BERNABE', type: 'Hospital privado', city: 'Monterrey', phone: '+52 81 8381 6944', address: 'SOLIDARIDAD 8956, Col. BERNABE, Monterrey, NL C.P. 64210', nivelAtencion: 'SEGUNDO NIVEL', cluster: 24, consecutivo: 27 },
    { institution: 'CENTRO MÉDICO SANTA MARTHA', type: 'Hospital privado', city: 'General Escobedo', phone: '', address: 'MONTERREY 100, Col. FRACCIONAMIENTO VIDA, General Escobedo, NL C.P. 66040', nivelAtencion: 'SEGUNDO NIVEL', cluster: 30, consecutivo: 40 },
    { institution: 'HOSPITAL Y CLINICA OCA S.A DE C.V./DOCTORS HOSPITAL EAST', type: 'Clínica', city: 'Guadalupe', phone: '+52 81 2713 2300', address: 'PROLONGACION FRANCISCO I MADERO 6060, Col. LIBERTAD, Guadalupe, NL C.P. 67123', nivelAtencion: 'TERCER NIVEL', cluster: 23, consecutivo: 36 },
    { institution: 'CENTRO MÉDICO MITRAS', type: 'Hospital privado', city: 'Monterrey', phone: '', address: 'SAN FERNANDO 721, Col. MITRAS NORTE, Monterrey, NL C.P. 64320', nivelAtencion: 'SEGUNDO NIVEL', cluster: 2, consecutivo: 58 },
    { institution: 'DOCTORS HOSPITAL', type: 'Hospital privado', city: 'Monterrey', phone: '+52 81 8289 0201', address: 'ECUADOR 2331, Col. BALCONES DE GALERIAS, Monterrey, NL C.P. 64620', nivelAtencion: 'TERCER NIVEL', cluster: 12, consecutivo: 72 },
    { institution: 'CENTRO MEDICO SAN FRANCISCO', type: 'Hospital privado', city: 'García', phone: '+52 81 1772 2404', address: 'PLOMO 338, Col. PASEO DE LAS MINAS/GARCÍA, García, NL C.P. 66003', nivelAtencion: 'SEGUNDO NIVEL', cluster: 37, consecutivo: 73 },
    { institution: 'CENTRO DE UROLOGIA AVANZADA DEL NORESTE SA. DE C.V.', type: 'Hospital privado', city: 'San Pedro Garza García', phone: '+52 81 8363 1717', address: 'LAZARO CARDENAS 2660, Col. VALLE ORIENTE, San Pedro Garza García, NL C.P. 66269', nivelAtencion: 'SEGUNDO NIVEL', cluster: 17, consecutivo: 74 },
    { institution: 'HOSPITAL MEDICAB', type: 'Hospital privado', city: 'Santiago', phone: '', address: 'PABLO MOYA 205, Col. EL CERCADO, Santiago, NL C.P. 67320', nivelAtencion: 'SEGUNDO NIVEL', cluster: 31, consecutivo: 76 },
    { institution: 'HOSPITAL MONTERREY', type: 'Hospital privado', city: 'Monterrey', phone: '+52 81 8354 1191', address: 'EMILIANO ZAPATA 2607, Col. MARTINEZ, Monterrey, NL C.P. 64550', nivelAtencion: 'SEGUNDO NIVEL', cluster: 13, consecutivo: 15 },
    { institution: 'CLÍNICA FATIMA', type: 'Clínica', city: 'Monterrey', phone: '+52 81 8365 9666', address: 'SAN ÁNGEL 4003, Col. SAN ÁNGEL SUR, Monterrey, NL C.P. 99999', nivelAtencion: 'SEGUNDO NIVEL', cluster: 20, consecutivo: 84 },
    { institution: 'HOSPITAL DE ESPECIALIDADES QUIRURGICAS', type: 'Hospital privado', city: 'Monterrey', phone: '+52 81 8375 0703', address: 'MAGNOLIA 2006, Col. REFORMA, Monterrey, NL C.P. 64530', nivelAtencion: 'SEGUNDO NIVEL', cluster: 13, consecutivo: 85 },
    { institution: 'CENTRO MÉDICO SAN SEBASTIAN', type: 'Hospital privado', city: 'Guadalupe', phone: '+52 81 8007 9670', address: 'SAN SEBASTIAN CRUZ CON LAS TORRES 300, Col. INF. SAN SEBASTIAN, Guadalupe, NL C.P. 67198', nivelAtencion: 'SEGUNDO NIVEL', cluster: 27, consecutivo: 86 },
    { institution: 'AMA CARE SERVICIOS MEDICOS S.A DE C.V', type: 'Hospital privado', city: 'San Nicolás de los Garza', phone: '+52 81 8376 2020', address: 'PALACIO DE JUSTICIA 318, Col. ANAHUAC, San Nicolás de los Garza, NL C.P. 66450', nivelAtencion: 'SEGUNDO NIVEL', cluster: 1, consecutivo: 82 },
    { institution: 'CENTRO HOSPITALARIO OBISPADO S.A DE C.V', type: 'Hospital privado', city: 'Monterrey', phone: '+52 81 8255 5184', address: 'VICENTE FERRARA 112, Col. PARQUE OBISPADO, Monterrey, NL C.P. 64060', nivelAtencion: 'SEGUNDO NIVEL', cluster: 10, consecutivo: 81 },
    { institution: 'LASIK MONTERREY S.A. DE C.V.', type: 'Hospital privado', city: 'Monterrey', phone: '+52 81 8675 6891', address: 'DEGOLLADO 306, Col. MARÍA LUISA, Monterrey, NL C.P. 64060', nivelAtencion: 'SEGUNDO NIVEL', cluster: 9, consecutivo: 63 },
    { institution: 'SOLUCIONES, SALUD Y COMUNICACIONES, S.A. DE C.V', type: 'Hospital privado', city: 'Santa Catarina', phone: '+52 81 8388 4260', address: 'CUAUHTÉMOC 155, Col. RESIDENCIAL CUAUHTÉMOC, Santa Catarina, NL C.P. 66360', nivelAtencion: 'SEGUNDO NIVEL', cluster: 25, consecutivo: 71 },
    { institution: 'CHRISTUS MUGUERZA SISTEMAS HOSPITALARIOS, S.A. DE C.V.', type: 'Hospital privado', city: 'García', phone: '+52 81 1090 6292', address: 'PASEO DE LOS LEONES 8001, Col. VALLE DE CUMBRES, García, NL C.P. 66035', nivelAtencion: 'SEGUNDO NIVEL', cluster: 32, consecutivo: 90 },
    { institution: 'CENTRO MÉDICO SAN GERARDO S.A.DE C.V.', type: 'Hospital privado', city: 'Monterrey', phone: '+52 81 8344 4706', address: 'TREVIÑO 2411, Col. COLONIA OBRERA, Monterrey, NL C.P. 64010', nivelAtencion: 'SEGUNDO NIVEL', cluster: 13, consecutivo: 88 },
    { institution: 'AMA HOSPITAL', type: 'Hospital privado', city: 'Apodaca', phone: '', address: 'SANTA LUCIA, Col. MODERNO APODACA I, Apodaca, NL C.P. 66600', nivelAtencion: '', cluster: 29, consecutivo: 6 },
    { institution: 'CLINICA SAN ANDRES', type: 'Clínica', city: 'Cadereyta Jiménez', phone: '+52 82 8111 1111', address: 'MIGUEL HIDALGO 514-A, Col. CENTRO, Cadereyta Jiménez, NL C.P. 67480', nivelAtencion: '', cluster: 36, consecutivo: 7 },
    { institution: 'CENTRO MEDICO AEROREGIO', type: 'Hospital privado', city: 'Guadalupe', phone: '', address: 'VISTA REGIA 300, Col. LINDA VISTA, Guadalupe, NL C.P. 67130', nivelAtencion: '', cluster: 21, consecutivo: 8 },
    { institution: 'UNIDAD MEDICA DE ESPECIALIDADES SAN NICOLAS', type: 'Hospital privado', city: 'San Nicolás de los Garza', phone: '', address: 'BENITO JUAREZ 301-A, Col. ITURBIDE, San Nicolás de los Garza, NL C.P. 66420', nivelAtencion: '', cluster: 22, consecutivo: 11 },
    { institution: 'CENTRO MEDICO METROPLEX', type: 'Hospital privado', city: 'Apodaca', phone: '+52 81 8382 5644', address: 'N17 468, Col. METROPLEX, Apodaca, NL C.P. 66612', nivelAtencion: '', cluster: 16, consecutivo: 51 },
    { institution: 'CLINICA Y MATERNIDAD VIRGINIA', type: 'Clínica', city: 'Cadereyta Jiménez', phone: '+52 82 8269 2500', address: 'MATAMOROS 113, Col. CENTRO, Cadereyta Jiménez, NL C.P. 67480', nivelAtencion: '', cluster: 36, consecutivo: 53 },
    { institution: 'HOSPITAL CLINICA VALLE', type: 'Clínica', city: 'Cadereyta Jiménez', phone: '+52 82 8284 0688', address: 'JOSEFA ORTIZ DE DOMINGUEZ 114, Col. CENTRO, Cadereyta Jiménez, NL C.P. 67485', nivelAtencion: '', cluster: 36, consecutivo: 43 },
    { institution: 'GINECOLOGIAY OBSTETRICIA', type: 'Hospital privado', city: 'San Pedro Garza García', phone: '+52 81 1183 8376', address: 'RIO AMAZONAS 50, Col. FUENTES DEL VALLE, San Pedro Garza García, NL C.P. 66224', nivelAtencion: '', cluster: 19, consecutivo: 30 },
    { institution: 'GRUPO ICEBRG', type: 'Hospital privado', city: 'San Pedro Garza García', phone: '+52 81 8100 9060', address: 'CALZADA DEL VALLE 400-137, Col. DEL VALLE, San Pedro Garza García, NL C.P. 66220', nivelAtencion: '', cluster: 19, consecutivo: 47 },
    { institution: 'CENTRO MEDICO CAMINO REAL', type: 'Hospital privado', city: 'Monterrey', phone: '+52 81 8102 5379', address: 'ENRIQUE RANGEL MELENDEZ 2322, Col. FOMERREY 35, Monterrey, NL C.P. 64209', nivelAtencion: '', cluster: 30, consecutivo: 50 },
    { institution: 'CLINICA DE NIÑOS PATRICIA', type: 'Clínica', city: 'Monterrey', phone: '+52 81 8372 4423', address: 'Luis Carvajal y de la Cueva 527, Col. CENTRO, Monterrey, NL C.P. 64000', nivelAtencion: '', cluster: 4, consecutivo: 27 },
    { institution: 'CLINICA Y MATERNIDAD LA PURISIMA', type: 'Clínica', city: 'Monterrey', phone: '+52 81 8342 0316', address: 'FRAY SERVANDO TERESA DE MIER 751, Col. CENTRO, Monterrey, NL C.P. 64000', nivelAtencion: '', cluster: 6, consecutivo: 28 },
    { institution: 'BIOCENTRO DE ATENCION MEDICO', type: 'Hospital privado', city: 'García', phone: '+52 81 8147 7086', address: 'SIERRA CANTABRIA 139, Col. SIERRA REAL, García, NL C.P. 66004', nivelAtencion: '', cluster: 37, consecutivo: 21 },
    { institution: 'CENTRO MEDICO ALMA MATER', type: 'Hospital privado', city: 'Guadalupe', phone: '+52 81 1178 3778', address: 'DELFINES 5900, Col. DELFINES, Guadalupe, NL C.P. 67183', nivelAtencion: '', cluster: 27, consecutivo: 24 },
    { institution: 'UNIDAD MEDICA AZTLAN', type: 'Hospital privado', city: 'Monterrey', phone: '+52 81 1056 4952', address: 'AZTLAN 6620, Col. FOMERREY 51, Monterrey, NL C.P. 64140', nivelAtencion: '', cluster: 24, consecutivo: 25 },
    { institution: 'ACCELERIUM S. DE R.L. DE C.V.', type: 'Hospital privado', city: 'Monterrey', phone: '+52 81 5515 8000', address: 'MODESTO ARREOLA 917, Col. CENTRO, Monterrey, NL C.P. 64000', nivelAtencion: 'SEGUNDO NIVEL', cluster: 4, consecutivo: 91 },
    { institution: 'CENTRO DE ESPECIALIDADES MÉDICAS Y CIRUGIA AMBULATORIA, S.A DE C.V.', type: 'Hospital privado', city: 'Monterrey', phone: '+52 81 8031 3213', address: 'JOSE BENITEZ 2704, Col. OBISPADO, Monterrey, NL C.P. 64060', nivelAtencion: 'SEGUNDO NIVEL', cluster: 11, consecutivo: 93 },
    { institution: 'CENTRO MEDICO MIRASUR', type: 'Hospital privado', city: 'General Escobedo', phone: '+52 81 1816 9185', address: 'ARTICULO 123 135, Col. ALIANZA REAL, General Escobedo, NL C.P. 66084', nivelAtencion: '', cluster: 35, consecutivo: 23 },
    { institution: 'CENTRO MEDICO EL CERRITO', type: 'Hospital privado', city: 'General Escobedo', phone: '', address: 'REVOLUCION 423, Col. ALIANZA REAL, General Escobedo, NL C.P. 66084', nivelAtencion: '', cluster: 35, consecutivo: 14 },
    { institution: 'CENTRO MEDICO SALUD FAMILIAR', type: 'Hospital privado', city: 'General Escobedo', phone: '', address: 'PELICANO 161-A, Col. VILLAS DE SAN FRANCISCO, General Escobedo, NL C.P. 66062', nivelAtencion: '', cluster: 34, consecutivo: 10 },
    { institution: 'CENTRO MEDICO SALUD FAMILIAR', type: 'Hospital privado', city: 'General Escobedo', phone: '+52 81 1006 7991', address: 'JESUS AYALA LOPEZ SUR, Col. LA PROVIDENCIA, General Escobedo, NL C.P. 66050', nivelAtencion: '', cluster: 33, consecutivo: 20 },
    { institution: 'CENTRO DE ESPECIALIDADES LAS AMERICAS', type: 'Hospital privado', city: 'Guadalupe', phone: '', address: 'PASEO DE LAS AMERICAS 1881, Col. CONTRY SOL, Guadalupe, NL C.P. 67174', nivelAtencion: '', cluster: 21, consecutivo: 54 },
    { institution: 'CENTRO MEDICO MARANATHA', type: 'Hospital privado', city: 'General Escobedo', phone: '', address: 'HALCON 201, Col. VILLAS DE SAN FRANCISCO, General Escobedo, NL C.P. 66062', nivelAtencion: '', cluster: 34, consecutivo: 46 },
  ]

  await prisma.contact.createMany({
    data: contacts.map(c => ({
      institution: c.institution,
      type: c.type,
      city: c.city,
      phone: c.phone,
      address: c.address,
      nivelAtencion: c.nivelAtencion,
      cluster: c.cluster,
      consecutivo: c.consecutivo,
      urgency: 'sin calificar',
      source: 'Directorio AMM',
    }))
  })

  console.log(`✓ Contacts seeded: ${contacts.length} instituciones`)
}
```

- [ ] **Step 2: Llamar seedContacts desde main()**

En `prisma/seed.ts`, dentro de la función `main()`, antes del `console.log("✅ Seed complete!")`, agregar:

```typescript
  await seedContacts()
```

- [ ] **Step 3: Correr seed**

```bash
npm run db:seed
```

Esperado: `✓ Contacts seeded: 52 instituciones`

- [ ] **Step 4: Verificar en DB**

```bash
npx prisma studio
```

Abrir `http://localhost:5555`, navegar a tabla `Contact`. Debe mostrar los registros.

- [ ] **Step 5: Commit**

```bash
git add prisma/seed.ts
git commit -m "feat: seed hospital contacts from AMM directory"
```

---

## Task 3: UI Primitives

**Files:**
- Create: `src/components/ui/icon.tsx`
- Create: `src/components/ui/button.tsx`
- Create: `src/components/ui/chip.tsx`
- Create: `src/components/ui/modal.tsx`

- [ ] **Step 1: Crear `src/components/ui/icon.tsx`**

```tsx
interface IconProps {
  name: string
  size?: number
  className?: string
}

export function Icon({ name, size = 16, className = '' }: IconProps) {
  const s = size
  const stroke = 'currentColor'
  const paths: Record<string, React.ReactNode> = {
    dashboard:   <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></g>,
    contacts:    <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="7" r="2.5"/><path d="M15 14c2.5 0 5 1.6 5 4"/></g>,
    pipeline:    <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="4" height="16" rx="1"/><rect x="10" y="4" width="4" height="10" rx="1"/><rect x="17" y="4" width="4" height="13" rx="1"/></g>,
    projects:    <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z"/><path d="M3 11h18"/></g>,
    surveys:     <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></g>,
    bars:        <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round"><path d="M4 18v-7M10 18v-12M16 18v-9M22 18v-5"/></g>,
    logout:      <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 8 6 12l4 4M6 12h12"/></g>,
    menu:        <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></g>,
    plus:        <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round"><path d="M12 5v14M5 12h14"/></g>,
    x:           <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round"><path d="m6 6 12 12M18 6 6 18"/></g>,
    search:      <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></g>,
    chevron:     <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="m9 6 6 6-6 6"/></g>,
    chevronDown: <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></g>,
    phone:       <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 4h3l2 5-2.5 1.5a11 11 0 0 0 6 6L15 14l5 2v3a2 2 0 0 1-2 2A15 15 0 0 1 3 6a2 2 0 0 1 2-2z"/></g>,
    mail:        <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></g>,
    calendar:    <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 9h18M8 3v4M16 3v4"/></g>,
    edit:        <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3z"/></g>,
    check:       <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 5 5 9-11"/></g>,
    note:        <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h12l4 4v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z"/><path d="M16 4v4h4M7 13h10M7 17h7"/></g>,
    visit:       <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s7-7 7-13a7 7 0 1 0-14 0c0 6 7 13 7 13z"/><circle cx="12" cy="9" r="2.5"/></g>,
    contracts:   <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><polyline points="14,3 14,8 19,8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="12" y2="17"/></g>,
  }
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" className={className}>
      {paths[name] ?? null}
    </svg>
  )
}
```

- [ ] **Step 2: Crear `src/components/ui/button.tsx`**

```tsx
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
  const base = 'inline-flex items-center gap-1.5 rounded-lg font-medium transition-colors focus-ring disabled:opacity-40 disabled:cursor-not-allowed'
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
```

- [ ] **Step 3: Crear `src/components/ui/chip.tsx`**

```tsx
interface ChipProps {
  children: React.ReactNode
  color?: string
  className?: string
}

export function Chip({ children, color = '#8888AA', className = '' }: ChipProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium ${className}`}
      style={{
        color,
        background: color + '18',
        border: `0.5px solid ${color}40`,
      }}
    >
      {children}
    </span>
  )
}

export const URGENCY_COLORS: Record<string, string> = {
  'urgente':       '#EF4444',
  'calificado':    '#3B82F6',
  'sin calificar': '#8888AA',
  'no interesado': '#6b7280',
}
```

- [ ] **Step 4: Crear `src/components/ui/modal.tsx`**

```tsx
'use client'
import { useEffect } from 'react'
import { Icon } from './icon'

interface ModalProps {
  open: boolean
  onClose: () => void
  title: string
  children: React.ReactNode
  width?: string
}

export function Modal({ open, onClose, title, children, width = 'max-w-lg' }: ModalProps) {
  useEffect(() => {
    if (open) document.body.style.overflow = 'hidden'
    else document.body.style.overflow = ''
    return () => { document.body.style.overflow = '' }
  }, [open])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(5,5,12,0.7)' }}
      onClick={onClose}>
      <div className={`w-full ${width} bg-panel border border-border/30 rounded-xl shadow-2xl`}
        onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-border/30">
          <h2 className="text-[14px] font-semibold">{title}</h2>
          <button onClick={onClose} className="text-muted hover:text-ink icon-btn">
            <Icon name="x" size={16} />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  )
}
```

- [ ] **Step 5: Commit**

```bash
git add src/components/
git commit -m "feat: add UI primitives (Icon, Button, Chip, Modal)"
```

---

## Task 4: Login Page + Server Actions

**Files:**
- Create: `src/app/login/actions.ts`
- Create: `src/app/login/login-form.tsx`
- Create: `src/app/login/page.tsx`

- [ ] **Step 1: Crear `src/app/login/actions.ts`**

```typescript
'use server'

import bcrypt from 'bcrypt'
import { redirect } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { createSession, deleteSession } from '@/lib/auth'

export async function login(
  formData: FormData
): Promise<{ error: string } | never> {
  const email = String(formData.get('email') ?? '').trim()
  const password = String(formData.get('password') ?? '')

  if (!email || !password) {
    return { error: 'Completa todos los campos' }
  }

  const user = await prisma.user.findUnique({ where: { email } })
  if (!user) {
    return { error: 'Correo o contraseña incorrectos' }
  }

  const valid = await bcrypt.compare(password, user.password)
  if (!valid) {
    return { error: 'Correo o contraseña incorrectos' }
  }

  await createSession(user.id, user.email)
  redirect('/dashboard')
}

export async function logout() {
  await deleteSession()
  redirect('/login')
}
```

- [ ] **Step 2: Crear `src/app/login/login-form.tsx`**

```tsx
'use client'

import { useState } from 'react'
import { login } from './actions'
import { Icon } from '@/components/ui/icon'

export function LoginForm() {
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError('')
    const result = await login(new FormData(e.currentTarget))
    if (result?.error) {
      setError(result.error)
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}
      className="w-full max-w-[360px] bg-panel border border-border/30 rounded-xl p-8 space-y-5">

      {/* Logo */}
      <div className="flex items-center gap-3 mb-2">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-sm"
          style={{ background: 'linear-gradient(135deg,#7C3AED 0%,#370850 100%)' }}>G</div>
        <div>
          <div className="text-[14px] font-semibold">Gestum CRM</div>
          <div className="text-[10px] text-muted uppercase tracking-wider">Equipos médicos · MX</div>
        </div>
      </div>

      {/* Fields */}
      <div className="space-y-1">
        <label className="text-[11px] text-muted">Correo electrónico</label>
        <input name="email" type="email" required autoComplete="email"
          className="w-full bg-card border border-border/50 rounded-lg px-3 py-2 text-[13px] text-ink
            focus:outline-none focus:border-purple2/60 placeholder:text-muted/50" />
      </div>

      <div className="space-y-1">
        <label className="text-[11px] text-muted">Contraseña</label>
        <input name="password" type="password" required autoComplete="current-password"
          className="w-full bg-card border border-border/50 rounded-lg px-3 py-2 text-[13px] text-ink
            focus:outline-none focus:border-purple2/60 placeholder:text-muted/50" />
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-2 bg-[#2a1a1a] border border-[#EF4444]/30 rounded-lg px-3 py-2">
          <Icon name="alert" size={14} className="text-[#EF4444] shrink-0" />
          <span className="text-[12px] text-[#EF4444]">{error}</span>
        </div>
      )}

      <button type="submit" disabled={loading}
        className="w-full bg-purple2 hover:bg-[#8B4DF2] text-white rounded-lg py-2.5 text-[13px]
          font-semibold transition-colors disabled:opacity-60">
        {loading ? 'Iniciando sesión...' : 'Iniciar sesión'}
      </button>
    </form>
  )
}
```

- [ ] **Step 3: Crear `src/app/login/page.tsx`**

```tsx
import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth'
import { LoginForm } from './login-form'

export default async function LoginPage() {
  const session = await getSession()
  if (session) redirect('/dashboard')

  return (
    <div className="min-h-screen bg-app flex items-center justify-center p-4">
      <LoginForm />
    </div>
  )
}
```

- [ ] **Step 4: Verificar login**

Con el dev server corriendo (`npm run dev`), ir a `http://localhost:3000/login`.

Prueba 1 — credenciales incorrectas:
- Email: `wrong@test.com`, Contraseña: `wrong`
- Esperado: mensaje "Correo o contraseña incorrectos" aparece inline

Prueba 2 — credenciales correctas (del seed):
- Email: `admin@encuestas.com`, Contraseña: `admin1234`
- Esperado: redirige a `/dashboard` (que aún no existe → 404 está bien por ahora)

- [ ] **Step 5: Commit**

```bash
git add src/app/login/
git commit -m "feat: add login page with JWT auth"
```

---

## Task 5: CRM Shell + Layout + Páginas Placeholder

**Files:**
- Create: `src/components/shell.tsx`
- Create: `src/app/(crm)/layout.tsx`
- Create: `src/app/(crm)/dashboard/page.tsx`
- Create: `src/app/(crm)/pipeline/page.tsx`
- Create: `src/app/(crm)/projects/page.tsx`
- Create: `src/app/(crm)/surveys/page.tsx`
- Create: `src/app/(crm)/reports/page.tsx`
- Modify: `src/app/page.tsx`

- [ ] **Step 1: Crear `src/components/shell.tsx`**

```tsx
'use client'

import { usePathname, useRouter } from 'next/navigation'
import { logout } from '@/app/login/actions'
import { Icon } from '@/components/ui/icon'
import type { SessionPayload } from '@/lib/auth'

const NAV = [
  { href: '/dashboard', label: 'Dashboard',  icon: 'dashboard' },
  { href: '/contacts',  label: 'Contactos',  icon: 'contacts'  },
  { href: '/pipeline',  label: 'Pipeline',   icon: 'pipeline'  },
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
      <aside className="w-[240px] shrink-0 bg-panel flex flex-col hairline-r">
        {/* Header */}
        <div className="px-5 py-4 hairline-b flex items-center gap-2.5">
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
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-[12.5px] font-medium nav-item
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
        <div className="px-3.5 py-2.5 hairline-t flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-full bg-green2 flex items-center justify-center
            text-white text-[10px] font-semibold shrink-0">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[11.5px] font-medium truncate">{userName ?? session.email}</div>
            <div className="text-[9.5px] text-muted truncate">{session.email}</div>
          </div>
          <form action={logout}>
            <button type="submit" className="text-muted hover:text-ink icon-btn" title="Cerrar sesión">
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
```

- [ ] **Step 2: Crear `src/app/(crm)/layout.tsx`**

```tsx
import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { Shell } from '@/components/shell'

export default async function CRMLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await getSession()
  if (!session) redirect('/login')

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { name: true },
  })

  return (
    <Shell session={session} userName={user?.name ?? null}>
      {children}
    </Shell>
  )
}
```

- [ ] **Step 3: Crear páginas placeholder**

`src/app/(crm)/dashboard/page.tsx`:
```tsx
export default function DashboardPage() {
  return (
    <div className="flex items-center justify-center h-full min-h-[400px]">
      <p className="text-muted text-sm">Dashboard — próximamente</p>
    </div>
  )
}
```

`src/app/(crm)/pipeline/page.tsx`:
```tsx
export default function PipelinePage() {
  return (
    <div className="flex items-center justify-center h-full min-h-[400px]">
      <p className="text-muted text-sm">Pipeline — próximamente</p>
    </div>
  )
}
```

`src/app/(crm)/projects/page.tsx`:
```tsx
export default function ProjectsPage() {
  return (
    <div className="flex items-center justify-center h-full min-h-[400px]">
      <p className="text-muted text-sm">Proyectos — próximamente</p>
    </div>
  )
}
```

`src/app/(crm)/surveys/page.tsx`:
```tsx
export default function SurveysPage() {
  return (
    <div className="flex items-center justify-center h-full min-h-[400px]">
      <p className="text-muted text-sm">Encuestas — próximamente</p>
    </div>
  )
}
```

`src/app/(crm)/reports/page.tsx`:
```tsx
export default function ReportsPage() {
  return (
    <div className="flex items-center justify-center h-full min-h-[400px]">
      <p className="text-muted text-sm">Reportes — próximamente</p>
    </div>
  )
}
```

- [ ] **Step 4: Actualizar `src/app/page.tsx`**

```tsx
import { redirect } from 'next/navigation'

export default function RootPage() {
  redirect('/dashboard')
}
```

- [ ] **Step 5: Verificar flujo completo**

Reiniciar dev server: `npm run dev`

Flujo a verificar:
1. `http://localhost:3000` → redirige a `/dashboard`
2. `/dashboard` → redirige a `/login` (no hay sesión)
3. Login con `admin@encuestas.com` / `admin1234` → redirige a `/dashboard`
4. Dashboard muestra el sidebar con los 6 items de nav
5. Clic en "Pipeline" → muestra "Pipeline — próximamente"
6. Clic en logout → redirige a `/login`

- [ ] **Step 6: Commit**

```bash
git add src/
git commit -m "feat: add CRM shell, layout, auth flow, placeholder pages"
```

---

## Task 6: Contacts List Page

**Files:**
- Create: `src/app/(crm)/contacts/contacts-client.tsx`
- Create: `src/app/(crm)/contacts/page.tsx`

- [ ] **Step 1: Crear `src/app/(crm)/contacts/contacts-client.tsx`**

```tsx
'use client'

import { useState, useMemo } from 'react'
import Link from 'next/link'
import { Icon } from '@/components/ui/icon'
import { Chip, URGENCY_COLORS } from '@/components/ui/chip'

type ContactRow = {
  id: string
  institution: string
  type: string
  city: string
  phone: string
  urgency: string
  lastContact: Date | null
}

const CITIES = [
  'Apodaca', 'Cadereyta Jiménez', 'García', 'General Escobedo',
  'Guadalupe', 'Juárez', 'Monterrey', 'San Nicolás de los Garza',
  'San Pedro Garza García', 'Santa Catarina', 'Santiago',
]

const TYPES = ['Hospital privado', 'Clínica', 'Consultorio']

function formatDate(d: Date | null): string {
  if (!d) return '—'
  const now = new Date()
  const diff = Math.floor((now.getTime() - new Date(d).getTime()) / 86400000)
  if (diff === 0) return 'hoy'
  if (diff === 1) return 'ayer'
  if (diff < 7) return `hace ${diff} días`
  return new Date(d).toLocaleDateString('es-MX', { day: '2-digit', month: 'short' })
}

export function ContactsClient({
  contacts,
  onAdd,
}: {
  contacts: ContactRow[]
  onAdd: () => void
}) {
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [cityFilter, setCityFilter] = useState('')

  const filtered = useMemo(() => {
    return contacts.filter(c => {
      if (typeFilter && c.type !== typeFilter) return false
      if (cityFilter && c.city !== cityFilter) return false
      if (search && !c.institution.toLowerCase().includes(search.toLowerCase())) return false
      return true
    })
  }, [contacts, typeFilter, cityFilter, search])

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-6 py-4 hairline-b flex items-center justify-between">
        <div>
          <h1 className="text-[16px] font-semibold">Contactos</h1>
          <p className="text-[11px] text-muted mt-0.5">{filtered.length} de {contacts.length} instituciones</p>
        </div>
        <button onClick={onAdd}
          className="flex items-center gap-1.5 bg-purple2 hover:bg-[#8B4DF2] text-white
            rounded-lg px-3 py-1.5 text-[12.5px] font-semibold transition-colors">
          <Icon name="plus" size={14} />
          Agregar
        </button>
      </div>

      {/* Filters */}
      <div className="px-6 py-2.5 hairline-b flex items-center gap-2 flex-wrap">
        <div className="relative">
          <Icon name="search" size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Buscar institución..."
            className="pl-7 pr-3 py-1.5 bg-card border border-border/50 rounded-lg text-[12px]
              text-ink placeholder:text-muted/60 focus:outline-none focus:border-purple2/50 w-52"
          />
        </div>

        <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)}
          className="bg-card border border-border/50 rounded-lg px-2.5 py-1.5 text-[12px]
            text-muted focus:outline-none focus:border-purple2/50">
          <option value="">Todos los tipos</option>
          {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
        </select>

        <select value={cityFilter} onChange={e => setCityFilter(e.target.value)}
          className="bg-card border border-border/50 rounded-lg px-2.5 py-1.5 text-[12px]
            text-muted focus:outline-none focus:border-purple2/50">
          <option value="">Todas las ciudades</option>
          {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>

        {(typeFilter || cityFilter || search) && (
          <button onClick={() => { setTypeFilter(''); setCityFilter(''); setSearch('') }}
            className="text-[11px] text-muted hover:text-ink flex items-center gap-1">
            <Icon name="x" size={12} /> Limpiar
          </button>
        )}
      </div>

      {/* Table */}
      <div className="flex-1 overflow-y-auto">
        {/* Header row */}
        <div className="grid grid-cols-[2fr_1fr_1fr_120px_80px] px-6 py-2 hairline-b
          text-[10px] text-muted uppercase tracking-wider">
          <div>Institución</div>
          <div>Ciudad</div>
          <div>Urgencia</div>
          <div>Último contacto</div>
          <div></div>
        </div>

        {filtered.length === 0 && (
          <div className="flex items-center justify-center py-20 text-muted text-sm">
            Sin resultados para los filtros actuales
          </div>
        )}

        {filtered.map(c => (
          <div key={c.id}
            className="grid grid-cols-[2fr_1fr_1fr_120px_80px] px-6 py-3 hairline-b
              row-hover hover:bg-[#12121F] items-center">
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
            <div>
              <Link href={`/contacts/${c.id}`}
                className="text-[11.5px] text-purple2 hover:text-[#8B4DF2] font-medium">
                Ver →
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Crear `src/app/(crm)/contacts/page.tsx`**

```tsx
import { prisma } from '@/lib/prisma'
import { ContactsClient } from './contacts-client'
import { AddContactModal } from './add-contact-modal'

export default async function ContactsPage() {
  const contacts = await prisma.contact.findMany({
    orderBy: { institution: 'asc' },
    select: {
      id: true,
      institution: true,
      type: true,
      city: true,
      phone: true,
      urgency: true,
      lastContact: true,
    },
  })

  return <ContactsPageClient contacts={contacts} />
}

// Wrapper Client Component para manejar el estado del modal
function ContactsPageClient({ contacts }: { contacts: any[] }) {
  'use client'
  const [modalOpen, setModalOpen] = require('react').useState(false)
  return (
    <>
      <ContactsClient contacts={contacts} onAdd={() => setModalOpen(true)} />
      <AddContactModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </>
  )
}
```

**Nota:** El wrapper `ContactsPageClient` con `require('react')` no es idiomatic. Reemplazar con el patrón correcto en el Step 3.

- [ ] **Step 3: Corregir page.tsx — separar wrapper en archivo propio**

Reemplazar el contenido de `src/app/(crm)/contacts/page.tsx` con:

```tsx
import { prisma } from '@/lib/prisma'
import { ContactsPageWrapper } from './contacts-page-wrapper'

export default async function ContactsPage() {
  const contacts = await prisma.contact.findMany({
    orderBy: { institution: 'asc' },
    select: {
      id: true,
      institution: true,
      type: true,
      city: true,
      phone: true,
      urgency: true,
      lastContact: true,
    },
  })

  return <ContactsPageWrapper contacts={contacts} />
}
```

Crear `src/app/(crm)/contacts/contacts-page-wrapper.tsx`:

```tsx
'use client'

import { useState } from 'react'
import { ContactsClient } from './contacts-client'
import { AddContactModal } from './add-contact-modal'

type ContactRow = {
  id: string
  institution: string
  type: string
  city: string
  phone: string
  urgency: string
  lastContact: Date | null
}

export function ContactsPageWrapper({ contacts }: { contacts: ContactRow[] }) {
  const [modalOpen, setModalOpen] = useState(false)

  return (
    <>
      <ContactsClient contacts={contacts} onAdd={() => setModalOpen(true)} />
      <AddContactModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </>
  )
}
```

- [ ] **Step 4: Verificar**

Con el dev server corriendo, loguearse y navegar a `/contacts`.

Esperado:
- Lista de hospitales con columnas Institución, Ciudad, Urgencia, Último contacto
- Filtro de búsqueda funciona al escribir
- Filtros de tipo y ciudad funcionan
- Botón "+ Agregar" abre modal (aún vacío — se completa en Task 7)

- [ ] **Step 5: Commit**

```bash
git add src/app/'(crm)'/contacts/
git commit -m "feat: add contacts list page with filters"
```

---

## Task 7: Add Contact Modal + Server Action

**Files:**
- Create: `src/app/(crm)/contacts/actions.ts`
- Create: `src/app/(crm)/contacts/add-contact-modal.tsx`

- [ ] **Step 1: Crear `src/app/(crm)/contacts/actions.ts`**

```typescript
'use server'

import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/prisma'

export async function createContact(formData: FormData) {
  const institution = String(formData.get('institution') ?? '').trim()
  const type = String(formData.get('type') ?? '').trim()
  const city = String(formData.get('city') ?? '').trim()

  if (!institution || !type || !city) {
    return { error: 'Institución, tipo y ciudad son requeridos' }
  }

  await prisma.contact.create({
    data: {
      institution,
      type,
      city,
      phone: String(formData.get('phone') ?? ''),
      email: String(formData.get('email') ?? ''),
      address: String(formData.get('address') ?? ''),
      urgency: String(formData.get('urgency') ?? 'sin calificar'),
    },
  })

  revalidatePath('/contacts')
  return { success: true }
}

export async function updateContact(id: string, formData: FormData) {
  await prisma.contact.update({
    where: { id },
    data: {
      institution: String(formData.get('institution') ?? '').trim(),
      type: String(formData.get('type') ?? '').trim(),
      city: String(formData.get('city') ?? '').trim(),
      phone: String(formData.get('phone') ?? ''),
      email: String(formData.get('email') ?? ''),
      address: String(formData.get('address') ?? ''),
      contactName: String(formData.get('contactName') ?? ''),
      contactTitle: String(formData.get('contactTitle') ?? ''),
      urgency: String(formData.get('urgency') ?? 'sin calificar'),
    },
  })

  revalidatePath('/contacts')
  revalidatePath(`/contacts/${id}`)
  return { success: true }
}
```

- [ ] **Step 2: Crear `src/app/(crm)/contacts/add-contact-modal.tsx`**

```tsx
'use client'

import { useState } from 'react'
import { Modal } from '@/components/ui/modal'
import { createContact } from './actions'

const TYPES = ['Hospital privado', 'Clínica', 'Consultorio']
const CITIES = [
  'Apodaca', 'Cadereyta Jiménez', 'García', 'General Escobedo',
  'Guadalupe', 'Juárez', 'Monterrey', 'San Nicolás de los Garza',
  'San Pedro Garza García', 'Santa Catarina', 'Santiago',
]

export function AddContactModal({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    setError('')

    const result = await createContact(new FormData(e.currentTarget))

    if (result?.error) {
      setError(result.error)
      setLoading(false)
    } else {
      onClose()
      setLoading(false)
    }
  }

  const inputClass = `w-full bg-card border border-border/50 rounded-lg px-3 py-2 text-[12.5px]
    text-ink focus:outline-none focus:border-purple2/50 placeholder:text-muted/50`

  return (
    <Modal open={open} onClose={onClose} title="Agregar institución">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="text-[11px] text-muted block mb-1">Institución *</label>
          <input name="institution" required placeholder="Nombre de la institución"
            className={inputClass} />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-[11px] text-muted block mb-1">Tipo *</label>
            <select name="type" required className={inputClass}>
              <option value="">Seleccionar...</option>
              {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[11px] text-muted block mb-1">Ciudad *</label>
            <select name="city" required className={inputClass}>
              <option value="">Seleccionar...</option>
              {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-[11px] text-muted block mb-1">Teléfono</label>
            <input name="phone" placeholder="+52 81 ..." className={inputClass} />
          </div>
          <div>
            <label className="text-[11px] text-muted block mb-1">Email</label>
            <input name="email" type="email" placeholder="contacto@..." className={inputClass} />
          </div>
        </div>

        <div>
          <label className="text-[11px] text-muted block mb-1">Dirección</label>
          <input name="address" placeholder="Calle, Col., Ciudad, CP" className={inputClass} />
        </div>

        <div>
          <label className="text-[11px] text-muted block mb-1">Urgencia</label>
          <select name="urgency" className={inputClass}>
            <option value="sin calificar">Sin calificar</option>
            <option value="calificado">Calificado</option>
            <option value="urgente">Urgente</option>
            <option value="no interesado">No interesado</option>
          </select>
        </div>

        {error && (
          <p className="text-[12px] text-[#EF4444]">{error}</p>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose}
            className="px-4 py-2 text-[12.5px] text-muted hover:text-ink transition-colors">
            Cancelar
          </button>
          <button type="submit" disabled={loading}
            className="px-4 py-2 bg-purple2 hover:bg-[#8B4DF2] text-white rounded-lg
              text-[12.5px] font-semibold transition-colors disabled:opacity-60">
            {loading ? 'Guardando...' : 'Agregar'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
```

- [ ] **Step 3: Verificar**

En `/contacts`, clic en "+ Agregar":
1. Modal abre con campos Institution, Tipo, Ciudad, Teléfono, Email, Dirección, Urgencia
2. Intentar enviar sin institución → error "Institución, tipo y ciudad son requeridos"
3. Llenar campos y enviar → modal cierra, nuevo contacto aparece en la lista

- [ ] **Step 4: Commit**

```bash
git add src/app/'(crm)'/contacts/
git commit -m "feat: add create contact modal and server action"
```

---

## Task 8: Contact Detail Page

**Files:**
- Create: `src/app/(crm)/contacts/[id]/contact-detail-client.tsx`
- Create: `src/app/(crm)/contacts/[id]/page.tsx`

- [ ] **Step 1: Crear `src/app/(crm)/contacts/[id]/contact-detail-client.tsx`**

```tsx
'use client'

import { useState } from 'react'
import { Modal } from '@/components/ui/modal'
import { Chip, URGENCY_COLORS } from '@/components/ui/chip'
import { Icon } from '@/components/ui/icon'
import { updateContact } from '../actions'

type Contact = {
  id: string
  institution: string
  type: string
  city: string
  phone: string
  email: string
  address: string
  contactName: string
  contactTitle: string
  urgency: string
  nivelAtencion: string
  lastContact: Date | null
  firstContact: Date | null
  deals: { id: string; stage: string; amount: number }[]
  activities: { id: string; type: string; date: Date; notes: string }[]
}

const TYPES = ['Hospital privado', 'Clínica', 'Consultorio']
const CITIES = [
  'Apodaca', 'Cadereyta Jiménez', 'García', 'General Escobedo',
  'Guadalupe', 'Juárez', 'Monterrey', 'San Nicolás de los Garza',
  'San Pedro Garza García', 'Santa Catarina', 'Santiago',
]

const ACTIVITY_ICONS: Record<string, string> = {
  call: 'phone', email: 'mail', visit: 'visit', note: 'note',
}

function fmtDate(d: Date | null): string {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' })
}

export function ContactDetailClient({ contact: initial }: { contact: Contact }) {
  const [contact, setContact] = useState(initial)
  const [editOpen, setEditOpen] = useState(false)
  const [saving, setSaving] = useState(false)

  async function handleEdit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSaving(true)
    await updateContact(contact.id, new FormData(e.currentTarget))
    setSaving(false)
    setEditOpen(false)
  }

  const inputClass = `w-full bg-card border border-border/50 rounded-lg px-3 py-2 text-[12.5px]
    text-ink focus:outline-none focus:border-purple2/50`

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-[18px] font-semibold leading-tight">{contact.institution}</h1>
          <div className="flex items-center gap-2 mt-1.5">
            <span className="text-[12px] text-muted">{contact.type} · {contact.city}</span>
            <Chip color={URGENCY_COLORS[contact.urgency] ?? '#8888AA'}>
              {contact.urgency}
            </Chip>
          </div>
        </div>
        <button onClick={() => setEditOpen(true)}
          className="flex items-center gap-1.5 text-[12.5px] text-muted hover:text-ink
            border border-border/50 rounded-lg px-3 py-1.5 transition-colors">
          <Icon name="edit" size={13} /> Editar
        </button>
      </div>

      {/* Info grid */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-panel border border-border/30 rounded-xl p-4 space-y-3">
          <h3 className="text-[11px] text-muted uppercase tracking-wider">Datos de contacto</h3>
          {contact.phone && (
            <div className="flex items-center gap-2 text-[12.5px]">
              <Icon name="phone" size={13} className="text-muted shrink-0" />
              {contact.phone}
            </div>
          )}
          {contact.email && (
            <div className="flex items-center gap-2 text-[12.5px]">
              <Icon name="mail" size={13} className="text-muted shrink-0" />
              {contact.email}
            </div>
          )}
          {contact.address && (
            <p className="text-[12px] text-muted">{contact.address}</p>
          )}
          {contact.contactName && (
            <div className="pt-2 border-t border-border/30">
              <div className="text-[12.5px] font-medium">{contact.contactName}</div>
              {contact.contactTitle && (
                <div className="text-[11px] text-muted">{contact.contactTitle}</div>
              )}
            </div>
          )}
        </div>

        <div className="bg-panel border border-border/30 rounded-xl p-4 space-y-3">
          <h3 className="text-[11px] text-muted uppercase tracking-wider">Historial</h3>
          <div className="flex items-center gap-2 text-[12px]">
            <Icon name="calendar" size={13} className="text-muted" />
            <span className="text-muted">Primer contacto:</span>
            <span>{fmtDate(contact.firstContact)}</span>
          </div>
          <div className="flex items-center gap-2 text-[12px]">
            <Icon name="calendar" size={13} className="text-muted" />
            <span className="text-muted">Último contacto:</span>
            <span>{fmtDate(contact.lastContact)}</span>
          </div>
          <div className="flex items-center gap-2 text-[12px]">
            <span className="text-muted">Deals activos:</span>
            <span className="font-medium">{contact.deals.length}</span>
          </div>
        </div>
      </div>

      {/* Activities */}
      <div className="bg-panel border border-border/30 rounded-xl p-4">
        <h3 className="text-[11px] text-muted uppercase tracking-wider mb-3">Actividades</h3>
        {contact.activities.length === 0 ? (
          <p className="text-[12px] text-muted">Sin actividades registradas</p>
        ) : (
          <div className="space-y-2">
            {contact.activities.map(a => (
              <div key={a.id} className="flex items-start gap-3 py-2 border-b border-border/20 last:border-0">
                <Icon name={ACTIVITY_ICONS[a.type] ?? 'note'} size={14} className="text-muted shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <div className="text-[12px] font-medium capitalize">{a.type}</div>
                  {a.notes && <div className="text-[11.5px] text-muted mt-0.5">{a.notes}</div>}
                </div>
                <div className="text-[10.5px] text-muted shrink-0">{fmtDate(a.date)}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Edit modal */}
      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Editar institución">
        <form onSubmit={handleEdit} className="space-y-4">
          <div>
            <label className="text-[11px] text-muted block mb-1">Institución *</label>
            <input name="institution" required defaultValue={contact.institution} className={inputClass} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] text-muted block mb-1">Tipo *</label>
              <select name="type" required defaultValue={contact.type} className={inputClass}>
                {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="text-[11px] text-muted block mb-1">Ciudad *</label>
              <select name="city" required defaultValue={contact.city} className={inputClass}>
                {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] text-muted block mb-1">Teléfono</label>
              <input name="phone" defaultValue={contact.phone} className={inputClass} />
            </div>
            <div>
              <label className="text-[11px] text-muted block mb-1">Email</label>
              <input name="email" defaultValue={contact.email} className={inputClass} />
            </div>
          </div>
          <div>
            <label className="text-[11px] text-muted block mb-1">Nombre del contacto</label>
            <input name="contactName" defaultValue={contact.contactName} className={inputClass} />
          </div>
          <div>
            <label className="text-[11px] text-muted block mb-1">Cargo</label>
            <input name="contactTitle" defaultValue={contact.contactTitle} className={inputClass} />
          </div>
          <div>
            <label className="text-[11px] text-muted block mb-1">Urgencia</label>
            <select name="urgency" defaultValue={contact.urgency} className={inputClass}>
              <option value="sin calificar">Sin calificar</option>
              <option value="calificado">Calificado</option>
              <option value="urgente">Urgente</option>
              <option value="no interesado">No interesado</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setEditOpen(false)}
              className="px-4 py-2 text-[12.5px] text-muted hover:text-ink">
              Cancelar
            </button>
            <button type="submit" disabled={saving}
              className="px-4 py-2 bg-purple2 hover:bg-[#8B4DF2] text-white rounded-lg
                text-[12.5px] font-semibold disabled:opacity-60">
              {saving ? 'Guardando...' : 'Guardar'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
```

- [ ] **Step 2: Crear `src/app/(crm)/contacts/[id]/page.tsx`**

```tsx
import { notFound } from 'next/navigation'
import { prisma } from '@/lib/prisma'
import { ContactDetailClient } from './contact-detail-client'

export default async function ContactDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  const contact = await prisma.contact.findUnique({
    where: { id },
    include: {
      deals: {
        select: { id: true, stage: true, amount: true },
        orderBy: { createdAt: 'desc' },
      },
      activities: {
        select: { id: true, type: true, date: true, notes: true },
        orderBy: { date: 'desc' },
      },
    },
  })

  if (!contact) notFound()

  return <ContactDetailClient contact={contact} />
}
```

- [ ] **Step 3: Verificar**

En `/contacts`, clic en "Ver →" de cualquier hospital.

Esperado:
- Página de detalle carga con nombre, tipo, ciudad, teléfono, dirección
- Sección "Actividades" muestra "Sin actividades registradas"
- Botón "Editar" abre modal con campos prellenados
- Guardar edición actualiza los datos y cierra el modal

- [ ] **Step 4: Commit**

```bash
git add src/app/'(crm)'/contacts/
git commit -m "feat: add contact detail page with edit modal"
```

---

## Task 9: Verificación End-to-End

- [ ] **Step 1: Build de producción**

```bash
npm run build
```

Esperado: sin errores de TypeScript, sin errores de ESLint.

- [ ] **Step 2: Verificar flujo completo**

Usando `npm run dev`:

1. `http://localhost:3000` → `/login`
2. Login con `admin@encuestas.com` / `admin1234` → `/dashboard`
3. Sidebar muestra: Dashboard, Contactos, Pipeline, Proyectos, Encuestas, Reportes
4. Clic en "Contactos" → lista de ~52 hospitales
5. Buscar "CHRISTUS" → filtra correctamente
6. Filtrar por ciudad "Monterrey" → muestra solo Monterrey
7. Clic "Agregar" → modal abre, llenar y guardar → aparece en lista
8. Clic "Ver →" en un hospital → página de detalle
9. Clic "Editar" → cambiar urgencia → guardar → se actualiza
10. Clic logout → regresa a `/login`

- [ ] **Step 3: Commit final**

```bash
git add .
git commit -m "feat: CRM Foundation Phase 1 complete — auth, shell, contacts"
```

---

## Notas

- `params` en Next.js 15 es `Promise<{ id: string }>` — siempre usar `await params`
- Los archivos `src/*.jsx` del prototipo no se tocan — siguen como referencia
- El seed existente (usuarios + encuestas) no se modifica, solo se agrega `seedContacts()`
- Las páginas placeholder (Dashboard, Pipeline, etc.) se migran en Fase 2
