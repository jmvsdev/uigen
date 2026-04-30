# Módulo de Gestión de Contratos — Plan de Implementación

> **Para agentes autónomos:** SUB-SKILL REQUERIDO: Usa `superpowers:subagent-driven-development` (recomendado) o `superpowers:executing-plans` para implementar este plan tarea por tarea. Los pasos usan sintaxis de checkbox (`- [ ]`) para seguimiento.

**Goal:** Agregar un módulo de Gestión de Contratos al CRM Gestum con 4 pestañas (Dashboard, Contratos, Por vencer, Reportes), semaforización Verde/Amarillo/Rojo por días restantes, y alertas en sidebar + banner de inicio.

**Architecture:** 3 nuevos archivos JSX (`contracts_data.jsx`, `contracts_tabs.jsx`, `contracts.jsx`) + modificaciones a `src/app.jsx` y `CRM Gestum.html`. Sigue el patrón de Projects (multi-archivo). Estado global vía `appReducer` en app.jsx. Semaforización calculada en render time — no almacenada. Sin librería de gráficas (solo CSS puro).

**Tech Stack:** React 18 (vanilla JSX via Babel CDN), Tailwind CSS CDN, Python HTTP server en puerto 8765. Sin bundler, sin test runner. Verificación manual en navegador en http://localhost:8765.

---

## Estructura de archivos

| Archivo | Acción | Responsabilidad |
|---|---|---|
| `src/contracts_data.jsx` | Crear | Constantes, funciones de semáforo, 8 contratos de muestra |
| `src/primitives.jsx` | Modificar | Agregar ícono `'contracts'` al objeto `paths` en `Icon` |
| `src/contracts_tabs.jsx` | Crear | 4 componentes de pestaña + helper `exportCSV` |
| `src/contracts.jsx` | Crear | Shell del módulo `Contracts`, `ContractDetail`, `ContractForm` |
| `src/app.jsx` | Modificar | Reducer (3 cases), estado inicial, ruta, sidebar con badge, banner |
| `CRM Gestum.html` | Modificar | Agregar 3 `<script>` tags en el orden correcto |

**Orden de carga en HTML** (importa para que window.CRMData esté disponible):
```
data.jsx → contracts_data.jsx → projects_data.jsx → primitives.jsx →
dashboard.jsx → contacts.jsx → pipeline.jsx → deal_form.jsx →
projects_tabs.jsx → projects.jsx → surveys.jsx → reports.jsx →
contracts_tabs.jsx → contracts.jsx → app.jsx
```

---

## Task 1: Crear `src/contracts_data.jsx`

**Archivos:**
- Crear: `src/contracts_data.jsx`

- [ ] **Paso 1: Crear el archivo con el contenido completo**

```jsx
// Contracts module data — constants, semaphore logic, sample data
const TIPOS_CONTRATO = ['Servicios', 'Suministros', 'Arrendamiento', 'Consultoría', 'Otro'];
const ESTADOS_CONTRATO = ['Activo', 'Por renovar', 'En renovación', 'Vencido', 'Cancelado'];

function diasRestantes(fechaVence) {
  return Math.ceil((new Date(fechaVence) - new Date()) / 86400000);
}

function semaforo(contrato) {
  if (contrato.estado === 'Cancelado') return 'gris';
  const dias = diasRestantes(contrato.fechaVence);
  if (dias > 60)  return 'verde';
  if (dias > 30)  return 'amarillo';
  return 'rojo';
}

function fmtDiasRestantes(dias) {
  if (dias < 0)  return `Venció hace ${Math.abs(dias)} días`;
  if (dias === 0) return 'Vence hoy';
  return `Vence en ${dias} días`;
}

const SEMAFORO_COLOR = { verde: '#10B981', amarillo: '#F59E0B', rojo: '#EF4444', gris: '#8888AA' };
const SEMAFORO_LABEL = { verde: 'Al día', amarillo: 'Revisar', rojo: 'Urgente', gris: 'Cancelado' };

const CONTRACTS = [
  {
    id: 'ctr-1',
    numero: 'CTR-2026-001',
    clienteId: 'h3',
    clienteNombre: 'Christus Muguerza Sistemas Hospitalarios',
    tipo: 'Servicios',
    estado: 'Activo',
    fechaInicio: '2025-05-08',
    fechaVence: '2026-05-08',
    monto: 350000,
    moneda: 'MXN',
    responsable: 'Ana Martínez',
    clausulas: 'Servicio de mantenimiento preventivo y correctivo para equipos de UCI. Tiempo de respuesta máximo 4 horas.',
    notas: 'Próximo a vencer — gestionar renovación.',
    creadoEn: '2025-04-20',
  },
  {
    id: 'ctr-2',
    numero: 'CTR-2025-009',
    clienteId: 'h7',
    clienteNombre: 'Christus Muguerza Sucursal Sur',
    tipo: 'Suministros',
    estado: 'Vencido',
    fechaInicio: '2025-04-05',
    fechaVence: '2026-04-05',
    monto: 85000,
    moneda: 'MXN',
    responsable: 'Carlos Rendón',
    clausulas: 'Suministro mensual de material quirúrgico desechable. Precio fijo por 12 meses.',
    notas: 'Venció sin renovar. Contactar esta semana.',
    creadoEn: '2025-03-15',
  },
  {
    id: 'ctr-3',
    numero: 'CTR-2026-003',
    clienteId: 'h2',
    clienteNombre: 'Clínica Maternidad Corporación Médica',
    tipo: 'Arrendamiento',
    estado: 'Activo',
    fechaInicio: '2025-06-05',
    fechaVence: '2026-06-05',
    monto: 120000,
    moneda: 'MXN',
    responsable: 'Ana Martínez',
    clausulas: 'Arrendamiento de equipo de ultrasonido portátil. Renovación automática si no se notifica con 45 días de anticipación.',
    notas: '',
    creadoEn: '2025-05-20',
  },
  {
    id: 'ctr-4',
    numero: 'CTR-2026-004',
    clienteId: 'h5',
    clienteNombre: 'Servicios de Oncología Médica Integral',
    tipo: 'Consultoría',
    estado: 'Por renovar',
    fechaInicio: '2025-06-22',
    fechaVence: '2026-06-22',
    monto: 60000,
    moneda: 'MXN',
    responsable: 'Laura Vega',
    clausulas: 'Consultoría técnica trimestral para evaluación y selección de equipos de diagnóstico.',
    notas: 'Cliente interesado en renovar. Enviar propuesta actualizada.',
    creadoEn: '2025-06-01',
  },
  {
    id: 'ctr-5',
    numero: 'CTR-2026-005',
    clienteId: 'h1',
    clienteNombre: 'Orfanato La Gran Familia',
    tipo: 'Suministros',
    estado: 'Activo',
    fechaInicio: '2026-01-01',
    fechaVence: '2026-09-30',
    monto: 95000,
    moneda: 'MXN',
    responsable: 'Carlos Rendón',
    clausulas: 'Suministro de consumibles para equipo de diagnóstico básico.',
    notas: '',
    creadoEn: '2025-12-10',
  },
  {
    id: 'ctr-6',
    numero: 'CTR-2026-006',
    clienteId: 'h4',
    clienteNombre: 'Clínica Hospital San Bartolo',
    tipo: 'Servicios',
    estado: 'Activo',
    fechaInicio: '2026-02-15',
    fechaVence: '2026-11-15',
    monto: 180000,
    moneda: 'MXN',
    responsable: 'Diego Salinas',
    clausulas: 'Servicio técnico especializado para mantenimiento de equipo de rayos X. Incluye partes.',
    notas: '',
    creadoEn: '2026-01-30',
  },
  {
    id: 'ctr-7',
    numero: 'CTR-2026-007',
    clienteId: 'h8',
    clienteNombre: 'Supera Mexfam Servicios Médicos',
    tipo: 'Arrendamiento',
    estado: 'En renovación',
    fechaInicio: '2026-02-01',
    fechaVence: '2027-01-31',
    monto: 240000,
    moneda: 'MXN',
    responsable: 'Ana Martínez',
    clausulas: 'Arrendamiento de monitor de signos vitales para área de urgencias. Mantenimiento incluido.',
    notas: 'En proceso de renovación por 2 años adicionales.',
    creadoEn: '2026-01-15',
  },
  {
    id: 'ctr-8',
    numero: 'CTR-2025-012',
    clienteId: 'h6',
    clienteNombre: 'Clínica Abdo',
    tipo: 'Otro',
    estado: 'Activo',
    fechaInicio: '2025-10-01',
    fechaVence: '2027-04-01',
    monto: 320000,
    moneda: 'MXN',
    responsable: 'Laura Vega',
    clausulas: 'Contrato marco de colaboración para provisión de equipos y servicios. Revisión semestral de precios.',
    notas: '',
    creadoEn: '2025-09-15',
  },
];

window.CRMData.TIPOS_CONTRATO    = TIPOS_CONTRATO;
window.CRMData.ESTADOS_CONTRATO  = ESTADOS_CONTRATO;
window.CRMData.CONTRACTS         = CONTRACTS;
window.CRMData.diasRestantes     = diasRestantes;
window.CRMData.semaforo          = semaforo;
window.CRMData.fmtDiasRestantes  = fmtDiasRestantes;
window.CRMData.SEMAFORO_COLOR    = SEMAFORO_COLOR;
window.CRMData.SEMAFORO_LABEL    = SEMAFORO_LABEL;
window.CRMData.contractById      = (id) => CONTRACTS.find(c => c.id === id);
```

