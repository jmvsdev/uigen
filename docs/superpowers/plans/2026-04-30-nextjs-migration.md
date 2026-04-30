# Next.js Migration — CRM Gestum

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Convertir el prototipo browser-based en un proyecto Next.js 15 funcional con npm, manteniendo los archivos backend ya existentes (`src/lib/`, `src/middleware.ts`, `prisma/`).

**Architecture:** Next.js 15 App Router (`src/app/`) como capa de presentación y API. Los archivos `src/*.jsx` existentes son prototipos de referencia — no se migran en este plan, permanecen intactos. El backend (`src/lib/auth.ts`, `src/lib/prisma.ts`, `middleware.ts`) ya está escrito y solo necesita que sus dependencias sean instaladas.

**Tech Stack:** Next.js 15, React 18, TypeScript 5, Tailwind CSS v4, Prisma 6, jose (JWT), Vitest, SQLite

---

## Estructura de archivos

```
src/
  app/              ← NUEVO: App Router de Next.js
    layout.tsx      ← NUEVO: root layout con fuentes y globals.css
    page.tsx        ← NUEVO: página de inicio (placeholder)
    globals.css     ← NUEVO: Tailwind v4 + design tokens del HTML original
  lib/              ← YA EXISTE: backend (no tocar)
  middleware.ts     ← YA EXISTE: auth middleware (no tocar)
  *.jsx             ← YA EXISTE: prototipos browser (no tocar)
package.json        ← NUEVO: todas las dependencias
prisma/             ← YA EXISTE: schema + migraciones (no tocar)
```

---

## Task 1: Crear package.json

**Files:**
- Create: `package.json`

- [ ] **Step 1: Crear package.json**

```json
{
  "name": "crm-gestum",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "test": "vitest",
    "db:generate": "prisma generate",
    "db:migrate": "prisma migrate dev",
    "db:seed": "tsx prisma/seed.ts",
    "db:studio": "prisma studio"
  },
  "dependencies": {
    "next": "^15.3.1",
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "server-only": "^0.0.1",
    "jose": "^5.10.0",
    "@prisma/client": "^6.6.0",
    "class-variance-authority": "^0.7.1",
    "clsx": "^2.1.1",
    "lucide-react": "^0.503.0",
    "tailwind-merge": "^3.2.0"
  },
  "devDependencies": {
    "prisma": "^6.6.0",
    "typescript": "^5.8.3",
    "@types/node": "^22.0.0",
    "@types/react": "^18.3.20",
    "@types/react-dom": "^18.3.5",
    "tailwindcss": "^4.1.5",
    "@tailwindcss/postcss": "^4.1.5",
    "eslint": "^9.25.1",
    "eslint-config-next": "^15.3.1",
    "vitest": "^3.1.2",
    "@vitejs/plugin-react": "^4.4.1",
    "vite-tsconfig-paths": "^5.1.4",
    "jsdom": "^26.1.0",
    "@testing-library/react": "^16.3.0",
    "@testing-library/jest-dom": "^6.6.3",
    "@testing-library/user-event": "^14.6.1",
    "tsx": "^4.19.3"
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add package.json
git commit -m "chore: add package.json for Next.js 15 setup"
```

---

## Task 2: Instalar dependencias

**Files:**
- (genera) `node_modules/`, `package-lock.json`

- [ ] **Step 1: Instalar**

```bash
npm install
```

Esperado: instalación exitosa sin errores de peer dependencies.

- [ ] **Step 2: Verificar binarios clave**

```bash
npx next --version
npx prisma --version
```

Esperado: imprime versiones (Next.js 15.x, Prisma 6.x).

- [ ] **Step 3: Commit**

```bash
git add package-lock.json
git commit -m "chore: install npm dependencies"
```

---

## Task 3: Crear globals.css con Tailwind v4 y design tokens

**Files:**
- Create: `src/app/globals.css`

Los colores vienen exactamente del `<script>tailwind.config</script>` del archivo `CRM Gestum.html`.

- [ ] **Step 1: Crear `src/app/globals.css`**

