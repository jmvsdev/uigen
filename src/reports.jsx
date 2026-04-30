// Reports module — forecast, leaderboard, pipeline analytics, filters, print
const { useState: useStateR, useMemo: useMemoR } = React;

function Reports({ state }) {
  const { CRMData } = window;
  const { SELLERS, CITIES, INST_TYPES, fmtMx, fmtMxShort } = CRMData;

  // ── Global filters ─────────────────────────────────────
  const [filters, setFilters] = useStateR({
    from: '2025-11-01',
    to:   '2026-06-30',
    seller: 'all',
    type:   'all',
    city:   'all',
  });

  const inRange = (iso) => {
    if (!iso) return true;
    return iso >= filters.from && iso <= filters.to;
  };

  const filteredContacts = useMemoR(() => state.contacts.filter(c => {
    if (filters.type !== 'all' && c.type !== filters.type) return false;
    if (filters.city !== 'all' && c.city !== filters.city) return false;
    if (filters.seller !== 'all' && c.seller !== filters.seller) return false;
    return true;
  }), [state.contacts, filters]);

  const filteredContactIds = useMemoR(() => new Set(filteredContacts.map(c => c.id)), [filteredContacts]);

  const filteredDeals = useMemoR(() => state.deals.filter(d => {
    if (!filteredContactIds.has(d.contactId)) return false;
    if (filters.seller !== 'all' && d.seller !== filters.seller) return false;
    if (!inRange(d.createdAt)) return false;
    return true;
  }), [state.deals, filteredContactIds, filters]);

  const filteredActivities = useMemoR(() => state.activities.filter(a => {
    if (filters.seller !== 'all' && a.seller !== filters.seller) return false;
    if (!inRange((a.date||'').slice(0,10))) return false;
    return true;
  }), [state.activities, filters]);

  const resetFilters = () => setFilters({ from:'2025-11-01', to:'2026-06-30', seller:'all', type:'all', city:'all' });

  const printReport = () => window.print();

  return (
    <div className="p-5 max-w-[1440px] mx-auto fade-in" id="reports-root">
      <PageHeader
        title="Reportes y analytics"
        subtitle="Forecast, desempeño del equipo y salud del pipeline"
        actions={<>
          <Button variant="outline" icon="download" onClick={printReport}>Exportar PDF</Button>
        </>}
      />

      {/* Filters bar */}
      <div className="mt-4 bg-card hairline rounded-lg p-3 flex flex-wrap items-end gap-2.5 no-print">
        <FilterField label="Desde">
          <input type="date" value={filters.from} onChange={(e)=>setFilters({...filters, from:e.target.value})} className={inputCls + ' !py-1.5 w-[140px]'}/>
        </FilterField>
        <FilterField label="Hasta">
          <input type="date" value={filters.to} onChange={(e)=>setFilters({...filters, to:e.target.value})} className={inputCls + ' !py-1.5 w-[140px]'}/>
        </FilterField>
        <FilterField label="Vendedor">
          <select value={filters.seller} onChange={(e)=>setFilters({...filters, seller:e.target.value})} className={inputCls + ' !py-1.5 w-[170px] appearance-none'}>
            <option value="all">Todos</option>
            {SELLERS.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </FilterField>
        <FilterField label="Tipo">
          <select value={filters.type} onChange={(e)=>setFilters({...filters, type:e.target.value})} className={inputCls + ' !py-1.5 w-[170px] appearance-none'}>
            <option value="all">Todos</option>
            {INST_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </FilterField>
        <FilterField label="Ciudad">
          <select value={filters.city} onChange={(e)=>setFilters({...filters, city:e.target.value})} className={inputCls + ' !py-1.5 w-[150px] appearance-none'}>
            <option value="all">Todas</option>
            {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </FilterField>
        <button onClick={resetFilters} className="text-[11px] text-muted hover:text-ink underline-offset-2 hover:underline ml-auto">
          Restablecer filtros
        </button>
      </div>

      {/* Summary strip */}
      <SummaryStrip deals={filteredDeals} activities={filteredActivities}/>

      {/* Forecast */}
      <SectionCard title="Forecast de ventas" subtitle="Proyección ponderada por probabilidad, por mes y vendedor">
        <ForecastBlock deals={filteredDeals}/>
      </SectionCard>

      {/* Leaderboard */}
      <SectionCard title="Leaderboard de vendedores" subtitle="Desempeño del periodo filtrado">
        <Leaderboard deals={filteredDeals} activities={filteredActivities}/>
      </SectionCard>

      {/* Pipeline analytics */}
      <SectionCard title="Análisis de pipeline" subtitle="Tiempo por etapa, deals estancados y velocidad de cierre">
        <PipelineAnalytics deals={filteredDeals} activities={filteredActivities}/>
      </SectionCard>

      <div className="text-[10px] text-muted text-center mt-6 print-only hidden">
        Reporte generado {new Date().toLocaleString('es-MX')} · Gestum CRM
      </div>
    </div>
  );
}

function FilterField({ label, children }) {
  return (
    <div>
      <div className="text-[9.5px] uppercase tracking-wider text-muted font-medium mb-1">{label}</div>
      {children}
    </div>
  );
}

function SectionCard({ title, subtitle, children }) {
  return (
    <section className="mt-3 bg-card hairline rounded-lg p-4 report-section">
      <div className="mb-3">
        <h3 className="text-[13px] font-semibold">{title}</h3>
        {subtitle && <p className="text-[11px] text-muted mt-0.5">{subtitle}</p>}
      </div>
      {children}
    </section>
  );
}

function SummaryStrip({ deals, activities }) {
  const { fmtMxShort } = window.CRMData;
  const active = deals.filter(d => d.stage !== 'won' && d.stage !== 'lost');
  const won = deals.filter(d => d.stage === 'won');
  const lost = deals.filter(d => d.stage === 'lost');
  const weighted = active.reduce((a,d) => a + d.value * (d.probability/100), 0);
  const closeRate = (won.length + lost.length) ? Math.round(100 * won.length / (won.length + lost.length)) : 0;

  const stats = [
    { label:'Deals en rango',      value: deals.length, color:'#7C3AED' },
    { label:'Forecast ponderado',  value: fmtMxShort(weighted), color:'#10B981' },
    { label:'Valor ganado',        value: fmtMxShort(won.reduce((a,d)=>a+d.value,0)), color:'#3B82F6' },
    { label:'Tasa de cierre',      value: closeRate + '%', color:'#F59E0B' },
    { label:'Actividades',         value: activities.length, color:'#EF4444' },
  ];
  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-2.5 mt-3">
      {stats.map(s => (
        <div key={s.label} className="bg-card hairline rounded-lg p-3 relative overflow-hidden kpi-hover">
          <div className="absolute top-0 left-0 w-full h-[2px] kpi-bar" style={{ background: s.color }}/>
          <div className="text-[10px] uppercase tracking-wider text-muted font-medium">{s.label}</div>
          <div className="text-[20px] font-semibold mt-1 tabular-nums leading-none">{s.value}</div>
        </div>
      ))}
    </div>
  );
}

// ── Forecast ───────────────────────────────────────────────
function ForecastBlock({ deals }) {
  const { SELLERS, sellerById, fmtMx, fmtMxShort } = window.CRMData;

  // Use deal.expectedCloseAt if present, else createdAt + 60d
  const expectedMonth = (d) => {
    const iso = d.closeDate || d.createdAt || '2026-04-01';
    return iso.slice(0,7); // YYYY-MM
  };

  // Build next 6 months starting from current period
  const months = [];
  const startD = new Date('2026-01-01');
  for (let i=0; i<6; i++) {
    const dt = new Date(startD.getFullYear(), startD.getMonth()+i, 1);
    months.push({
      key: dt.toISOString().slice(0,7),
      label: dt.toLocaleDateString('es-MX', { month:'short' }).replace('.','')
    });
  }

  // Matrix[sellerId][monthKey] = weighted value
  const matrix = {};
  SELLERS.forEach(s => { matrix[s.id] = {}; months.forEach(m => matrix[s.id][m.key] = 0); });
  deals.filter(d => d.stage !== 'lost').forEach(d => {
    const mKey = expectedMonth(d);
    if (!months.find(m => m.key === mKey)) return;
    const weighted = d.value * (d.probability / 100);
    if (matrix[d.seller]) matrix[d.seller][mKey] = (matrix[d.seller][mKey] || 0) + weighted;
  });

  const monthTotals = months.map(m => SELLERS.reduce((a,s) => a + (matrix[s.id][m.key] || 0), 0));
  const maxMonth = Math.max(...monthTotals, 1);
  const grandTotal = monthTotals.reduce((a,b)=>a+b, 0);

  return (
    <div>
      {/* Chart */}
      <div className="mb-4">
        <div className="flex items-end gap-3 h-[180px] px-2">
          {months.map((m, i) => {
            let runningY = 0;
            const totalH = (monthTotals[i] / maxMonth) * 150;
            return (
              <div key={m.key} className="flex-1 flex flex-col items-center gap-1">
                <div className="text-[10px] text-muted tabular-nums">{fmtMxShort(monthTotals[i])}</div>
                <div className="w-full max-w-[60px] rounded-t overflow-hidden flex flex-col-reverse" style={{ height: Math.max(4, totalH) }}>
                  {SELLERS.map((s, si) => {
                    const v = matrix[s.id][m.key] || 0;
                    if (v === 0) return null;
                    const segH = (v / monthTotals[i]) * totalH;
                    return (
                      <div key={s.id} style={{ height: segH, background: s.color, opacity: 0.9 }}
                           title={`${s.name} · ${m.label}: ${fmtMxShort(v)}`}/>
                    );
                  })}
                </div>
                <div className="text-[10px] text-muted mt-0.5 uppercase">{m.label}</div>
              </div>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 mt-3 text-[10.5px] text-muted">
          {SELLERS.map(s => (
            <span key={s.id} className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm" style={{background: s.color}}/>{s.name}
            </span>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="hairline rounded-md overflow-hidden">
        <table className="w-full text-[12px]">
          <thead className="bg-[#0D0D14]">
            <tr>
              <th className="text-left px-3 py-2 text-[10px] uppercase tracking-wider text-muted font-medium">Vendedor</th>
              {months.map(m => (
                <th key={m.key} className="text-right px-3 py-2 text-[10px] uppercase tracking-wider text-muted font-medium">{m.label}</th>
              ))}
              <th className="text-right px-3 py-2 text-[10px] uppercase tracking-wider text-muted font-medium bg-[#0D0D14]">Total</th>
            </tr>
          </thead>
          <tbody>
            {SELLERS.map(s => {
              const row = months.map(m => matrix[s.id][m.key] || 0);
              const total = row.reduce((a,b)=>a+b,0);
              return (
                <tr key={s.id} className="hairline-t">
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-2">
                      <Avatar seller={s} size={22}/>
                      <span className="font-medium">{s.name}</span>
                    </div>
                  </td>
                  {row.map((v, i) => (
                    <td key={i} className="text-right px-3 py-2 tabular-nums text-muted">{v ? fmtMxShort(v) : '—'}</td>
                  ))}
                  <td className="text-right px-3 py-2 tabular-nums font-semibold">{total ? fmtMxShort(total) : '—'}</td>
                </tr>
              );
            })}
            <tr className="hairline-t bg-[#0D0D14]">
              <td className="px-3 py-2 text-[11px] uppercase tracking-wider text-muted font-medium">Total mes</td>
              {monthTotals.map((v, i) => (
                <td key={i} className="text-right px-3 py-2 tabular-nums font-semibold">{v ? fmtMxShort(v) : '—'}</td>
              ))}
              <td className="text-right px-3 py-2 tabular-nums font-semibold text-purple2">{fmtMxShort(grandTotal)}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── Leaderboard ────────────────────────────────────────────
function Leaderboard({ deals, activities }) {
  const { SELLERS, fmtMxShort, fmtMx } = window.CRMData;

  const rows = SELLERS.map(s => {
    const myDeals = deals.filter(d => d.seller === s.id);
    const won = myDeals.filter(d => d.stage === 'won');
    const lost = myDeals.filter(d => d.stage === 'lost');
    const active = myDeals.filter(d => d.stage !== 'won' && d.stage !== 'lost');
    const wonValue = won.reduce((a,d)=>a+d.value, 0);
    const pipelineValue = active.reduce((a,d)=>a+d.value, 0);
    const closeRate = (won.length + lost.length) ? Math.round(100 * won.length / (won.length + lost.length)) : 0;
    const acts = activities.filter(a => a.seller === s.id).length;
    // Score for ranking
    const score = wonValue * 0.4/1e6 + pipelineValue * 0.2/1e6 + closeRate * 0.5 + acts * 0.8;
    return { s, won, lost, active, wonValue, pipelineValue, closeRate, acts, score };
  }).sort((a,b) => b.score - a.score);

  const maxWon = Math.max(...rows.map(r => r.wonValue), 1);
  const maxActs = Math.max(...rows.map(r => r.acts), 1);

  return (
    <div className="hairline rounded-md overflow-hidden">
      <table className="w-full text-[12px]">
        <thead className="bg-[#0D0D14]">
          <tr>
            <th className="text-left px-3 py-2 w-8 text-[10px] uppercase tracking-wider text-muted font-medium">#</th>
            <th className="text-left px-3 py-2 text-[10px] uppercase tracking-wider text-muted font-medium">Vendedor</th>
            <th className="text-right px-3 py-2 text-[10px] uppercase tracking-wider text-muted font-medium">Cerrados</th>
            <th className="text-left px-3 py-2 text-[10px] uppercase tracking-wider text-muted font-medium">Valor ganado</th>
            <th className="text-right px-3 py-2 text-[10px] uppercase tracking-wider text-muted font-medium">Pipeline</th>
            <th className="text-right px-3 py-2 text-[10px] uppercase tracking-wider text-muted font-medium">Tasa cierre</th>
            <th className="text-left px-3 py-2 text-[10px] uppercase tracking-wider text-muted font-medium">Actividades</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            const medal = i === 0 ? '#F59E0B' : i === 1 ? '#8888AA' : i === 2 ? '#A97142' : null;
            return (
              <tr key={r.s.id} className="hairline-t row-hover hover:bg-[#1f1f33]">
                <td className="px-3 py-2">
                  {medal ? (
                    <div className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold text-white"
                         style={{ background: medal }}>{i+1}</div>
                  ) : <span className="text-muted text-[11px] tabular-nums">{i+1}</span>}
                </td>
                <td className="px-3 py-2">
                  <div className="flex items-center gap-2">
                    <Avatar seller={r.s} size={24}/>
                    <div>
                      <div className="font-medium">{r.s.name}</div>
                      <div className="text-[10px] text-muted">{r.active.length} deals activos</div>
                    </div>
                  </div>
                </td>
                <td className="text-right px-3 py-2 tabular-nums">
                  <span className="text-green2 font-semibold">{r.won.length}</span>
                  <span className="text-muted"> / </span>
                  <span className="text-[#EF4444]">{r.lost.length}</span>
                </td>
                <td className="px-3 py-2">
                  <div className="flex items-center gap-2">
                    <div className="tabular-nums font-semibold w-[70px] shrink-0">{fmtMxShort(r.wonValue)}</div>
                    <div className="flex-1 min-w-[60px]"><Progress value={(r.wonValue/maxWon)*100} color="#10B981"/></div>
                  </div>
                </td>
                <td className="text-right px-3 py-2 tabular-nums text-muted">{fmtMxShort(r.pipelineValue)}</td>
                <td className="text-right px-3 py-2 tabular-nums">
                  <span style={{color: r.closeRate>=60?'#10B981':r.closeRate>=30?'#F59E0B':'#EF4444'}}>{r.closeRate}%</span>
                </td>
                <td className="px-3 py-2">
                  <div className="flex items-center gap-2">
                    <div className="tabular-nums w-6 shrink-0">{r.acts}</div>
                    <div className="flex-1 min-w-[60px]"><Progress value={(r.acts/maxActs)*100} color={r.s.color}/></div>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// ── Pipeline analytics ─────────────────────────────────────
function PipelineAnalytics({ deals, activities }) {
  const { STAGES, contactById, sellerById, fmtMxShort, daysSince } = window.CRMData;

  // Avg days in stage — use daysInStage field per-deal, per stage
  const activeStages = STAGES.filter(s => s.id !== 'won' && s.id !== 'lost');
  const perStage = activeStages.map(st => {
    const inStage = deals.filter(d => d.stage === st.id);
    const avgDays = inStage.length
      ? Math.round(inStage.reduce((a,d) => a + (d.daysInStage ?? daysSince(d.createdAt) ?? 0), 0) / inStage.length)
      : 0;
    const value = inStage.reduce((a,d)=>a+d.value, 0);
    return { st, count: inStage.length, avgDays, value };
  });
  const maxAvg = Math.max(...perStage.map(r => r.avgDays), 1);

  // Stale deals: >14 days in current stage AND active
  const staleDeals = deals
    .filter(d => d.stage !== 'won' && d.stage !== 'lost')
    .filter(d => (d.daysInStage ?? daysSince(d.createdAt) ?? 0) > 14)
    .sort((a,b) => (b.daysInStage||0) - (a.daysInStage||0))
    .slice(0, 6);

  // Velocity: avg days from createdAt to won for won deals
  const won = deals.filter(d => d.stage === 'won');
  const velocityDays = won.length
    ? Math.round(won.reduce((a,d) => {
        const start = new Date(d.createdAt).getTime();
        const end = d.closeDate ? new Date(d.closeDate).getTime() : Date.now();
        return a + (end - start) / (1000*60*60*24);
      }, 0) / won.length)
    : null;

  const totalActive = deals.filter(d => d.stage !== 'won' && d.stage !== 'lost').length;
  const avgCycle = perStage.reduce((a,r)=>a+r.avgDays, 0);

  return (
    <div className="grid grid-cols-12 gap-3">
      {/* Stage timing chart */}
      <div className="col-span-12 lg:col-span-7 hairline rounded-md p-3 bg-[#0D0D14]">
        <div className="text-[11px] uppercase tracking-wider text-muted font-medium mb-3">Tiempo promedio por etapa</div>
        <div className="space-y-2.5">
          {perStage.map(r => (
            <div key={r.st.id} className="flex items-center gap-3">
              <div className="w-[120px] shrink-0">
                <div className="text-[11.5px] font-medium">{r.st.label}</div>
                <div className="text-[10px] text-muted">{r.count} deals</div>
              </div>
              <div className="flex-1 h-7 bg-panel hairline rounded-md overflow-hidden relative">
                <div className="h-full flex items-center px-2.5 text-[11px] font-medium tabular-nums text-white"
                     style={{ width: Math.max(8, (r.avgDays/maxAvg)*100) + '%', background: r.st.color, opacity: 0.9 }}>
                  {r.avgDays} días
                </div>
              </div>
              <div className="w-[80px] text-right text-[11px] text-muted tabular-nums shrink-0">{fmtMxShort(r.value)}</div>
            </div>
          ))}
        </div>
        <div className="hairline-t mt-3 pt-2.5 flex items-center justify-between text-[11px]">
          <span className="text-muted">Ciclo total promedio (suma de etapas)</span>
          <span className="font-semibold tabular-nums">{avgCycle} días</span>
        </div>
      </div>

      {/* Velocity KPIs */}
      <div className="col-span-12 lg:col-span-5 flex flex-col gap-3">
        <div className="hairline rounded-md p-3 bg-[#0D0D14]">
          <div className="text-[10.5px] uppercase tracking-wider text-muted font-medium">Velocidad de cierre</div>
          <div className="text-[24px] font-semibold mt-1 tabular-nums leading-none">
            {velocityDays !== null ? velocityDays : '—'} <span className="text-[13px] text-muted font-normal">días prom.</span>
          </div>
          <div className="text-[10.5px] text-muted mt-1">de creación a ganado · {won.length} deals cerrados</div>
        </div>
        <div className="hairline rounded-md p-3 bg-[#0D0D14]">
          <div className="text-[10.5px] uppercase tracking-wider text-muted font-medium">Deals activos</div>
          <div className="text-[24px] font-semibold mt-1 tabular-nums leading-none">{totalActive}</div>
          <div className="text-[10.5px] text-muted mt-1">{staleDeals.length} estancados (&gt;14d en etapa)</div>
        </div>
        <div className="hairline rounded-md p-3 bg-[#0D0D14]">
          <div className="text-[10.5px] uppercase tracking-wider text-muted font-medium">Actividades / deal</div>
          <div className="text-[24px] font-semibold mt-1 tabular-nums leading-none">
            {deals.length ? (activities.length / deals.length).toFixed(1) : '—'}
          </div>
          <div className="text-[10.5px] text-muted mt-1">{activities.length} actividades · {deals.length} deals</div>
        </div>
      </div>

      {/* Stale deals */}
      <div className="col-span-12 hairline rounded-md bg-[#0D0D14]">
        <div className="px-3 py-2 hairline-b flex items-center justify-between">
          <div>
            <div className="text-[12px] font-semibold">Deals estancados</div>
            <div className="text-[10px] text-muted">Más de 14 días sin avanzar de etapa</div>
          </div>
          <Chip color="#EF4444">{staleDeals.length}</Chip>
        </div>
        {staleDeals.length === 0 ? (
          <div className="px-3 py-6 text-center text-[11.5px] text-muted">Ningún deal estancado en el rango filtrado.</div>
        ) : (
          <table className="w-full text-[12px]">
            <thead>
              <tr className="hairline-b">
                <th className="text-left px-3 py-2 text-[10px] uppercase tracking-wider text-muted font-medium">Deal</th>
                <th className="text-left px-3 py-2 text-[10px] uppercase tracking-wider text-muted font-medium">Hospital</th>
                <th className="text-left px-3 py-2 text-[10px] uppercase tracking-wider text-muted font-medium">Etapa</th>
                <th className="text-right px-3 py-2 text-[10px] uppercase tracking-wider text-muted font-medium">Días</th>
                <th className="text-right px-3 py-2 text-[10px] uppercase tracking-wider text-muted font-medium">Valor</th>
                <th className="text-left px-3 py-2 text-[10px] uppercase tracking-wider text-muted font-medium">Vendedor</th>
              </tr>
            </thead>
            <tbody>
              {staleDeals.map(d => {
                const c = contactById(d.contactId);
                const s = sellerById(d.seller);
                const days = d.daysInStage ?? daysSince(d.createdAt) ?? 0;
                const urgency = days > 30 ? '#EF4444' : days > 21 ? '#F59E0B' : '#8888AA';
                return (
                  <tr key={d.id} className="hairline-t row-hover hover:bg-[#1f1f33]">
                    <td className="px-3 py-2 font-medium truncate max-w-[260px]">{d.name}</td>
                    <td className="px-3 py-2 text-muted truncate max-w-[220px]">{c?.institution}</td>
                    <td className="px-3 py-2"><StageChip stageId={d.stage}/></td>
                    <td className="text-right px-3 py-2 tabular-nums" style={{color: urgency}}>{days}d</td>
                    <td className="text-right px-3 py-2 tabular-nums">{fmtMxShort(d.value)}</td>
                    <td className="px-3 py-2"><div className="flex items-center gap-1.5"><Avatar seller={s} size={18}/><span className="text-[11px]">{s?.name}</span></div></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

Object.assign(window, { Reports });