- [ ] **Paso 2: Confirmar el archivo existe**

```bash
ls "src/contracts_data.jsx"
```
Esperado: el archivo aparece en el listado.

---

## Task 2: Agregar ícono `contracts` a `src/primitives.jsx`

**Archivos:**
- Modificar: `src/primitives.jsx`

- [ ] **Paso 1: Localizar el objeto `paths` en el componente `Icon`**

Buscar la línea que contiene `projects:` (última entrada del objeto `paths`). Está aproximadamente en la línea 39 de `src/primitives.jsx`.

- [ ] **Paso 2: Agregar el ícono `contracts` después de la entrada `projects`**

Cambiar:
```jsx
    projects:   <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z"/><path d="M3 11h18"/></g>,
  };
```

Por:
```jsx
    projects:   <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z"/><path d="M3 11h18"/></g>,
    contracts:  <g fill="none" stroke={stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><polyline points="14,3 14,8 19,8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="12" y2="17"/></g>,
  };
```

---

## Task 3: Crear `src/contracts_tabs.jsx`

**Archivos:**
- Crear: `src/contracts_tabs.jsx`

- [ ] **Paso 1: Crear el archivo con el contenido completo**

```jsx
// Contracts module — tab components
const { useState: useStateCT, useMemo: useMemoCT } = React;

// ── CSV export helper ─────────────────────────────────────
function exportCSV(filename, rows) {
  const csv = rows.map(r => r.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

// ── Semáforo dot ─────────────────────────────────────────
function SemaforoDot({ contrato, size = 8 }) {
  const { semaforo, SEMAFORO_COLOR } = window.CRMData;
  const s = semaforo(contrato);
  const color = SEMAFORO_COLOR[s];
  const glow = s !== 'gris' && s !== 'verde';
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%', background: color, flexShrink: 0,
      boxShadow: glow ? `0 0 5px ${color}` : 'none',
    }}/>
  );
}

// ── Estado badge ─────────────────────────────────────────
function EstadoBadge({ estado }) {
  const colors = {
    'Activo':         '#10B981',
    'Por renovar':    '#F59E0B',
    'En renovación':  '#3B82F6',
    'Vencido':        '#EF4444',
    'Cancelado':      '#8888AA',
  };
  const c = colors[estado] || '#8888AA';
  return (
    <span style={{
      background: c + '22', color: c,
      border: `0.5px solid ${c}40`,
      borderRadius: 4, padding: '2px 7px', fontSize: 10, fontWeight: 600,
    }}>
      {estado}
    </span>
  );
}

// ══════════════════════════════════════════════════════════
// TAB 1 — Dashboard
// ══════════════════════════════════════════════════════════
function ContractsDashboard({ state, onNav }) {
  const { fmtMx, fmtMxShort, fmtDateShort, semaforo, diasRestantes, fmtDiasRestantes,
          SEMAFORO_COLOR, TIPOS_CONTRATO } = window.CRMData;
  const contracts = state.contracts;

  const activos    = contracts.filter(c => c.estado === 'Activo' || c.estado === 'En renovación');
  const rojos      = contracts.filter(c => semaforo(c) === 'rojo');
  const amarillos  = contracts.filter(c => semaforo(c) === 'amarillo');
  const vencidos   = contracts.filter(c => c.estado === 'Vencido');
  const valorTotal = activos.reduce((a, c) => a + c.monto, 0);

  // Distribución por tipo (solo activos + en renovación)
  const porTipo = TIPOS_CONTRATO.map(tipo => {
    const contratos = activos.filter(c => c.tipo === tipo);
    return { tipo, count: contratos.length, valor: contratos.reduce((a,c)=>a+c.monto,0) };
  }).filter(t => t.count > 0).sort((a,b) => b.valor - a.valor);
  const maxValor = Math.max(...porTipo.map(t => t.valor), 1);

  // Estado del portafolio para donut
  const estadoCounts = [
    { label: 'Activo',        count: contracts.filter(c=>c.estado==='Activo').length,        color: '#10B981' },
    { label: 'En renovación', count: contracts.filter(c=>c.estado==='En renovación').length,  color: '#3B82F6' },
    { label: 'Por renovar',   count: contracts.filter(c=>c.estado==='Por renovar').length,    color: '#F59E0B' },
    { label: 'Vencido',       count: contracts.filter(c=>c.estado==='Vencido').length,        color: '#EF4444' },
    { label: 'Cancelado',     count: contracts.filter(c=>c.estado==='Cancelado').length,      color: '#8888AA' },
  ].filter(e => e.count > 0);
  const total = estadoCounts.reduce((a,e)=>a+e.count,0) || 1;
  let deg = 0;
  const conicParts = estadoCounts.map(e => {
    const pct = (e.count / total) * 100;
    const part = `${e.color} ${deg.toFixed(1)}% ${(deg + pct).toFixed(1)}%`;
    deg += pct;
    return part;
  });

  // Top clientes por valor de contratos activos
  const porCliente = {};
  activos.forEach(c => {
    if (!porCliente[c.clienteId]) porCliente[c.clienteId] = { nombre: c.clienteNombre, valor: 0, count: 0 };
    porCliente[c.clienteId].valor += c.monto;
    porCliente[c.clienteId].count += 1;
  });
  const topClientes = Object.values(porCliente).sort((a,b)=>b.valor-a.valor).slice(0,5);

  // Semaforización: urgentes primero
  const urgentes = [
    ...rojos.sort((a,b) => diasRestantes(a.fechaVence) - diasRestantes(b.fechaVence)),
    ...amarillos.sort((a,b) => diasRestantes(a.fechaVence) - diasRestantes(b.fechaVence)),
  ].slice(0, 6);

  const kpis = [
    { label: 'Contratos activos', value: activos.length, sub: `de ${contracts.length} totales`, color: '#10B981' },
    { label: 'Valor vigente',     value: fmtMxShort(valorTotal), sub: 'MXN total', color: '#7C3AED' },
    { label: 'Por vencer <30d',   value: rojos.length,  sub: rojos.length > 0 ? '⚠ Atención requerida' : 'Sin urgencias', color: rojos.length > 0 ? '#EF4444' : '#8888AA', border: rojos.length > 0 ? '#EF444433' : '#2A2A45' },
    { label: 'Vencidos sin renovar', value: vencidos.length, sub: vencidos.length > 0 ? '🔴 Acción urgente' : 'Sin vencidos', color: vencidos.length > 0 ? '#EF4444' : '#8888AA', border: vencidos.length > 0 ? '#EF444433' : '#2A2A45' },
  ];

  return (
    <div className="p-5 space-y-4 max-w-[1440px] mx-auto">
      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {kpis.map(k => (
          <div key={k.label} className="bg-card rounded-lg p-4 relative overflow-hidden"
               style={{ border: `1px solid ${k.border || '#2A2A45'}` }}>
            <div className="absolute top-0 left-0 w-full h-[2px]" style={{ background: k.color }}/>
            <div className="text-[10px] uppercase tracking-wider text-muted font-medium">{k.label}</div>
            <div className="text-[26px] font-semibold mt-1 tabular-nums leading-none" style={{ color: k.color }}>{k.value}</div>
            <div className="text-[10px] text-muted mt-1">{k.sub}</div>
          </div>
        ))}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {/* Distribución por tipo */}
        <div className="bg-card hairline rounded-lg p-4">
          <div className="text-[11px] font-medium text-ink mb-3">Distribución por tipo</div>
          <div className="space-y-2.5">
            {porTipo.map(t => (
              <div key={t.tipo}>
                <div className="flex justify-between text-[11px] text-ink mb-1">
                  <span>{t.tipo}</span>
                  <span className="text-muted">{t.count} · {fmtMxShort(t.valor)}</span>
                </div>
                <div className="bg-[#2A2A45] rounded-full h-[5px]">
                  <div style={{ width: `${(t.valor/maxValor)*100}%`, background: '#7C3AED', height: '100%', borderRadius: 9999 }}/>
                </div>
              </div>
            ))}
            {porTipo.length === 0 && <div className="text-[11px] text-muted">Sin contratos activos</div>}
          </div>
        </div>

        {/* Estado del portafolio (donut) */}
        <div className="bg-card hairline rounded-lg p-4">
          <div className="text-[11px] font-medium text-ink mb-3">Estado del portafolio</div>
          <div className="flex items-center gap-4">
            <div style={{
              width: 80, height: 80, borderRadius: '50%', flexShrink: 0,
              background: `conic-gradient(${conicParts.join(', ')})`,
              position: 'relative',
            }}>
              <div style={{
                position: 'absolute', inset: 14, background: '#1A1A2E', borderRadius: '50%',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 16, fontWeight: 700, color: '#E8E8F0',
              }}>{total}</div>
            </div>
            <div className="space-y-1.5">
              {estadoCounts.map(e => (
                <div key={e.label} className="flex items-center gap-2 text-[10px] text-ink">
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: e.color, display: 'inline-block', flexShrink: 0 }}/>
                  <span>{e.label}</span>
                  <span className="text-muted ml-auto">{e.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Top clientes */}
        <div className="bg-card hairline rounded-lg p-4">
          <div className="text-[11px] font-medium text-ink mb-3">Top clientes por valor</div>
          <div className="space-y-2">
            {topClientes.map((cl, i) => {
              const initials = cl.nombre.split(' ').slice(0,2).map(w=>w[0]).join('').toUpperCase();
              const colors = ['#370850','#0a2a20','#001a33','#1a1500','#12121f'];
              const tcolors = ['#7C3AED','#10B981','#3B82F6','#F59E0B','#8888AA'];
              return (
                <div key={cl.nombre} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div style={{
                      width: 24, height: 24, borderRadius: '50%', background: colors[i % 5],
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 9, fontWeight: 700, color: tcolors[i % 5], flexShrink: 0,
                    }}>{initials}</div>
                    <span className="text-[10px] text-ink truncate max-w-[120px]" title={cl.nombre}>{cl.nombre.split(' ').slice(0,3).join(' ')}</span>
                  </div>
                  <span className="text-[10px] font-semibold text-purple2">{fmtMxShort(cl.valor)}</span>
                </div>
              );
            })}
            {topClientes.length === 0 && <div className="text-[11px] text-muted">Sin contratos activos</div>}
          </div>
        </div>
      </div>

      {/* Semaforización */}
      <div className="bg-card hairline rounded-lg p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="text-[11px] font-medium text-ink">Semaforización — fechas críticas</div>
          {contracts.filter(c=>semaforo(c)!=='verde'&&semaforo(c)!=='gris').length > 6 && (
            <button onClick={()=>onNav && onNav('porVencer')}
              className="text-[10px] text-purple2 hover:underline">Ver todos →</button>
          )}
        </div>
        {urgentes.length === 0 ? (
          <div className="text-[11px] text-muted py-4 text-center">✅ Todos los contratos están al día (más de 60 días)</div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {urgentes.map(c => {
              const s = semaforo(c);
              const color = SEMAFORO_COLOR[s];
              const dias = diasRestantes(c.fechaVence);
              return (
                <div key={c.id} className="rounded-lg p-3"
                     style={{ background: color + '11', border: `1px solid ${color}44` }}>
                  <div className="flex items-center gap-2 mb-2">
                    <div style={{ width: 10, height: 10, borderRadius: '50%', background: color, boxShadow: `0 0 6px ${color}`, flexShrink: 0 }}/>
                    <span className="text-[9px] font-semibold uppercase tracking-wide" style={{ color }}>
                      {s === 'rojo' ? 'Urgente <30d' : 'Revisar 30–60d'}
                    </span>
                  </div>
                  <div className="text-[11px] font-medium text-ink">{c.numero}</div>
                  <div className="text-[10px] text-muted truncate">{c.clienteNombre}</div>
                  <div className="text-[10px] mt-1" style={{ color }}>{fmtDiasRestantes(dias)}</div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
// TAB 2 — Contratos (tabla)
// ══════════════════════════════════════════════════════════
function ContractsTable({ state, onOpen, onNew }) {
  const { fmtMx, fmtDateShort, semaforo, SEMAFORO_COLOR, TIPOS_CONTRATO, ESTADOS_CONTRATO } = window.CRMData;
  const [q, setQ] = useStateCT('');
  const [fTipo, setFTipo] = useStateCT('');
  const [fEstado, setFEstado] = useStateCT('');
  const [fResp, setFResp] = useStateCT('');

  const responsables = useMemoCT(() =>
    [...new Set(state.contracts.map(c => c.responsable).filter(Boolean))].sort(),
    [state.contracts]
  );

  const filtered = useMemoCT(() => state.contracts.filter(c => {
    if (fTipo   && c.tipo !== fTipo) return false;
    if (fEstado && c.estado !== fEstado) return false;
    if (fResp   && c.responsable !== fResp) return false;
    if (q.trim()) {
      const qq = q.toLowerCase();
      if (!c.numero.toLowerCase().includes(qq) &&
          !c.clienteNombre.toLowerCase().includes(qq) &&
          !c.tipo.toLowerCase().includes(qq)) return false;
    }
    return true;
  }), [state.contracts, q, fTipo, fEstado, fResp]);

  const colBase = 'text-[11px] text-muted uppercase tracking-wider font-medium px-3 py-2';
  const cellBase = 'px-3 py-2.5 text-[12px]';

  return (
    <div className="p-5 max-w-[1440px] mx-auto">
      {/* Filters */}
      <div className="flex flex-wrap gap-2 mb-4">
        <div className="relative flex-1 min-w-[180px] max-w-[320px]">
          <Icon name="search" size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted"/>
          <input value={q} onChange={e=>setQ(e.target.value)}
            placeholder="Buscar número, cliente, tipo…"
            className={inputCls + ' !pl-8 !py-1.5 text-[12px]'}/>
        </div>
        <select value={fTipo} onChange={e=>setFTipo(e.target.value)}
          className={inputCls + ' !py-1.5 text-[12px] w-auto'}>
          <option value="">Todos los tipos</option>
          {TIPOS_CONTRATO.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select value={fEstado} onChange={e=>setFEstado(e.target.value)}
          className={inputCls + ' !py-1.5 text-[12px] w-auto'}>
          <option value="">Todos los estados</option>
          {ESTADOS_CONTRATO.map(e => <option key={e} value={e}>{e}</option>)}
        </select>
        <select value={fResp} onChange={e=>setFResp(e.target.value)}
          className={inputCls + ' !py-1.5 text-[12px] w-auto'}>
          <option value="">Todos los responsables</option>
          {responsables.map(r => <option key={r} value={r}>{r}</option>)}
        </select>
        <div className="text-[11px] text-muted self-center ml-auto">{filtered.length} contratos</div>
      </div>

      {/* Table */}
      <div className="bg-card hairline rounded-lg overflow-hidden">
        <div className="grid hairline-b" style={{gridTemplateColumns:'12px 1fr 130px 100px 90px 100px 80px'}}>
          <div className={colBase}/>
          <div className={colBase}>Contrato / Cliente</div>
          <div className={colBase}>Fechas</div>
          <div className={colBase}>Tipo</div>
          <div className={colBase}>Monto</div>
          <div className={colBase}>Estado</div>
          <div className={colBase}/>
        </div>

        {filtered.length === 0 ? (
          <EmptyState icon="search" title="Sin resultados" subtitle="Ajusta los filtros de búsqueda"/>
        ) : (
          filtered.map(c => {
            const s = semaforo(c);
            const color = SEMAFORO_COLOR[s];
            return (
              <div key={c.id}
                className="grid items-center hairline-b last:border-0 cursor-pointer hover:bg-[#17172a] transition-colors"
                style={{gridTemplateColumns:'12px 1fr 130px 100px 90px 100px 80px'}}
                onClick={()=>onOpen(c.id)}>
                <div className="px-3 py-3 flex items-center">
                  <div style={{width:8,height:8,borderRadius:'50%',background:color,boxShadow:s!=='verde'&&s!=='gris'?`0 0 4px ${color}`:'none'}}/>
                </div>
                <div className={cellBase}>
                  <div className="font-medium text-ink">{c.numero}</div>
                  <div className="text-[11px] text-muted truncate">{c.clienteNombre}</div>
                </div>
                <div className={cellBase}>
                  <div className="text-muted text-[11px]">{fmtDateShort(c.fechaInicio)}</div>
                  <div className="text-[11px]" style={{color}}>{fmtDateShort(c.fechaVence)}</div>
                </div>
                <div className={cellBase + ' text-muted'}>{c.tipo}</div>
                <div className={cellBase + ' font-medium tabular-nums'}>{fmtMx(c.monto)}</div>
                <div className={cellBase}><EstadoBadge estado={c.estado}/></div>
                <div className={cellBase + ' flex items-center justify-end'}>
                  <Icon name="chevron" size={14} className="text-muted"/>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
// TAB 3 — Por vencer
// ══════════════════════════════════════════════════════════
function ContractsPorVencer({ state, onOpen }) {
  const { semaforo, diasRestantes, fmtDiasRestantes, fmtMx, SEMAFORO_COLOR } = window.CRMData;
  const [openSections, setOpenSections] = useStateCT({ rojo: true, amarillo: true, verde: false });

  const rojos    = state.contracts.filter(c => semaforo(c) === 'rojo')
                    .sort((a,b) => diasRestantes(a.fechaVence) - diasRestantes(b.fechaVence));
  const amarillos= state.contracts.filter(c => semaforo(c) === 'amarillo')
                    .sort((a,b) => diasRestantes(a.fechaVence) - diasRestantes(b.fechaVence));
  const otros    = state.contracts.filter(c => ['verde','gris'].includes(semaforo(c)));

  const toggleSection = (key) =>
    setOpenSections(prev => ({ ...prev, [key]: !prev[key] }));

  const Section = ({ title, contracts, color, sKey }) => (
    <div className="bg-card hairline rounded-lg overflow-hidden">
      <button onClick={()=>toggleSection(sKey)}
        className="w-full flex items-center justify-between px-4 py-3 hover:bg-[#17172a] transition-colors">
        <div className="flex items-center gap-2.5">
          <div style={{width:10,height:10,borderRadius:'50%',background:color,boxShadow:sKey!=='verde'?`0 0 5px ${color}`:'none'}}/>
          <span className="text-[12px] font-medium text-ink">{title}</span>
          <span className="text-[10px] text-muted bg-[#2A2A45] px-2 py-0.5 rounded-full">{contracts.length}</span>
        </div>
        <Icon name="chevronDown" size={14} className={`text-muted transition-transform ${openSections[sKey] ? 'rotate-180' : ''}`}/>
      </button>
      {openSections[sKey] && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 px-4 pb-4">
          {contracts.length === 0 ? (
            <div className="col-span-full text-[11px] text-muted py-2">Sin contratos en esta categoría</div>
          ) : contracts.map(c => {
            const dias = diasRestantes(c.fechaVence);
            return (
              <div key={c.id} className="rounded-lg p-3 cursor-pointer hover:opacity-90 transition-opacity"
                   style={{ background: color+'11', border: `1px solid ${color}33` }}
                   onClick={()=>onOpen(c.id)}>
                <div className="text-[11px] font-semibold text-ink">{c.numero}</div>
                <div className="text-[10px] text-muted truncate mb-2">{c.clienteNombre}</div>
                <div className="flex items-center justify-between">
                  <span className="text-[10px]" style={{color}}>{fmtDiasRestantes(dias)}</span>
                  <span className="text-[10px] font-medium text-ink">{fmtMx(c.monto)}</span>
                </div>
                <div className="mt-2">
                  <EstadoBadge estado={c.estado}/>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  return (
    <div className="p-5 max-w-[1440px] mx-auto space-y-3">
      <Section title="🔴 Urgente — menos de 30 días" contracts={rojos}    color="#EF4444" sKey="rojo"/>
      <Section title="🟡 Próximos — 30 a 60 días"    contracts={amarillos} color="#F59E0B" sKey="amarillo"/>
      <Section title="⚪ Al día — más de 60 días"     contracts={otros}    color="#8888AA" sKey="verde"/>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
// TAB 4 — Reportes
// ══════════════════════════════════════════════════════════
function ContractsReportes({ state }) {
  const { fmtMx, fmtMxShort, fmtDateShort, semaforo, diasRestantes,
          TIPOS_CONTRATO, ESTADOS_CONTRATO } = window.CRMData;
  const contracts = state.contracts;

  // Reporte 1: por estado
  const reporte1 = ESTADOS_CONTRATO.map(est => {
    const cs = contracts.filter(c => c.estado === est);
    return { estado: est, count: cs.length, valor: cs.reduce((a,c)=>a+c.monto,0) };
  }).filter(r => r.count > 0);

  // Reporte 2: vencimientos próximos
  const hoy = new Date();
  const en30  = contracts.filter(c => { const d=diasRestantes(c.fechaVence); return d>=0 && d<=30; });
  const en60  = contracts.filter(c => { const d=diasRestantes(c.fechaVence); return d>30 && d<=60; });
  const en90  = contracts.filter(c => { const d=diasRestantes(c.fechaVence); return d>60 && d<=90; });

  // Reporte 3: por cliente
  const porCliente = {};
  contracts.forEach(c => {
    if (!porCliente[c.clienteId]) porCliente[c.clienteId] = { nombre: c.clienteNombre, count: 0, valor: 0 };
    porCliente[c.clienteId].count += 1;
    porCliente[c.clienteId].valor += c.monto;
  });
  const reporte3 = Object.values(porCliente).sort((a,b)=>b.valor-a.valor);

  // Reporte 4: por tipo
  const valorTotalR4 = contracts.reduce((a,c)=>a+c.monto,0) || 1;
  const reporte4 = TIPOS_CONTRATO.map(tipo => {
    const cs = contracts.filter(c => c.tipo === tipo);
    return { tipo, count: cs.length, valor: cs.reduce((a,c)=>a+c.monto,0) };
  }).filter(r => r.count > 0).sort((a,b)=>b.valor-a.valor);

  const thCls = 'text-[10px] text-muted uppercase tracking-wider font-medium px-3 py-2 text-left';
  const tdCls = 'px-3 py-2.5 text-[12px] text-ink';
  const TblHeader = ({ children }) => (
    <div className="flex items-center justify-between mb-2">
      <div className="text-[12px] font-medium text-ink">{children}</div>
    </div>
  );

  return (
    <div className="p-5 max-w-[1440px] mx-auto space-y-5">

      {/* R1: Por estado */}
      <div className="bg-card hairline rounded-lg overflow-hidden">
        <div className="px-4 py-3 hairline-b flex items-center justify-between">
          <div className="text-[12px] font-medium text-ink">Contratos por estado</div>
          <Button size="sm" variant="outline" icon="download"
            onClick={()=>exportCSV('contratos-por-estado.csv', [
              ['Estado','Cantidad','Valor MXN'],
              ...reporte1.map(r=>[r.estado, r.count, r.valor])
            ])}>CSV</Button>
        </div>
        <table className="w-full">
          <thead><tr className="hairline-b bg-[#10101c]">
            <th className={thCls}>Estado</th>
            <th className={thCls}>Cantidad</th>
            <th className={thCls}>Valor total</th>
            <th className={thCls}>% del total</th>
          </tr></thead>
          <tbody>
            {reporte1.map(r => (
              <tr key={r.estado} className="hairline-b last:border-0">
                <td className={tdCls}><EstadoBadge estado={r.estado}/></td>
                <td className={tdCls}>{r.count}</td>
                <td className={tdCls + ' tabular-nums'}>{fmtMx(r.valor)}</td>
                <td className={tdCls}>{((r.valor/valorTotalR4)*100).toFixed(1)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* R2: Vencimientos próximos */}
      <div className="bg-card hairline rounded-lg overflow-hidden">
        <div className="px-4 py-3 hairline-b flex items-center justify-between">
          <div className="text-[12px] font-medium text-ink">Vencimientos próximos</div>
          <Button size="sm" variant="outline" icon="download"
            onClick={()=>exportCSV('vencimientos.csv', [
              ['Período','Número','Cliente','Vence','Monto'],
              ...en30.map(c=>['≤30 días',c.numero,c.clienteNombre,c.fechaVence,c.monto]),
              ...en60.map(c=>['31-60 días',c.numero,c.clienteNombre,c.fechaVence,c.monto]),
              ...en90.map(c=>['61-90 días',c.numero,c.clienteNombre,c.fechaVence,c.monto]),
            ])}>CSV</Button>
        </div>
        <table className="w-full">
          <thead><tr className="hairline-b bg-[#10101c]">
            <th className={thCls}>Período</th><th className={thCls}>Contratos</th><th className={thCls}>Valor</th>
          </tr></thead>
          <tbody>
            <tr className="hairline-b"><td className={tdCls}><span className="text-[#EF4444]">≤ 30 días</span></td><td className={tdCls}>{en30.length}</td><td className={tdCls + ' tabular-nums'}>{fmtMx(en30.reduce((a,c)=>a+c.monto,0))}</td></tr>
            <tr className="hairline-b"><td className={tdCls}><span className="text-[#F59E0B]">31 – 60 días</span></td><td className={tdCls}>{en60.length}</td><td className={tdCls + ' tabular-nums'}>{fmtMx(en60.reduce((a,c)=>a+c.monto,0))}</td></tr>
            <tr><td className={tdCls}><span className="text-[#8888AA]">61 – 90 días</span></td><td className={tdCls}>{en90.length}</td><td className={tdCls + ' tabular-nums'}>{fmtMx(en90.reduce((a,c)=>a+c.monto,0))}</td></tr>
          </tbody>
        </table>
        {en30.length > 0 && (
          <div className="px-4 pb-3">
            <div className="text-[10px] text-muted mb-2 mt-1">Urgentes (≤30 días):</div>
            {en30.map(c=>(
              <div key={c.id} className="text-[11px] text-ink py-0.5">{c.numero} · {c.clienteNombre} — vence {fmtDateShort(c.fechaVence)}</div>
            ))}
          </div>
        )}
      </div>

      {/* R3: Por cliente */}
      <div className="bg-card hairline rounded-lg overflow-hidden">
        <div className="px-4 py-3 hairline-b flex items-center justify-between">
          <div className="text-[12px] font-medium text-ink">Valor por cliente</div>
          <Button size="sm" variant="outline" icon="download"
            onClick={()=>exportCSV('valor-por-cliente.csv', [
              ['Cliente','Contratos','Valor MXN'],
              ...reporte3.map(r=>[r.nombre,r.count,r.valor])
            ])}>CSV</Button>
        </div>
        <table className="w-full">
          <thead><tr className="hairline-b bg-[#10101c]">
            <th className={thCls}>#</th><th className={thCls}>Cliente</th>
            <th className={thCls}>Contratos</th><th className={thCls}>Valor total</th>
          </tr></thead>
          <tbody>
            {reporte3.map((r,i) => (
              <tr key={r.nombre} className="hairline-b last:border-0">
                <td className={tdCls + ' text-muted'}>{i+1}</td>
                <td className={tdCls}><span className="truncate block max-w-[240px]">{r.nombre}</span></td>
                <td className={tdCls}>{r.count}</td>
                <td className={tdCls + ' tabular-nums font-medium text-purple2'}>{fmtMx(r.valor)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* R4: Por tipo */}
      <div className="bg-card hairline rounded-lg overflow-hidden">
        <div className="px-4 py-3 hairline-b flex items-center justify-between">
          <div className="text-[12px] font-medium text-ink">Distribución por tipo</div>
          <Button size="sm" variant="outline" icon="download"
            onClick={()=>exportCSV('contratos-por-tipo.csv', [
              ['Tipo','Cantidad','Valor MXN','% del total'],
              ...reporte4.map(r=>[r.tipo,r.count,r.valor,((r.valor/valorTotalR4)*100).toFixed(1)+'%'])
            ])}>CSV</Button>
        </div>
        <table className="w-full">
          <thead><tr className="hairline-b bg-[#10101c]">
            <th className={thCls}>Tipo</th><th className={thCls}>Cantidad</th>
            <th className={thCls}>Valor</th><th className={thCls}>% del total</th>
          </tr></thead>
          <tbody>
            {reporte4.map(r => (
              <tr key={r.tipo} className="hairline-b last:border-0">
                <td className={tdCls}>{r.tipo}</td>
                <td className={tdCls}>{r.count}</td>
                <td className={tdCls + ' tabular-nums'}>{fmtMx(r.valor)}</td>
                <td className={tdCls}>{((r.valor/valorTotalR4)*100).toFixed(1)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

    </div>
  );
}
```

