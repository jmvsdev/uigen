# CRM Gestum

CRM para Gestum Equipos Médicos — gestión de contactos, pipeline de ventas, contratos, proyectos y encuestas en campo.

## Stack

- **Frontend / Backend:** Next.js 15 (App Router + Server Actions)
- **Base de datos:** PostgreSQL 16 (vía Prisma ORM)
- **Autenticación:** JWT (jose) almacenado en cookie HttpOnly
- **Despliegue:** Docker Compose (postgres + next.js + nginx)

## Levantar en desarrollo

### Prerequisitos

- Node.js 20+
- PostgreSQL corriendo localmente (o Docker)

```bash
# 1. Instalar dependencias
npm install

# 2. Copiar variables de entorno
cp .env.example .env
# Editar .env con tu DATABASE_URL y JWT_SECRET

# 3. Aplicar schema y sembrar datos iniciales
npm run db:push
npm run db:seed

# 4. Iniciar el servidor de desarrollo
npm run dev
```

La app queda disponible en **http://localhost:3000**

### Credenciales por defecto

| Campo | Valor |
|-------|-------|
| Email | `admin@gestum.com.mx` |
| Contraseña | `Gestum2026!` |

> Cambia la contraseña desde **Perfil** en el primer inicio de sesión.

## Deploy con Docker en servidor Debian/Ubuntu

### 1. Instalar Docker

```bash
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER
# Cerrar y volver a abrir sesión SSH
```

### 2. Clonar el repositorio

```bash
git clone <url-del-repo> /opt/crm-gestum
cd /opt/crm-gestum
```

### 3. Configurar variables de entorno

```bash
cp .env.example .env
nano .env
```

Llenar con valores seguros:

```env
POSTGRES_DB=crm_gestum
POSTGRES_USER=crm
POSTGRES_PASSWORD=contraseña_muy_segura_aqui

JWT_SECRET=genera_con_openssl_rand_base64_48

CORS_ORIGIN=http://TU_IP_O_DOMINIO
```

Generar un JWT_SECRET seguro:
```bash
openssl rand -base64 48
```

### 4. Levantar todo

```bash
docker compose up -d --build
```

Esto inicia:
- `postgres` — base de datos
- `frontend` — Next.js (corre migraciones y seed automáticamente al arrancar)
- `backend` — Express API (compatible con la versión SPA)
- `nginx` — reverse proxy en puerto **80**

La app queda en **http://TU_IP** (puerto 80).

### 5. Verificar que todo esté corriendo

```bash
docker compose ps
docker compose logs frontend --tail=30
```

### 6. Crear usuario admin en producción

Si el seed no corrió automáticamente:

```bash
docker compose exec frontend npm run db:seed
```

## Gestión de usuarios

Solo los usuarios con rol **Administrador** pueden:
- Crear, editar y desactivar usuarios desde `/admin/users`
- Ver todos los contactos, deals y contratos (los Vendedores solo ven los suyos)

## Cambiar JWT_SECRET en producción

1. Editar `.env` con el nuevo secreto
2. Reiniciar el servicio:
   ```bash
   docker compose restart frontend
   ```
   Esto invalida todos los tokens activos — todos los usuarios deberán volver a iniciar sesión.

## Actualizar la app

```bash
git pull
docker compose up -d --build
```

El Dockerfile aplica automáticamente los cambios de schema (via `prisma db push`) al iniciar.

## Estructura del proyecto

```
crm-gestum/
├── prisma/
│   ├── schema.prisma        — modelos de BD
│   ├── seed.ts              — datos iniciales
│   └── migrations/          — historial de migraciones
├── src/
│   ├── app/
│   │   ├── (crm)/           — páginas del CRM (autenticadas)
│   │   │   ├── dashboard/
│   │   │   ├── contacts/
│   │   │   ├── pipeline/
│   │   │   ├── contracts/
│   │   │   ├── projects/
│   │   │   ├── surveys/
│   │   │   ├── reports/
│   │   │   ├── profile/
│   │   │   └── admin/users/
│   │   ├── login/           — página de login
│   │   └── api/export/      — rutas de exportación CSV
│   ├── components/          — componentes reutilizables
│   └── lib/                 — auth, prisma, utilidades
├── backend/                 — Express API (compatible con SPA)
├── Dockerfile               — build Next.js
├── backend/Dockerfile       — build Express
├── docker-compose.yml       — orquesta todos los servicios
├── nginx.conf               — reverse proxy
└── .env.example             — plantilla de variables de entorno
```
