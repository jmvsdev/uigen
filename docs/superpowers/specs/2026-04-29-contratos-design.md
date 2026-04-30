# Módulo de Gestión de Contratos — Spec de Diseño

**Fecha:** 2026-04-29  
**Proyecto:** CRM Gestum  
**Estado:** Aprobado por el usuario

---

## 1. Contexto y decisiones clave

| Decisión | Elección | Razón |
|---|---|---|
| Persistencia | En memoria (igual que el resto del CRM) | Consistencia con módulos existentes; sin backend adicional |
| Documentos | Omitido en esta versión | Fuera de alcance; placeholder para iteración futura |
| Integración clientes | Vinculado a Contactos existentes (`clienteId`) | Reutiliza datos del módulo de Contactos |
| Notificaciones | Badge en sidebar + banner al montar App | Máxima visibilidad sin interrumpir el flujo |
| Layout | Pestañas (igual que Proyectos) | Consistencia visual; cada sección tiene espacio propio |

---

## 2. Archivos a crear / modificar

### Nuevos
```
src/contracts_data.jsx   — datos de muestra + constantes (TIPOS, ESTADOS)
src/contracts_tabs.jsx   — lógica y UI de las 4 pestañas
src/contracts.jsx        — shell del módulo + modal de nuevo/editar contrato
```

### Modificados
```
src/app.jsx              — reducer, estado inicial, ruta, sidebar, banner de alertas
CRM Gestum.html          — 3 nuevos <script> tags (contracts_data, contracts_tabs, contracts)
```

---

## 3. Modelo de datos

```js
// Contrato
{
  id:            'CTR-001',          // generado: 'CTR-' + Date.now()
  numero:        'CTR-2024-001',     // capturado por usuario
  clienteId:     'c1',              // id del contacto existente
  clienteNombre: 'Hospital General Privado',  // denormalizado para display
  tipo:          'Servicios',        // ver TIPOS_CONTRATO
  estado:        'Activo',           // ver ESTADOS_CONTRATO
  fechaInicio:   '2024-10-01',       // ISO date string
  fechaVence:    '2025-10-12',       // ISO date string
  monto:         120000,             // número, en MXN
  moneda:        'MXN',
  responsable:   'Ana Martínez',     // texto libre
  clausulas:     '',                 // texto libre
  notas:         '',                 // texto libre
  creadoEn:      '2024-10-01',       // ISO date string
}

// Constantes
const TIPOS_CONTRATO = ['Servicios', 'Suministros', 'Arrendamiento', 'Consultoría', 'Otro'];
const ESTADOS_CONTRATO = ['Activo', 'Por renovar', 'En renovación', 'Vencido', 'Cancelado'];
```

---

## 4. Lógica de semaforización

Calculada en tiempo de render, no almacenada:

```js
function diasRestantes(fechaVence) {
  return Math.ceil((new Date(fechaVence) - new Date()) / 86400000);
}

function semaforo(contrato) {
  if (contrato.estado === 'Cancelado') return 'gris';
  const dias = diasRestantes(contrato.fechaVence);
  if (dias > 60)  return 'verde';    // #10b981
  if (dias > 30)  return 'amarillo'; // #f59e0b
  return 'rojo';                     // #ef4444 (incluye vencidos: dias <= 0)
}
```

Colores de semáforo aplicados en: punto en tabla, borde de tarjeta en dashboard, badge de estado, sección "Por vencer".

---

## 5. Reducer (app.jsx)

Tres acciones nuevas en `appReducer`:

```js
case 'ADD_CONTRACT':
  return { ...state, contracts: [action.contract, ...state.contracts] };

case 'EDIT_CONTRACT':
  return {
    ...state,
    contracts: state.contracts.map(c =>
      c.id === action.contract.id ? action.contract : c
    ),
  };

case 'DELETE_CONTRACT':
  return { ...state, contracts: state.contracts.filter(c => c.id !== action.id) };
```

Estado inicial: `contracts: CRMData.CONTRACTS` (arreglo de ~8 contratos de muestra).

---

## 6. Pestañas del módulo