- [ ] **Paso 2: Confirmar que el archivo existe**

```bash
ls "src/contracts_tabs.jsx"
```

---

## Task 4: Crear `src/contracts.jsx`

**Archivos:**
- Crear: `src/contracts.jsx`

- [ ] **Paso 1: Crear el archivo con el contenido completo**

```jsx
// Contracts module — shell, detail drawer, and form modal
const { useState: useStateCon, useEffect: useEffectCon } = React;

// ══════════════════════════════════════════════════════════
// ContractDetail — panel lateral derecho (overlay)
// ══════════════════════════════════════════════════════════
function ContractDetail({ contractId, state, dispatch, onClose, onEdit }) {
  const { fmtMx, fmtDateShort, semaforo, diasRestantes, fmtDiasRestantes,
          SEMAFORO_COLOR, SEMAFORO_LABEL } = window.CRMData;
  const contract = state.contracts.find(c => c.id === contractId);
  if (!contract) return null;

  const s = semaforo(contract);
  const color = SEMAFORO_COLOR[s];
  const dias = diasRestantes(contract.fechaVence);

  const handleDelete = () => {
    if (window.confirm(`¿Eliminar el contrato ${contract.numero}? Esta acción no se puede deshacer.`)) {
      dispatch({ type: 'DELETE_CONTRACT', id: contract.id });
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex justify-end" style={{ background: 'rgba(5,5,12,0.6)' }} onClick={onClose}>
      <div className="w-full max-w-[480px] bg-panel h-full overflow-y-auto hairline-l fade-in"
           onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div className="flex items-start justify-between px-5 py-4 hairline-b sticky top-0 bg-panel z-10">
          <div>
            <div className="flex items-center gap-2">
              <div style={{ width: 10, height: 10, borderRadius: '50%', background: color, boxShadow: s !== 'verde' && s !== 'gris' ? `0 0 6px ${color}` : 'none' }}/>
              <h2 className="text-[15px] font-semibold">{contract.numero}</h2>
            </div>
            <p className="text-[12px] text-muted mt-0.5">{contract.clienteNombre}</p>
          </div>
          <div className="flex items-center gap-1.5">
            <Button size="sm" variant="outline" icon="edit" onClick={() => onEdit(contract)}>Editar</Button>
            <button onClick={onClose} className="text-muted hover:text-ink p-1 rounded ml-1"><Icon name="x" size={18}/></button>
          </div>
        </div>

        <div className="px-5 py-4 space-y-4">
          {/* Semáforo alert */}
          {s !== 'verde' && s !== 'gris' && (
            <div className="rounded-lg px-4 py-3 text-[12px]"
                 style={{ background: color + '15', border: `1px solid ${color}44` }}>
              <span style={{ color }} className="font-semibold">{SEMAFORO_LABEL[s]}: </span>
              <span className="text-ink">{fmtDiasRestantes(dias)}</span>
            </div>
          )}

          {/* Datos principales */}
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: 'Tipo',          value: contract.tipo },
              { label: 'Estado',        value: <EstadoBadge estado={contract.estado}/> },
              { label: 'Fecha inicio',  value: fmtDateShort(contract.fechaInicio) },
              { label: 'Vencimiento',   value: <span style={{ color }}>{fmtDateShort(contract.fechaVence)}</span> },
              { label: 'Monto',         value: <span className="font-semibold text-purple2">{fmtMx(contract.monto)}</span> },
              { label: 'Moneda',        value: contract.moneda },
              { label: 'Responsable',   value: contract.responsable || '—' },
              { label: 'Creado',        value: fmtDateShort(contract.creadoEn) },
            ].map(f => (
              <div key={f.label} className="bg-[#10101c] hairline rounded-lg p-2.5">
                <div className="text-[10px] text-muted uppercase tracking-wider mb-1">{f.label}</div>
                <div className="text-[12px] text-ink">{f.value}</div>
              </div>
            ))}
          </div>

          {/* Cláusulas */}
          {contract.clausulas && (
            <div>
              <div className="text-[10px] text-muted uppercase tracking-wider mb-1.5">Cláusulas clave</div>
              <div className="bg-[#10101c] hairline rounded-lg p-3 text-[12px] text-ink leading-relaxed">
                {contract.clausulas}
              </div>
            </div>
          )}

          {/* Notas */}
          {contract.notas && (
            <div>
              <div className="text-[10px] text-muted uppercase tracking-wider mb-1.5">Notas</div>
              <div className="bg-[#10101c] hairline rounded-lg p-3 text-[12px] text-ink leading-relaxed">
                {contract.notas}
              </div>
            </div>
          )}

          {/* Acciones peligrosas */}
          <div className="pt-2 hairline-t">
            <Button variant="danger" size="sm" onClick={handleDelete}>Eliminar contrato</Button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
// ContractForm — modal para crear / editar
// ══════════════════════════════════════════════════════════
function ContractForm({ open, onClose, initial, state, onSave }) {
  const { TIPOS_CONTRATO, ESTADOS_CONTRATO } = window.CRMData;
  const empty = {
    numero: '', clienteId: '', clienteNombre: '',
    tipo: TIPOS_CONTRATO[0], estado: 'Activo',
    fechaInicio: '', fechaVence: '',
    monto: '', moneda: 'MXN', responsable: '',
    clausulas: '', notas: '',
  };
  const [form, setForm] = useStateCon(empty);
  const [errors, setErrors] = useStateCon({});

  useEffectCon(() => {
    if (open) setForm(initial ? { ...initial, monto: String(initial.monto) } : empty);
  }, [open, initial]);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const validate = () => {
    const e = {};
    if (!form.numero.trim()) e.numero = 'Requerido';
    if (!form.fechaVence)    e.fechaVence = 'Requerido';
    if (!form.clienteId)     e.clienteId = 'Selecciona un cliente';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = () => {
    if (!validate()) return;
    const contact = state.contacts.find(c => c.id === form.clienteId);
    onSave({
      ...form,
      id: initial?.id || 'ctr-' + Date.now(),
      monto: parseFloat(form.monto) || 0,
      clienteNombre: contact?.institution || contact?.name || form.clienteNombre,
      creadoEn: initial?.creadoEn || new Date().toISOString().slice(0,10),
    });
  };

  const clienteOpts = state.contacts
    .filter(c => c.institution || c.name)
    .map(c => ({ value: c.id, label: c.institution || c.name }))
    .sort((a,b) => a.label.localeCompare(b.label));

  return (
    <Modal open={open} onClose={onClose}
      title={initial ? 'Editar contrato' : 'Nuevo contrato'}
      subtitle={initial ? `Editando ${initial.numero}` : 'Completa los datos del contrato'}
      footer={<>
        <Button variant="outline" onClick={onClose}>Cancelar</Button>
        <Button variant="primary" onClick={handleSave}>{initial ? 'Guardar cambios' : 'Crear contrato'}</Button>
      </>}>
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Número de contrato" required className={errors.numero ? 'ring-1 ring-red-500 rounded-lg' : ''}>
            <TextInput value={form.numero} onChange={v=>set('numero',v)} placeholder="CTR-2026-001"/>
            {errors.numero && <span className="text-[10px] text-[#EF4444]">{errors.numero}</span>}
          </Field>
          <Field label="Tipo">
            <Select value={form.tipo} onChange={v=>set('tipo',v)}
              options={TIPOS_CONTRATO.map(t=>({value:t,label:t}))}/>
          </Field>
        </div>

        <Field label="Cliente" required>
          <Select value={form.clienteId} onChange={v=>set('clienteId',v)}
            placeholder="Selecciona un cliente…" options={clienteOpts}/>
          {errors.clienteId && <span className="text-[10px] text-[#EF4444]">{errors.clienteId}</span>}
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Estado">
            <Select value={form.estado} onChange={v=>set('estado',v)}
              options={ESTADOS_CONTRATO.map(e=>({value:e,label:e}))}/>
          </Field>
          <Field label="Responsable">
            <TextInput value={form.responsable} onChange={v=>set('responsable',v)} placeholder="Ana Martínez"/>
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Fecha de inicio">
            <TextInput type="date" value={form.fechaInicio} onChange={v=>set('fechaInicio',v)}/>
          </Field>
          <Field label="Fecha de vencimiento" required>
            <TextInput type="date" value={form.fechaVence} onChange={v=>set('fechaVence',v)}/>
            {errors.fechaVence && <span className="text-[10px] text-[#EF4444]">{errors.fechaVence}</span>}
          </Field>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <Field label="Monto" className="col-span-2">
            <TextInput type="number" value={form.monto} onChange={v=>set('monto',v)} placeholder="120000"/>
          </Field>
          <Field label="Moneda">
            <Select value={form.moneda} onChange={v=>set('moneda',v)}
              options={[{value:'MXN',label:'MXN'},{value:'USD',label:'USD'}]}/>
          </Field>
        </div>

        <Field label="Cláusulas clave">
          <Textarea value={form.clausulas} onChange={v=>set('clausulas',v)}
            placeholder="Términos importantes del contrato…" rows={3}/>
        </Field>

        <Field label="Notas">
          <Textarea value={form.notas} onChange={v=>set('notas',v)}
            placeholder="Observaciones internas…" rows={2}/>
        </Field>
      </div>
    </Modal>
  );
}

// ══════════════════════════════════════════════════════════
// Contracts — módulo principal (shell con tabs)
// ══════════════════════════════════════════════════════════
function Contracts({ state, dispatch }) {
  const [tab, setTab] = useStateCon('dashboard');
  const [openId, setOpenId] = useStateCon(null);
  const [formOpen, setFormOpen] = useStateCon(false);
  const [editContract, setEditContract] = useStateCon(null);

  const { semaforo } = window.CRMData;
  const rojos = state.contracts.filter(c => semaforo(c) === 'rojo').length;

  const tabs = [
    { id: 'dashboard',  label: 'Dashboard',   icon: 'dashboard' },
    { id: 'lista',      label: 'Contratos',    icon: 'contracts' },
    { id: 'porVencer',  label: 'Por vencer',   icon: 'alert',     badge: rojos },
    { id: 'reportes',   label: 'Reportes',     icon: 'bars' },
  ];

  const handleNew = () => { setEditContract(null); setFormOpen(true); };
  const handleEdit = (c) => { setEditContract(c); setFormOpen(true); setOpenId(null); };
  const handleSave = (contract) => {
    dispatch({ type: editContract ? 'EDIT_CONTRACT' : 'ADD_CONTRACT', contract });
    setFormOpen(false);
    setEditContract(null);
  };

  return (
    <div className="flex flex-col h-full fade-in">
      {/* Header */}
      <div className="px-5 pt-5 pb-0 hairline-b">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-[17px] font-semibold tracking-tight">Contratos</h1>
            <p className="text-[12px] text-muted">Gestión y seguimiento de contratos comerciales</p>
          </div>
          <Button variant="primary" icon="plus" onClick={handleNew}>Nuevo contrato</Button>
        </div>

        {/* Tabs */}
        <div className="flex gap-0 -mb-px">
          {tabs.map(t => (
            <button key={t.id} onClick={()=>setTab(t.id)}
              className={`flex items-center gap-1.5 px-4 py-2.5 text-[12.5px] font-medium border-b-2 transition-colors relative
                ${tab === t.id ? 'border-purple2 text-ink' : 'border-transparent text-muted hover:text-ink'}`}>
              <Icon name={t.icon} size={13}/>
              {t.label}
              {t.badge > 0 && (
                <span className="ml-0.5 bg-[#EF4444] text-white rounded-full text-[9px] font-bold min-w-[15px] h-[15px] flex items-center justify-center px-1">
                  {t.badge}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-y-auto">
        {tab === 'dashboard' && <ContractsDashboard state={state} onNav={setTab}/>}
        {tab === 'lista'     && <ContractsTable state={state} onOpen={setOpenId} onNew={handleNew}/>}
        {tab === 'porVencer' && <ContractsPorVencer state={state} onOpen={setOpenId}/>}
        {tab === 'reportes'  && <ContractsReportes state={state}/>}
      </div>

      {/* Detail drawer */}
      {openId && (
        <ContractDetail contractId={openId} state={state} dispatch={dispatch}
          onClose={()=>setOpenId(null)} onEdit={handleEdit}/>
      )}

      {/* Form modal */}
      <ContractForm open={formOpen} onClose={()=>{setFormOpen(false);setEditContract(null);}}
        initial={editContract} state={state} onSave={handleSave}/>
    </div>
  );
}
```