```css
@import "tailwindcss";

@theme {
  --color-app:     #0D0D14;
  --color-panel:   #12121F;
  --color-card:    #1A1A2E;
  --color-border:  #2A2A45;
  --color-ink:     #E8E8F0;
  --color-muted:   #8888AA;
  --color-purple1: #370850;
  --color-purple2: #7C3AED;
  --color-green1:  #106335;
  --color-green2:  #10B981;
  --color-blue1:   #0072CE;
  --color-blue2:   #3B82F6;

  --font-sans: 'Inter', system-ui, sans-serif;
  --font-mono: 'JetBrains Mono', ui-monospace, monospace;
}

html, body, #__next {
  height: 100%;
}

body {
  background: #0D0D14;
  color: #E8E8F0;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}

.hairline   { border-width: 0.5px; border-style: solid; border-color: #2A2A45; }
.hairline-b { border-bottom-width: 0.5px; border-bottom-style: solid; border-bottom-color: #2A2A45; }
.hairline-t { border-top-width: 0.5px; border-top-style: solid; border-top-color: #2A2A45; }
.hairline-r { border-right-width: 0.5px; border-right-style: solid; border-right-color: #2A2A45; }
.hairline-l { border-left-width: 0.5px; border-left-style: solid; border-left-color: #2A2A45; }

::-webkit-scrollbar       { width: 10px; height: 10px; }
::-webkit-scrollbar-track { background: #0D0D14; }
::-webkit-scrollbar-thumb { background: #2A2A45; border-radius: 8px; border: 2px solid #0D0D14; }
::-webkit-scrollbar-thumb:hover { background: #3a3a5a; }

input, select, textarea { font-family: inherit; }
input::placeholder, textarea::placeholder { color: #6a6a88; }

.dragging  { opacity: 0.4; }
.drag-over { background: rgba(124, 58, 237, 0.06) !important; outline: 0.5px dashed #7C3AED; outline-offset: -1px; }

@keyframes fadein       { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }
@keyframes slidein-left { from { transform: translateX(-100%); } to { transform: translateX(0); } }
.fade-in      { animation: fadein 180ms ease-out; }
.slide-in-left { animation: slidein-left 220ms cubic-bezier(.2,.8,.2,1); }

.focus-ring:focus { outline: none; box-shadow: 0 0 0 2px rgba(124, 58, 237, 0.35); }

.card-hover { transition: transform 140ms ease-out, background-color 140ms ease-out, border-color 140ms ease-out, box-shadow 140ms ease-out; }
.card-hover:hover { transform: translateY(-1px); border-color: #3a3a5a !important; box-shadow: 0 2px 0 rgba(124,58,237,0.12); }

.nav-item { transition: background-color 120ms, color 120ms, padding-left 140ms ease-out; }
.nav-item:hover { padding-left: 14px; }

.icon-btn { transition: color 120ms, background-color 120ms, transform 120ms; }
.icon-btn:hover { transform: scale(1.08); }

@media print {
  @page { size: A4 landscape; margin: 15mm; }
  body { background: #fff !important; color: #000 !important; }
  .no-print { display: none !important; }
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/globals.css
git commit -m "feat: add globals.css with Tailwind v4 and design tokens"
```

---

## Task 4: Crear src/app/layout.tsx

**Files:**
- Create: `src/app/layout.tsx`

- [ ] **Step 1: Crear layout.tsx**

```tsx
import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: "CRM Gestum",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="bg-app text-ink antialiased">{children}</body>
    </html>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/layout.tsx
git commit -m "feat: add root layout with Google Fonts"
```

---

## Task 5: Crear src/app/page.tsx

**Files:**
- Create: `src/app/page.tsx`

- [ ] **Step 1: Crear page.tsx**

```tsx
export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center">
      <div className="text-center">
        <h1 className="text-2xl font-semibold text-ink mb-2">CRM Gestum</h1>
        <p className="text-muted text-sm">En construcción</p>
      </div>
    </main>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add src/app/page.tsx
git commit -m "feat: add home page placeholder"
```

---

## Task 6: Generar cliente Prisma

**Files:**
- (genera) `src/generated/prisma/`

El schema ya apunta al output correcto: `output = "../src/generated/prisma"`.

- [ ] **Step 1: Generar cliente**

```bash
npx prisma generate
```

Esperado: `✔ Generated Prisma Client ... to src/generated/prisma`.

- [ ] **Step 2: Verificar que el directorio existe**

```bash
ls src/generated/prisma/
```

Esperado: lista de archivos del cliente generado (`index.js`, `index.d.ts`, etc.).

- [ ] **Step 3: Commit**

```bash
git add src/generated/
git commit -m "chore: generate Prisma client"
```

---

## Task 7: Verificar que el servidor de desarrollo levanta

- [ ] **Step 1: Correr dev server**

```bash
npm run dev
```

Esperado en consola:
```
▲ Next.js 15.x.x
- Local: http://localhost:3000
✓ Starting...
✓ Ready in Xs
```

- [ ] **Step 2: Confirmar que http://localhost:3000 responde**

Abrir el navegador en `http://localhost:3000`. Debe mostrar la página con el texto "CRM Gestum — En construcción" sobre fondo oscuro (`#0D0D14`).

- [ ] **Step 3: Verificar que no hay errores de TypeScript**

```bash
npx tsc --noEmit
```

Esperado: sin output (sin errores).

- [ ] **Step 4: Commit final**

```bash
git add .
git commit -m "chore: verify Next.js dev server running"
```

---

## Notas importantes

- Los archivos `src/*.jsx` (app.jsx, contacts.jsx, etc.) son prototipos browser — permanecen intactos como referencia visual.
- `src/lib/auth.ts` usa `server-only` y `jose` — ambos ya incluidos en dependencies.
- `src/lib/prisma.ts` importa desde `@/generated/prisma` — ese path funciona porque `tsconfig.json` tiene `"@/*": ["./src/*"]`.
- Si `npm install` falla con error de peer deps, agregar `--legacy-peer-deps`.
