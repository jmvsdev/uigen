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
  const glow = s === 'rojo' || s === 'amarillo';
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
    'Activo':        '#10B981',
    'Por renovar':   '#F59E0B',
    'En renovación': '#3B82F6',
    'Vencido':       '#EF4444',
    'Cancelado':     '#8888AA',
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

  const activos   = contracts.filter(c => c.estado === 'Activo' || c.estado === 'En renovación');
  const rojos     = contracts.filter(c => semaforo(c) === 'rojo');
  const amarillos = contracts.filter(c => semaforo(c) === 'amarillo');
  const vencidos  = contracts.filter(c => c.estado === 'Vencido');
  const valorTotal = activos.reduce((a, c) => a + c.monto, 0);

  // Distribución por tipo
  const porTipo = TIPOS_CONTRATO.map(tipo => {
    const cs = activos.filter(c => c.tipo === tipo);
    return { tipo, count: cs.length, valor: cs.reduce((a, c) => a + c.monto, 0) };
  }).filter(t => t.count > 0).sort((a, b) => b.valor - a.valor);
  const maxValor = Math.max(...porTipo.map(t => t.valor), 1);

  // Estado del portafolio para donut (conic-gradient)
  const estadoCounts = [
    { label: 'Activo',        count: contracts.filter(c => c.estado === 'Activo').length,        color: '#10B981' },
    { label: 'En renovación', count: contracts.filter(c => c.estado === 'En renovación').length,  color: '#3B82F6' },
    { label: 'Por renovar',   count: contracts.filter(c => c.estado === 'Por renovar').length,    color: '#F59E0B' },
    { label: 'Vencido',       count: contracts.filter(c => c.estado === 'Vencido').length,        color: '#EF4444' },
    { label: 'Cancelado',     count: contracts.filter(c => c.estado === 'Cancelado').length,      color: '#8888AA' },
  ].filter(e => e.count > 0);
  const totalPortafolio = estadoCounts.reduce((a, e) => a + e.count, 0) || 1;
  let deg = 0;
  const conicParts = estadoCounts.map(e => {
    const pct = (e.count / totalPortafolio) * 100;
    const part = `${e.color} ${deg.toFixed(1)}% ${(deg + pct).toFixed(1)}%`;
    deg += pct;
    return part;
  });

  // Top 5 clientes por suma de contratos activos
  const porCliente = {};
  activos.forEach(c => {
    if (!porCliente[c.clienteId]) porCliente[c.clienteId] = { nombre: c.clienteNombre, valor: 0, count: 0 };
    porCliente[c.clienteId].valor += c.monto;
    porCliente[c.clienteId].count += 1;
  });
  const topClientes = Object.values(porCliente).sort((a, b) => b.valor - a.valor).slice(0, 5);

  // Contratos urgentes para grid de semaforización
  const urgentes = [
    ...rojos.sort((a, b) => diasRestantes(a.fechaVence) - diasRestantes(b.fechaVence)),
    ...amarillos.sort((a, b) => diasRestantes(a.fechaVence) - diasRestantes(b.fechaVence)),
  ].slice(0, 6);

  const kpis = [
    { label: 'Contratos activos',    value: activos.length,           sub: `de ${contracts.length} totales`,               color: '#10B981',  border: '#2A2A45' },
    { label: 'Valor vigente',        value: fmtMxShort(valorTotal),   sub: 'MXN total',                                     color: '#7C3AED',  border: '#2A2A45' },
    { label: 'Por vencer <30d',      value: rojos.length,             sub: rojos.length > 0 ? '⚠ Atención requerida' : 'Sin urgencias',   color: rojos.length > 0 ? '#EF4444' : '#8888AA', border: rojos.length > 0 ? '#EF444433' : '#2A2A45' },
    { label: 'Vencidos sin renovar', value: vencidos.length,          sub: vencidos.length > 0 ? '🔴 Acción urgente' : 'Sin vencidos',    color: vencidos.length > 0 ? '#EF4444' : '#8888AA', border: vencidos.length > 0 ? '#EF444433' : '#2A2A45' },
  ];

  const tcolors = ['#7C3AED', '#10B981', '#3B82F6', '#F59E0B', '#8888AA'];
  const bcolors = ['#370850', '#0a2a20', '#001a33', '#1a1500', '#12121f'];

  return (
    <div className="p-5 space-y-4 max-w-[1440px] mx-auto">

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {kpis.map(k => (
          <div key={k.label} className="bg-card rounded-lg p-4 relative overflow-hidden"
               style={{ border: `1px solid ${k.border}` }}>
            <div className="absolute top-0 left-0 w-full h-[2px]" style={{ background: k.color }}/>
            <div className="text-[10px] uppercase tracking-wider text-muted font-medium">{k.label}</div>
            <div className="text-[26px] font-semibold mt-1 tabular-nums leading-none" style={{ color: k.color }}>{k.value}</div>
            <div className="text-[10px] text-muted mt-1">{k.sub}</div>
          </div>
        ))}
      </div>

      {/* Gráficas */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">

        {/* Distribución por tipo */}
        <div className="bg-card hairline rounded-lg p-4">
          <div className="text-[11px] font-medium text-ink mb-3">Distribución por tipo</div>
          <div className="space-y-2.5">
            {porTipo.length === 0
              ? <div className="text-[11px] text-muted">Sin contratos activos</div>
              : porTipo.map(t => (
                <div key={t.tipo}>
                  <div className="flex justify-between text-[11px] text-ink mb-1">
                    <span>{t.tipo}</span>
                    <span className="text-muted">{t.count} · {fmtMxShort(t.valor)}</span>
                  </div>
                  <div className="bg-[#2A2A45] rounded-full h-[5px]">
                    <div style={{ width: `${(t.valor / maxValor) * 100}%`, background: '#7C3AED', height: '100%', borderRadius: 9999 }}/>
                  </div>
                </div>
              ))
            }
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
              }}>{totalPortafolio}</div>
            </div>
            <div className="space-y-1.5">
              {estadoCounts.map(e => (
                <div key={e.label} className="flex items-center gap-2 text-[10px] text-ink">
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: e.color, display: 'inline-block', flexShrink: 0 }}/>
                  <span className="flex-1">{e.label}</span>
                  <span className="text-muted">{e.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Top clientes */}
        <div className="bg-card hairline rounded-lg p-4">
          <div className="text-[11px] font-medium text-ink mb-3">Top clientes por valor</div>
          <div className="space-y-2">
            {topClientes.length === 0
              ? <div className="text-[11px] text-muted">Sin contratos activos</div>
              : topClientes.map((cl, i) => {
                const initials = cl.nombre.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase();
                return (
                  <div key={cl.nombre} className="flex items-center justify-between">
                    <div className="flex items-center gap-2 min-w-0">
                      <div style={{
                        width: 24, height: 24, borderRadius: '50%', background: bcolors[i % 5],
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 9, fontWeight: 700, color: tcolors[i % 5], flexShrink: 0,
                      }}>{initials}</div>
                      <span className="text-[10px] text-ink truncate" title={cl.nombre}>
                        {cl.nombre.split(' ').slice(0, 3).join(' ')}
                      </span>
                    </div>
                    <span className="text-[10px] font-semibold text-purple2 shrink-0 ml-2">{fmtMxShort(cl.valor)}</span>
                  </div>
                );
              })
            }
          </div>
        </div>
      </div>

      {/* Semaforización */}
      <div className="bg-card hairline rounded-lg p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="text-[11px] font-medium text-ink">Semaforización — fechas críticas</div>
          {contracts.filter(c => semaforo(c) !== 'verde' && semaforo(c) !== 'gris').length > 6 && (
            <button onClick={() => onNav && onNav('porVencer')}
              className="text-[10px] text-purple2 hover:underline">Ver todos →</button>
          )}
        </div>
        {urgentes.length === 0
          ? <div className="text-[11px] text-muted py-4 text-center">✅ Todos los contratos están al día (más de 60 días)</div>
          : (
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
          )
        }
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
    if (fTipo   && c.tipo   !== fTipo)   return false;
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

  const colBase  = 'text-[11px] text-muted uppercase tracking-wider font-medium px-3 py-2';
  const cellBase = 'px-3 py-2.5 text-[12px]';
  const cols     = '12px 1fr 130px 100px 90px 110px 40px';

  return (
    <div className="p-5 max-w-[1440px] mx-auto">
      {/* Filtros */}
      <div className="flex flex-wrap gap-2 mb-4">
        <div className="relative flex-1 min-w-[180px] max-w-[320px]">
          <Icon name="search" size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted"/>
          <input value={q} onChange={e => setQ(e.target.value)}
            placeholder="Buscar número, cliente, tipo…"
            className={inputCls + ' !pl-8 !py-1.5 text-[12px]'}/>
        </div>
        <select value={fTipo} onChange={e => setFTipo(e.target.value)}
          className={inputCls + ' !py-1.5 text-[12px] w-auto'}>
          <option value="">Todos los tipos</option>
          {TIPOS_CONTRATO.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select value={fEstado} onChange={e => setFEstado(e.target.value)}
          className={inputCls + ' !py-1.5 text-[12px] w-auto'}>
          <option value="">Todos los estados</option>
          {ESTADOS_CONTRATO.map(e => <option key={e} value={e}>{e}</option>)}
        </select>
        <select value={fResp} onChange={e => setFResp(e.target.value)}
          className={inputCls + ' !py-1.5 text-[12px] w-auto'}>
          <option value="">Todos los responsables</option>
          {responsables.map(r => <option key={r} value={r}>{r}</option>)}
        </select>
        <div className="text-[11px] text-muted self-center ml-auto">{filtered.length} contratos</div>
      </div>

      {/* Tabla */}
      <div className="bg-card hairline rounded-lg overflow-hidden">
        <div className="grid hairline-b" style={{ gridTemplateColumns: cols }}>
          <div className={colBase}/>
          <div className={colBase}>Contrato / Cliente</div>
          <div className={colBase}>Fechas</div>
          <div className={colBase}>Tipo</div>
          <div className={colBase}>Monto</div>
          <div className={colBase}>Estado</div>
          <div className={colBase}/>
        </div>

        {filtered.length === 0
          ? <EmptyState icon="search" title="Sin resultados" subtitle="Ajusta los filtros de búsqueda"/>
          : filtered.map(c => {
            const s = semaforo(c);
            const color = SEMAFORO_COLOR[s];
            return (
              <div key={c.id}
                className="grid items-center hairline-b last:border-0 cursor-pointer hover:bg-[#17172a] transition-colors"
                style={{ gridTemplateColumns: cols }}
                onClick={() => onOpen(c.id)}>
                <div className="px-3 py-3 flex items-center">
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: color, boxShadow: s !== 'verde' && s !== 'gris' ? `0 0 4px ${color}` : 'none' }}/>
                </div>
                <div className={cellBase}>
                  <div className="font-medium text-ink">{c.numero}</div>
                  <div className="text-[11px] text-muted truncate">{c.clienteNombre}</div>
                </div>
                <div className={cellBase}>
                  <div className="text-muted text-[11px]">{fmtDateShort(c.fechaInicio)}</div>
                  <div className="text-[11px]" style={{ color }}>{fmtDateShort(c.fechaVence)}</div>
                </div>
                <div className={cellBase + ' text-muted'}>{c.tipo}</div>
                <div className={cellBase + ' font-medium tabular-nums'}>{fmtMx(c.monto)}</div>
                <div className={cellBase}><EstadoBadge estado={c.estado}/></div>
                <div className={cellBase + ' flex items-center'}>
                  <Icon name="chevron" size={14} className="text-muted"/>
                </div>
              </div>
            );
          })
        }
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════
// TAB 3 — Por vencer
// ══════════════════════════════════════════════════════════
function ContractsPorVencer({ state, onOpen }) {
  const { semaforo, diasRestantes, fmtDiasRestantes, fmtMx } = window.CRMData;
  const [openSections, setOpenSections] = useStateCT({ rojo: true, amarillo: true, verde: false });

  const rojos     = state.contracts.filter(c => semaforo(c) === 'rojo')
                     .sort((a, b) => diasRestantes(a.fechaVence) - diasRestantes(b.fechaVence));
  const amarillos = state.contracts.filter(c => semaforo(c) === 'amarillo')
                     .sort((a, b) => diasRestantes(a.fechaVence) - diasRestantes(b.fechaVence));
  const otros     = state.contracts.filter(c => ['verde', 'gris'].includes(semaforo(c)));

  const toggle = key => setOpenSections(prev => ({ ...prev, [key]: !prev[key] }));

  const { buildAlertaEmail, buildAlertaEmailBulk } = window.CRMData;

  const Section = ({ title, contracts, color, sKey }) => (
    <div className="bg-card hairline rounded-lg overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 hover:bg-[#17172a] transition-colors">
        <button onClick={() => toggle(sKey)} className="flex items-center gap-2.5 flex-1 min-w-0">
          <div style={{ width: 10, height: 10, borderRadius: '50%', background: color, flexShrink: 0, boxShadow: sKey !== 'verde' ? `0 0 5px ${color}` : 'none' }}/>
          <span className="text-[12px] font-medium text-ink">{title}</span>
          <span className="text-[10px] text-muted bg-[#2A2A45] px-2 py-0.5 rounded-full">{contracts.length}</span>
        </button>
        <div className="flex items-center gap-2">
          {sKey !== 'verde' && contracts.length > 0 && (
            <a href={buildAlertaEmailBulk(contracts)}
               className="flex items-center gap-1 text-[10.5px] font-semibold px-2 py-1 rounded whitespace-nowrap"
               style={{ background: color + '22', color }}
               onClick={e => e.stopPropagation()}>
              <Icon name="mail" size={11}/>Notificar todos
            </a>
          )}
          <Icon name="chevronDown" size={14} className={`text-muted transition-transform ${openSections[sKey] ? 'rotate-180' : ''}`}/>
        </div>
      </div>
      {openSections[sKey] && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 px-4 pb-4">
          {contracts.length === 0
            ? <div className="col-span-full text-[11px] text-muted py-2">Sin contratos en esta categoría</div>
            : contracts.map(c => {
              const dias = diasRestantes(c.fechaVence);
              return (
                <div key={c.id} className="rounded-lg p-3"
                     style={{ background: color + '11', border: `1px solid ${color}33` }}>
                  <div className="cursor-pointer hover:opacity-80 transition-opacity" onClick={() => onOpen(c.id)}>
                    <div className="text-[11px] font-semibold text-ink">{c.numero}</div>
                    <div className="text-[10px] text-muted truncate mb-2">{c.clienteNombre}</div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[10px]" style={{ color }}>{fmtDiasRestantes(dias)}</span>
                      <span className="text-[10px] font-medium text-ink">{fmtMx(c.monto)}</span>
                    </div>
                    <EstadoBadge estado={c.estado}/>
                  </div>
                  <div className="mt-2.5 pt-2 flex items-center gap-1.5 hairline-t">
                    <button onClick={() => onOpen(c.id)}
                            className="flex-1 text-[10px] font-medium py-1 rounded text-muted hover:text-ink hover:bg-[#1f1f33] transition-colors text-center">
                      Ver detalle
                    </button>
                    <a href={buildAlertaEmail(c, dias)}
                       className="flex-1 flex items-center justify-center gap-1 text-[10px] font-semibold py-1 rounded whitespace-nowrap"
                       style={{ background: color + '22', color }}>
                      <Icon name="mail" size={10}/>
                      {diasRestantes(c.fechaVence) < 0 ? 'Vencido' : dias <= 30 ? 'Enviar urgente' : 'Notificar'}
                    </a>
                  </div>
                </div>
              );
            })
          }
        </div>
      )}
    </div>
  );

  return (
    <div className="p-5 max-w-[1440px] mx-auto space-y-3">
      <Section title="🔴 Urgente — menos de 30 días" contracts={rojos}     color="#EF4444" sKey="rojo"/>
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
  const valorTotal = contracts.reduce((a, c) => a + c.monto, 0) || 1;

  // R1: por estado
  const reporte1 = ESTADOS_CONTRATO.map(est => {
    const cs = contracts.filter(c => c.estado === est);
    return { estado: est, count: cs.length, valor: cs.reduce((a, c) => a + c.monto, 0) };
  }).filter(r => r.count > 0);

  // R2: vencimientos próximos
  const en30 = contracts.filter(c => { const d = diasRestantes(c.fechaVence); return d >= 0 && d <= 30; });
  const en60 = contracts.filter(c => { const d = diasRestantes(c.fechaVence); return d > 30 && d <= 60; });
  const en90 = contracts.filter(c => { const d = diasRestantes(c.fechaVence); return d > 60 && d <= 90; });

  // R3: por cliente
  const porCliente = {};
  contracts.forEach(c => {
    if (!porCliente[c.clienteId]) porCliente[c.clienteId] = { nombre: c.clienteNombre, count: 0, valor: 0 };
    porCliente[c.clienteId].count += 1;
    porCliente[c.clienteId].valor += c.monto;
  });
  const reporte3 = Object.values(porCliente).sort((a, b) => b.valor - a.valor);

  // R4: por tipo
  const reporte4 = TIPOS_CONTRATO.map(tipo => {
    const cs = contracts.filter(c => c.tipo === tipo);
    return { tipo, count: cs.length, valor: cs.reduce((a, c) => a + c.monto, 0) };
  }).filter(r => r.count > 0).sort((a, b) => b.valor - a.valor);

  const thCls = 'text-[10px] text-muted uppercase tracking-wider font-medium px-3 py-2 text-left';
  const tdCls = 'px-3 py-2.5 text-[12px] text-ink';

  const ReportCard = ({ title, onExport, children }) => (
    <div className="bg-card hairline rounded-lg overflow-hidden">
      <div className="px-4 py-3 hairline-b flex items-center justify-between">
        <div className="text-[12px] font-medium text-ink">{title}</div>
        <Button size="sm" variant="outline" icon="download" onClick={onExport}>CSV</Button>
      </div>
      {children}
    </div>
  );

  return (
    <div className="p-5 max-w-[1440px] mx-auto space-y-5">

      {/* R1: Por estado */}
      <ReportCard title="Contratos por estado"
        onExport={() => exportCSV('contratos-por-estado.csv', [
          ['Estado', 'Cantidad', 'Valor MXN', '% del total'],
          ...reporte1.map(r => [r.estado, r.count, r.valor, ((r.valor / valorTotal) * 100).toFixed(1) + '%']),
        ])}>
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
                <td className={tdCls}>{((r.valor / valorTotal) * 100).toFixed(1)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </ReportCard>

      {/* R2: Vencimientos próximos */}
      <ReportCard title="Vencimientos próximos"
        onExport={() => exportCSV('vencimientos.csv', [
          ['Período', 'Número', 'Cliente', 'Vencimiento', 'Monto MXN'],
          ...en30.map(c => ['≤30 días', c.numero, c.clienteNombre, c.fechaVence, c.monto]),
          ...en60.map(c => ['31-60 días', c.numero, c.clienteNombre, c.fechaVence, c.monto]),
          ...en90.map(c => ['61-90 días', c.numero, c.clienteNombre, c.fechaVence, c.monto]),
        ])}>
        <table className="w-full">
          <thead><tr className="hairline-b bg-[#10101c]">
            <th className={thCls}>Período</th>
            <th className={thCls}>Contratos</th>
            <th className={thCls}>Valor</th>
          </tr></thead>
          <tbody>
            <tr className="hairline-b">
              <td className={tdCls}><span className="text-[#EF4444]">≤ 30 días</span></td>
              <td className={tdCls}>{en30.length}</td>
              <td className={tdCls + ' tabular-nums'}>{fmtMx(en30.reduce((a, c) => a + c.monto, 0))}</td>
            </tr>
            <tr className="hairline-b">
              <td className={tdCls}><span className="text-[#F59E0B]">31 – 60 días</span></td>
              <td className={tdCls}>{en60.length}</td>
              <td className={tdCls + ' tabular-nums'}>{fmtMx(en60.reduce((a, c) => a + c.monto, 0))}</td>
            </tr>
            <tr>
              <td className={tdCls}><span className="text-[#8888AA]">61 – 90 días</span></td>
              <td className={tdCls}>{en90.length}</td>
              <td className={tdCls + ' tabular-nums'}>{fmtMx(en90.reduce((a, c) => a + c.monto, 0))}</td>
            </tr>
          </tbody>
        </table>
        {en30.length > 0 && (
          <div className="px-4 pb-3 pt-1">
            <div className="text-[10px] text-muted mb-1.5">Urgentes (≤30 días):</div>
            {en30.map(c => (
              <div key={c.id} className="text-[11px] text-ink py-0.5">
                {c.numero} · {c.clienteNombre} — vence {fmtDateShort(c.fechaVence)}
              </div>
            ))}
          </div>
        )}
      </ReportCard>

      {/* R3: Por cliente */}
      <ReportCard title="Valor por cliente"
        onExport={() => exportCSV('valor-por-cliente.csv', [
          ['#', 'Cliente', 'Contratos', 'Valor MXN'],
          ...reporte3.map((r, i) => [i + 1, r.nombre, r.count, r.valor]),
        ])}>
        <table className="w-full">
          <thead><tr className="hairline-b bg-[#10101c]">
            <th className={thCls}>#</th>
            <th className={thCls}>Cliente</th>
            <th className={thCls}>Contratos</th>
            <th className={thCls}>Valor total</th>
          </tr></thead>
          <tbody>
            {reporte3.map((r, i) => (
              <tr key={r.nombre} className="hairline-b last:border-0">
                <td className={tdCls + ' text-muted'}>{i + 1}</td>
                <td className={tdCls}><span className="block truncate max-w-[240px]">{r.nombre}</span></td>
                <td className={tdCls}>{r.count}</td>
                <td className={tdCls + ' tabular-nums font-medium text-purple2'}>{fmtMx(r.valor)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </ReportCard>

      {/* R4: Por tipo */}
      <ReportCard title="Distribución por tipo"
        onExport={() => exportCSV('contratos-por-tipo.csv', [
          ['Tipo', 'Cantidad', 'Valor MXN', '% del total'],
          ...reporte4.map(r => [r.tipo, r.count, r.valor, ((r.valor / valorTotal) * 100).toFixed(1) + '%']),
        ])}>
        <table className="w-full">
          <thead><tr className="hairline-b bg-[#10101c]">
            <th className={thCls}>Tipo</th>
            <th className={thCls}>Cantidad</th>
            <th className={thCls}>Valor</th>
            <th className={thCls}>% del total</th>
          </tr></thead>
          <tbody>
            {reporte4.map(r => (
              <tr key={r.tipo} className="hairline-b last:border-0">
                <td className={tdCls}>{r.tipo}</td>
                <td className={tdCls}>{r.count}</td>
                <td className={tdCls + ' tabular-nums'}>{fmtMx(r.valor)}</td>
                <td className={tdCls}>{((r.valor / valorTotal) * 100).toFixed(1)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </ReportCard>

    </div>
  );
}