- [ ] **Paso 2: Confirmar que el archivo existe**

```bash
ls "src/contracts.jsx"
```

---

## Task 5: Modificar `src/app.jsx`

**Archivos:**
- Modificar: `src/app.jsx`

### 5a — Agregar casos al reducer

- [ ] **Paso 1: Agregar 3 casos en `appReducer` después del caso `ADD_PROJECT`**

Localizar:
```js
    case 'ADD_PROJECT':  return { ...state, projects: [action.project, ...state.projects] };
    case 'MOVE_TASK':
```

Reemplazar por:
```js
    case 'ADD_PROJECT':    return { ...state, projects: [action.project, ...state.projects] };
    case 'ADD_CONTRACT':   return { ...state, contracts: [action.contract, ...state.contracts] };
    case 'EDIT_CONTRACT':  return { ...state, contracts: state.contracts.map(c => c.id === action.contract.id ? action.contract : c) };
    case 'DELETE_CONTRACT':return { ...state, contracts: state.contracts.filter(c => c.id !== action.id) };
    case 'MOVE_TASK':
```

### 5b — Agregar `contracts` al estado inicial

- [ ] **Paso 2: Actualizar el estado inicial en la función `App`**

Localizar:
```js
  const [state, dispatch] = useReducer(appReducer, {
    contacts: CRMData.CONTACTS,
    deals:    CRMData.DEALS,
    activities: CRMData.ACTIVITIES,
    surveys:  CRMData.SURVEYS,
    projects: CRMData.PROJECTS,
  });
```