### Pestaña 1 — Dashboard
- **Fila de KPIs (4 cards):** Contratos activos · Valor total vigente (MXN) · Por vencer <30d (amarillo/rojo) · Vencidos sin renovar (rojo)
- **Gráficas (3 cards):**
  - Distribución por tipo → barras horizontales con valor y conteo
  - Estado del portafolio → donut via `conic-gradient` (sin librería externa)
  - Top 5 clientes por valor → lista con avatar de iniciales; valor = suma de montos de contratos activos del cliente
- **Semaforización:** grid de tarjetas de contratos urgentes (rojo primero, luego amarillo, luego verde), máximo 6 visibles; si hay más, enlace "Ver todos →" navega a pestaña "Por vencer"

### Pestaña 2 — Contratos
- Barra de búsqueda + 3 filtros dropdown (Tipo, Estado, Responsable)
- Tabla con columnas: semáforo · Número/Cliente · Fechas (inicio/vence) · Tipo · Monto · Estado · Acciones (editar, eliminar)
- Click en fila abre panel de detalle (drawer lateral derecho, igual que `ContactDetail`)
- Botón "Nuevo contrato" en header del módulo

### Pestaña 3 — Por vencer
- Tres secciones colapsables: 🔴 Urgente (<30 días) · 🟡 Próximos (30–60 días) · ⚪ Sin fecha próxima
- Cada contrato como tarjeta con: nombre cliente, número, días restantes, monto, botón "Gestionar"
- Contador de cada sección en el header de la sección

### Pestaña 4 — Reportes
- **Reporte 1:** Contratos por estado (tabla resumen con totales)
- **Reporte 2:** Vencimientos próximos 30/60/90 días (tabla agrupada)
- **Reporte 3:** Valor por cliente (tabla rankeada)
- **Reporte 4:** Historial por tipo (tabla con % del total)
- Botón "Exportar CSV" en cada reporte (genera un blob descargable via `URL.createObjectURL`)

---

## 7. Formulario de contrato (modal)

Usado tanto para crear como para editar. Campos:
- Número de contrato (texto, requerido)
- Cliente (select de `state.contacts`, requerido)
- Tipo (select de `TIPOS_CONTRATO`)
- Estado (select de `ESTADOS_CONTRATO`)
- Fecha de inicio (date input)
- Fecha de vencimiento (date input, requerida)
- Monto (number input, MXN)
- Responsable (texto)
- Cláusulas clave (textarea)
- Notas (textarea)

Validación mínima: número y fecha de vencimiento son requeridos.

---

## 8. Notificaciones

### Badge en sidebar
- Se agrega entrada `{ id:'contracts', label:'Contratos', icon:'contracts' }` al array `items` de `Sidebar`
- El badge se calcula: `state.contracts.filter(c => semaforo(c) === 'rojo').length`
- Se muestra solo si > 0; color rojo (`#ef4444`), posición top-right del ícono

### Banner al iniciar
- Estado local `bannerVisible` en `App` inicializado con `state.contracts.filter(c => semaforo(c) === 'rojo').length > 0`
- Aparece sobre el `<main>` cuando `bannerVisible === true`
- Muestra: conteo de contratos rojos + conteo de amarillos, botón "Ver contratos" (navega a `contracts` tab "Por vencer"), botón ✕ cierra
- Se cierra una sola vez por sesión (no persiste en localStorage)

---

## 9. Datos de muestra (contracts_data.jsx)

8 contratos con variedad de:
- Estados (Activo, Vencido, Por renovar, En renovación)
- Tipos (todos los 5 tipos)
- Semáforos (al menos 2 rojos, 2 amarillos, 4 verdes)
- Clientes vinculados a los contactos existentes en `CRMData.CONTACTS`
- Montos entre $50,000 y $500,000 MXN

---

## 10. Ícono para sidebar

El módulo de Contratos usa el ícono `'contracts'` (documento con sello). Se agrega el path SVG al objeto `ICONS` en `primitives.jsx`.

---

## 11. Fuera de alcance (esta versión)

- Carga/almacenamiento de documentos PDF/Word/Excel
- Persistencia entre sesiones (localStorage o base de datos)
- Notificaciones por email o push
- Historial de cambios por contrato
- Vista de contratos en el perfil del contacto (ContactDetail)
- Exportación a PDF (solo CSV por ahora)