Reemplazar por:
```js
  const [state, dispatch] = useReducer(appReducer, {
    contacts:  CRMData.CONTACTS,
    deals:     CRMData.DEALS,
    activities:CRMData.ACTIVITIES,
    surveys:   CRMData.SURVEYS,
    projects:  CRMData.PROJECTS,
    contracts: CRMData.CONTRACTS,
  });
```

### 5c — Agregar la ruta `contracts`

- [ ] **Paso 3: Agregar el bloque de ruta dentro de `<main>`**

Localizar:
```jsx
        {route === 'reports'   && <Reports state={state}/>}
```

Reemplazar por:
```jsx
        {route === 'reports'   && <Reports state={state}/>}
        {route === 'contracts' && <Contracts state={state} dispatch={dispatch}/>}
```

### 5d — Agregar entrada en sidebar y badge

- [ ] **Paso 4: Agregar `contracts` al array `items` en `Sidebar`**

Localizar:
```js
    { id:'pipeline',  label:'Pipeline',  icon:'pipeline' },
    { id:'projects',  label:'Proyectos', icon:'projects' },
```

Reemplazar por:
```js
    { id:'pipeline',   label:'Pipeline',   icon:'pipeline'  },
    { id:'contracts',  label:'Contratos',  icon:'contracts' },
    { id:'projects',   label:'Proyectos',  icon:'projects'  },
```

- [ ] **Paso 5: Agregar prop `badges` a la función `Sidebar`**

Localizar:
```js
function Sidebar({ route, onNav, onNewDeal, onClose }) {
```

Reemplazar por:
```js
function Sidebar({ route, onNav, onNewDeal, onClose, badges = {} }) {
```

- [ ] **Paso 6: Renderizar badge en cada item del sidebar**

Localizar el fragmento del `nav-item` con el indicador activo:
```jsx
            <Icon name={it.icon} size={15}/>
            <span>{it.label}</span>
            {route===it.id && <span className="ml-auto w-1 h-4 rounded-full bg-purple2"/>}
```

Reemplazar por:
```jsx
            <Icon name={it.icon} size={15}/>
            <span>{it.label}</span>
            {route===it.id
              ? <span className="ml-auto w-1 h-4 rounded-full bg-purple2"/>
              : badges[it.id] > 0 && (
                  <span className="ml-auto bg-[#EF4444] text-white rounded-full text-[9px] font-bold min-w-[15px] h-[15px] flex items-center justify-center px-1">
                    {badges[it.id]}
                  </span>
                )
            }
```

- [ ] **Paso 7: Calcular badges en `App` antes del `return`**

Localizar en `App`:
```js
  const nav = (r) => { setRoute(r); setOpenContact(null); setOpenDeal(null); setMobileNav(false); };
```

Reemplazar por:
```js
  const nav = (r) => { setRoute(r); setOpenContact(null); setOpenDeal(null); setMobileNav(false); };
  const contractBadges = { contracts: (state.contracts || []).filter(c => window.CRMData.semaforo && window.CRMData.semaforo(c) === 'rojo').length };
```

- [ ] **Paso 8: Pasar `badges` a las dos instancias de `Sidebar`**

Localizar primera instancia (sidebar desktop):
```jsx
        <Sidebar route={route} onNav={nav} onNewDeal={()=>showNewDeal()}/>
```

Reemplazar por:
```jsx
        <Sidebar route={route} onNav={nav} onNewDeal={()=>showNewDeal()} badges={contractBadges}/>
```

Localizar segunda instancia (sidebar mobile):
```jsx
            <Sidebar route={route} onNav={nav} onNewDeal={()=>{showNewDeal(); setMobileNav(false);}} onClose={()=>setMobileNav(false)}/>
```

Reemplazar por:
```jsx
            <Sidebar route={route} onNav={nav} onNewDeal={()=>{showNewDeal(); setMobileNav(false);}} onClose={()=>setMobileNav(false)} badges={contractBadges}/>
```

### 5e — Agregar banner de alertas

- [ ] **Paso 9: Agregar estado `bannerVisible` en `App`**

Localizar:
```js
  const [mobileNav, setMobileNav] = useStateA(false);
```

Reemplazar por:
```js
  const [mobileNav, setMobileNav] = useStateA(false);
  const [bannerVisible, setBannerVisible] = useStateA(() =>
    (CRMData.CONTRACTS || []).filter(c => CRMData.semaforo && CRMData.semaforo(c) === 'rojo').length > 0
  );
```

- [ ] **Paso 10: Renderizar el banner sobre `<main>`**

Localizar:
```jsx
      <main className="flex-1 min-w-0 overflow-y-auto">
```

Reemplazar por:
```jsx
      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
        {bannerVisible && (
          <div className="shrink-0 flex items-center justify-between px-4 py-2.5 gap-3"
               style={{ background: '#1a0a0a', borderBottom: '1px solid #ef444444' }}>
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="text-[14px] shrink-0">🔴</span>
              <div className="min-w-0">
                <span className="text-[12px] font-semibold text-[#EF4444]">
                  {contractBadges.contracts} contrato{contractBadges.contracts !== 1 ? 's' : ''} requiere{contractBadges.contracts === 1 ? '' : 'n'} atención inmediata
                </span>
                <span className="text-[11px] text-muted ml-2">Vence en menos de 30 días</span>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button onClick={()=>{ nav('contracts'); }}
                className="text-[11px] font-medium text-white bg-[#EF4444] hover:bg-[#dc2626] px-3 py-1 rounded-md transition-colors">
                Ver contratos
              </button>
              <button onClick={()=>setBannerVisible(false)}
                className="text-muted hover:text-ink p-1 rounded">
                <Icon name="x" size={14}/>
              </button>
            </div>
          </div>
        )}
      <main className="flex-1 min-w-0 overflow-y-auto">
```

- [ ] **Paso 11: Cerrar el nuevo `<div>` envolvente**

Localizar el cierre del `<main>` actual:
```jsx
      </main>
```
(el primer `</main>` después del bloque de rutas, antes de los overlays de `openContact`, `openDeal`, `NewDealModal`)

Reemplazar por:
```jsx
      </main>
      </div>
```

---

## Task 6: Actualizar `CRM Gestum.html` y verificar

**Archivos:**
- Modificar: `CRM Gestum.html`

- [ ] **Paso 1: Agregar 3 `<script>` tags en el orden correcto**

Localizar:
```html
  <script type="text/babel" src="src/data.jsx?v=2"></script>
  <script type="text/babel" src="src/projects_data.jsx?v=2"></script>
```

Reemplazar por:
```html
  <script type="text/babel" src="src/data.jsx?v=2"></script>
  <script type="text/babel" src="src/contracts_data.jsx?v=1"></script>
  <script type="text/babel" src="src/projects_data.jsx?v=2"></script>
```

Luego localizar:
```html
  <script type="text/babel" src="src/reports.jsx?v=2"></script>
  <script type="text/babel" src="src/app.jsx?v=2"></script>
```

Reemplazar por:
```html
  <script type="text/babel" src="src/reports.jsx?v=2"></script>
  <script type="text/babel" src="src/contracts_tabs.jsx?v=1"></script>
  <script type="text/babel" src="src/contracts.jsx?v=1"></script>
  <script type="text/babel" src="src/app.jsx?v=2"></script>
```

- [ ] **Paso 2: Verificar que Python server está corriendo**

```bash
curl -s -o /dev/null -w "%{http_code}" http://localhost:8765/
```
Esperado: `200`. Si no corre, ejecutar: `python server.py` en el directorio del proyecto.

- [ ] **Paso 3: Abrir el CRM en el navegador**

Abrir: http://localhost:8765/

- [ ] **Paso 4: Verificar sidebar**

Confirmar que el menú lateral tiene la entrada **"Contratos"** entre Pipeline y Proyectos, con un badge rojo `2` (hay 2 contratos en rojo en los datos de muestra).

- [ ] **Paso 5: Verificar banner**

Confirmar que aparece un banner rojo en la parte superior diciendo "2 contratos requieren atención inmediata".

- [ ] **Paso 6: Verificar Dashboard tab**

Navegar a Contratos → pestaña Dashboard. Confirmar:
- 4 KPI cards visibles (activos, valor, por vencer, vencidos)
- Gráfica de barras por tipo
- Donut de estado del portafolio
- Top clientes por valor
- Grid de semaforización con los contratos rojos/amarillos

- [ ] **Paso 7: Verificar pestaña Contratos**

Clic en pestaña "Contratos". Confirmar:
- Tabla con 8 filas, puntos de color en la primera columna
- Los contratos CTR-2026-001 y CTR-2025-009 tienen punto rojo brillante
- Buscador filtra al escribir
- Dropdowns de filtro funcionan
- Clic en fila abre el panel de detalle lateral

- [ ] **Paso 8: Verificar pestaña Por vencer**

Clic en pestaña "Por vencer". Confirmar:
- Sección roja expandida con 2 contratos
- Sección amarilla expandida con 2 contratos
- Sección blanca colapsada con los restantes
- Cada tarjeta muestra días restantes

- [ ] **Paso 9: Verificar pestaña Reportes**

Clic en "Reportes". Confirmar:
- 4 tablas de reporte visibles
- Botón "CSV" en cada tabla descarga un archivo .csv

- [ ] **Paso 10: Verificar formulario**

Clic en "Nuevo contrato". Confirmar:
- Modal abre con todos los campos
- Intentar guardar sin llenar número → muestra error de validación
- Llenar campos, clic "Crear contrato" → aparece en la tabla

- [ ] **Paso 11: Verificar editar y eliminar**

- Abrir un contrato en detalle, clic "Editar" → modal precargado con datos
- Guardar cambios → se reflejan en la tabla
- Abrir detalle, clic "Eliminar contrato" → confirm dialog → se elimina de la lista

- [ ] **Paso 12: Verificar en mobile**

Reducir ventana a ~375px. Confirmar:
- Sidebar colapsa, botón menú visible en top bar
- Tabs del módulo se muestran con scroll horizontal si es necesario
- KPI cards usan grid de 2 columnas en mobile
- Panel de detalle ocupa ancho completo

---

## Resumen de componentes expuestos globalmente

Los siguientes componentes de `contracts.jsx` y `contracts_tabs.jsx` son accesibles via `window` gracias al runtime de Babel (se definen a nivel global sin `export`). No requieren `Object.assign(window, ...)`.

| Componente | Archivo |
|---|---|
| `ContractsDashboard` | contracts_tabs.jsx |
| `ContractsTable`     | contracts_tabs.jsx |
| `ContractsPorVencer` | contracts_tabs.jsx |
| `ContractsReportes`  | contracts_tabs.jsx |
| `SemaforoDot`        | contracts_tabs.jsx |
| `EstadoBadge`        | contracts_tabs.jsx |
| `Contracts`          | contracts.jsx |
| `ContractDetail`     | contracts.jsx |
| `ContractForm`       | contracts.jsx |
