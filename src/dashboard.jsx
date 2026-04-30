// Dashboard — KPIs, funnel, bar chart, recent activity, top deals, alerts
const { useMemo: useMemoD } = React;

function Dashboard({ state, onOpenContact, onOpenDeal, onNav }) {
  const { CRMData } = window;
  const { fmtMx, fmtMxShort, fmtDateShort, daysSince, sellerById, contactById, stageById, STAGES } = CRMData;

  const activeDeals = state.deals.filter(d => d.stage !== 'won' && d.stage !== 'lost');
  const wonDeals    = state.deals.filter(d => d.stage === 'won');
  const lostDeals   = state.deals.filter(d => d.stage === 'lost');
  const pipelineValue = activeDeals.reduce((a,d)=>a+d.value,0);
  const closeRate = (wonDeals.length + lostDeals.length) === 0 ? 0
    : Math.round(100 * wonDeals.length / (wonDeals.length + lostDeals.length));

  const newContacts = state.contacts.filter(c => {
    const d = daysSince(c.firstContact); return d !== null && d <= 30;
  }).length;
  const pendingActivities = 9;

  const kpis = [
    { label:'Deals activos',         value: activeDeals.length, sub: `${state.deals.length} totales`,    color:'#7C3AED' },
    { label:'Valor pipeline',        value: fmtMxShort(pipelineValue), sub:'MXN en curso',               color:'#10B981' },
    { label:'Tasa de cierre',        value: closeRate + '%',    sub:`${wonDeals.length}W · ${lostDeals.length}L`, color:'#3B82F6' },
    { label:'Nuevos contactos',      value: newContacts,        sub:'últimos 30 d',                      color:'#F59E0B' },
    { label:'Pendientes',            value: pendingActivities,  sub:'actividades',                       color:'#EF4444' },
  ];

  const months = ['Nov', 'Dic', 'Ene', 'Feb', 'Mar', 'Abr'];
  const monthKeys = ['2025-11','2025-12','2026-01','2026-02','2026-03','2026-04'];
  const dealsByMonth = monthKeys.map(k => state.deals.filter(d => (d.createdAt||'').startsWith(k)).length);
  const valueByMonth = monthKeys.map(k =>
    state.deals.filter(d => (d.createdAt||'').startsWith(k)).reduce((a,d)=>a+d.value,0));
  const maxVal = Math.max(...valueByMonth, 1);
  const maxCnt = Math.max(...dealsByMonth, 1);

  const topDeals = [...activeDeals].sort((a,b)=>b.value-a.value).slice(0,5);
  const recentActivities = [...state.activities].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5);

  const staleDeals = activeDeals.filter(d => {
    const last = state.activities.filter(a => a.dealId === d.id).sort((x,y)=>y.date.localeCompare(x.date))[0];
    const ds = last ? daysSince(last.date) : daysSince(d.createdAt);
    return ds !== null && ds > 7;
  });
  const expiringProposals = activeDeals.filter(d => d.stage === 'proposal').filter(d => {
    const ds = daysSince(d.createdAt); return ds !== null && ds > 20;
  });

  return (
    <div className="p-5 max-w-[1440px] mx-auto fade-in">
      <PageHeader
        title="Dashboard"
        subtitle={`Resumen comercial · ${new Date().toLocaleDateString('es-MX', { weekday:'long', day:'numeric', month:'long', year:'numeric' })}`}
      />

      {/* KPI cards — denser */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2.5 mt-4">
        {kpis.map(k => (
          <div key={k.label} className="bg-card hairline rounded-lg p-3 relative overflow-hidden kpi-hover">
            <div className="text-[10px] uppercase tracking-wider text-muted font-medium">{k.label}</div>
            <div className="text-[22px] font-semibold mt-1 tabular-nums tracking-tight leading-none">{k.value}</div>
            <div className="text-[10px] text-muted mt-1">{k.sub}</div>
            <div className="absolute top-0 left-0 w-full h-[2px] kpi-bar" style={{ background: k.color }}/>
          </div>
        ))}
      </div>

      {/* Funnel + Bar chart row */}
      <div className="grid grid-cols-12 gap-3 mt-3">
        {/* Funnel */}
        <div className="col-span-12 lg:col-span-5 bg-card hairline rounded-lg p-4 card-hover">
          <div className="flex items-start justify-between mb-3">
            <div>
              <h3 className="text-[13px] font-semibold">Embudo de conversión</h3>
              <p className="text-[11px] text-muted mt-0.5">Deals por etapa del pipeline</p>
            </div>
            <button onClick={()=>onNav('pipeline')} className="text-[10px] text-muted hover:text-ink flex items-center gap-1">
              Ver <Icon name="chevron" size={11}/>
            </button>
          </div>
          <FunnelSVG state={state}/>
        </div>

        {/* Bar chart */}
        <div className="col-span-12 lg:col-span-7 bg-card hairline rounded-lg p-4 card-hover">
          <div className="flex items-start justify-between mb-3">
            <div>
              <h3 className="text-[13px] font-semibold">Deals creados por mes</h3>
              <p className="text-[11px] text-muted mt-0.5">Últimos 6 meses · {state.deals.length} deals totales</p>
            </div>
            <div className="flex items-center gap-3 text-[10px]">
              <span className="flex items-center gap-1.5 text-muted">
                <span className="w-2 h-2 rounded-sm inline-block" style={{background:'#7C3AED'}}/> Conteo
              </span>
              <span className="flex items-center gap-1.5 text-muted">
                <span className="w-2 h-2 rounded-sm inline-block" style={{background:'#10B981'}}/> Valor
              </span>
            </div>
          </div>

          <div className="flex items-end gap-2 h-[150px]">
            {months.map((m, i) => {
              const h = (valueByMonth[i] / maxVal) * 130;
              const cH = (dealsByMonth[i] / maxCnt) * 130;
              return (
                <div key={m} className="flex-1 flex flex-col items-center gap-1 group">
                  <div className="text-[9px] text-muted tabular-nums opacity-0 group-hover:opacity-100 transition-opacity">{fmtMxShort(valueByMonth[i])}</div>
                  <div className="w-full flex gap-1 items-end" style={{height:130}}>
                    <div className="flex-1 rounded-t transition-all duration-300 hover:opacity-100" style={{background:'#7C3AED', height: Math.max(4, cH)+'px', opacity:0.85}} title={`${dealsByMonth[i]} deals`}/>
                    <div className="flex-1 rounded-t transition-all duration-300 hover:opacity-100" style={{background:'#10B981', height: Math.max(4, h)+'px', opacity:0.85}} title={fmtMxShort(valueByMonth[i])}/>
                  </div>
                  <div className="text-[10px] text-muted mt-0.5">{m}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main info grid */}
      <div className="grid grid-cols-12 gap-3 mt-3">
        {/* Top 5 deals */}
        <div className="col-span-12 lg:col-span-5 bg-card hairline rounded-lg p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-[13px] font-semibold">Top 5 deals</h3>
            <button onClick={()=>onNav('pipeline')} className="text-[10px] text-muted hover:text-ink flex items-center gap-1">
              Pipeline <Icon name="chevron" size={11}/>
            </button>
          </div>
          <div className="space-y-1.5">
            {topDeals.map(d => {
              const c = contactById(d.contactId);
              const s = sellerById(d.seller);
              return (
                <button key={d.id} onClick={()=>onOpenDeal(d.id)}
                  className="w-full text-left hairline rounded-md px-2.5 py-2 card-hover">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <Avatar seller={s} size={22}/>
                      <div className="min-w-0 flex-1">
                        <div className="text-[12px] font-medium truncate">{d.name}</div>
                        <div className="text-[10px] text-muted truncate">{c?.institution}</div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-[12px] font-semibold tabular-nums">{fmtMxShort(d.value)}</div>
                      <div className="text-[10px] text-muted tabular-nums">{d.probability}%</div>
                    </div>
                  </div>
                  <div className="mt-1.5"><StageDots stageId={d.stage}/></div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Recent activities */}
        <div className="col-span-12 lg:col-span-4 bg-card hairline rounded-lg p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-[13px] font-semibold">Actividad reciente</h3>
            <span className="text-[10px] text-muted">{recentActivities.length}/{state.activities.length}</span>
          </div>
          <div className="space-y-2.5">
            {recentActivities.map(a => {
              const c = contactById(a.contactId);
              const s = sellerById(a.seller);
              const iconMap = { call:'phone', email:'mail', meeting:'calendar', note:'note', visit:'visit' };
              const labelMap = { call:'Llamada', email:'Email', meeting:'Reunión', note:'Nota', visit:'Visita' };
              return (
                <div key={a.id} className="flex gap-2">
                  <div className="shrink-0 w-6 h-6 rounded-full hairline flex items-center justify-center text-muted mt-0.5">
                    <Icon name={iconMap[a.type]} size={11}/>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-medium text-muted uppercase tracking-wider">{labelMap[a.type]}</span>
                      <span className="text-[10px] text-muted">·</span>
                      <button onClick={()=>onOpenContact(c.id)} className="text-[11px] text-ink hover:text-purple2 truncate">{c?.name}</button>
                    </div>
                    <div className="text-[11.5px] text-ink leading-snug">{a.summary}</div>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <Avatar seller={s} size={13}/>
                      <span className="text-[9px] text-muted tabular-nums">{new Date(a.date).toLocaleString('es-MX', { day:'2-digit', month:'short', hour:'2-digit', minute:'2-digit'})}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Alerts */}
        <div className="col-span-12 lg:col-span-3 bg-card hairline rounded-lg p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-[13px] font-semibold">Alertas</h3>
            <Chip color="#EF4444">{staleDeals.length + expiringProposals.length}</Chip>
          </div>
          <div className="space-y-2">
            {staleDeals.length > 0 && (
              <div className="rounded-md p-2.5 hairline card-hover" style={{borderColor:'#EF444440', background:'#EF444408'}}>
                <div className="flex items-center gap-1.5 text-[11px] font-medium">
                  <span className="text-[#EF4444]"><Icon name="alert" size={11}/></span>
                  Sin actividad &gt;7d
                </div>
                <div className="text-[10px] text-muted mt-0.5">{staleDeals.length} deals</div>
                <div className="mt-1.5 space-y-0.5">
                  {staleDeals.slice(0,3).map(d => (
                    <button key={d.id} onClick={()=>onOpenDeal(d.id)} className="w-full text-left text-[10px] hover:text-purple2 truncate block">
                      · {d.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {expiringProposals.length > 0 && (
              <div className="rounded-md p-2.5 hairline card-hover" style={{borderColor:'#F59E0B40', background:'#F59E0B08'}}>
                <div className="flex items-center gap-1.5 text-[11px] font-medium">
                  <span className="text-[#F59E0B]"><Icon name="alert" size={11}/></span>
                  Propuestas &gt;20d
                </div>
                <div className="text-[10px] text-muted mt-0.5">{expiringProposals.length} en riesgo</div>
              </div>
            )}
            {staleDeals.length === 0 && expiringProposals.length === 0 && (
              <div className="text-[11px] text-muted py-4 text-center">Todo al corriente</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Funnel SVG ────────────────────────────────────────────
function FunnelSVG({ state }) {
  const { CRMData } = window;
  const { STAGES, fmtMxShort } = CRMData;
  // Active funnel stages in order (excl. lost)
  const order = ['prospect','qualified','proposal','negotiation','won'];
  const rows = order.map(id => {
    const st = STAGES.find(s => s.id === id);
    const deals = state.deals.filter(d => d.stage === id);
    const value = deals.reduce((a,d)=>a+d.value,0);
    return { ...st, count: deals.length, value };
  });
  const maxCount = Math.max(...rows.map(r => r.count), 1);

  // Funnel geometry
  const W = 420, H = 210;
  const rowH = 28;
  const gap = 6;
  const cx = W / 2;
  const minW = 70;

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${W} ${H + 10}`} className="w-full" style={{ maxHeight: 230 }}>
        <defs>
          <linearGradient id="funnelG" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7C3AED" stopOpacity="0.95"/>
            <stop offset="100%" stopColor="#370850" stopOpacity="0.95"/>
          </linearGradient>
        </defs>
        {rows.map((r, i) => {
          const widthTop = minW + (W - minW*1.6) * (r.count / maxCount);
          const widthNext = i < rows.length-1
            ? minW + (W - minW*1.6) * (rows[i+1].count / maxCount)
            : minW + (W - minW*1.6) * 0.3;
          const y = i * (rowH + gap) + 4;
          const x1 = cx - widthTop/2, x2 = cx + widthTop/2;
          const x3 = cx + widthNext/2, x4 = cx - widthNext/2;
          const fill = r.id === 'won' ? '#10B981' : '#7C3AED';
          const opacity = r.id === 'won' ? 0.95 : (0.88 - i * 0.1);
          const pct = Math.round(100 * r.count / (rows[0].count || 1));
          return (
            <g key={r.id} style={{ cursor:'default' }}>
              <polygon points={`${x1},${y} ${x2},${y} ${x3},${y+rowH} ${x4},${y+rowH}`}
                       fill={fill} opacity={opacity}
                       stroke="#0D0D14" strokeWidth="1">
                <title>{r.label}: {r.count} deals · {fmtMxShort(r.value)}</title>
              </polygon>
              {/* label left */}
              <text x="8" y={y + rowH/2 + 4} fill="#8888AA" fontSize="10" fontFamily="Inter">
                {r.label}
              </text>
              {/* count in center */}
              <text x={cx} y={y + rowH/2 + 4} fill="#fff" fontSize="11" fontWeight="600" textAnchor="middle" fontFamily="Inter">
                {r.count} · {fmtMxShort(r.value)}
              </text>
              {/* pct right */}
              <text x={W - 8} y={y + rowH/2 + 4} fill="#8888AA" fontSize="10" fontFamily="Inter" textAnchor="end">
                {pct}%
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="flex items-start justify-between gap-4 flex-wrap">
      <div>
        <h1 className="text-[20px] font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="text-[11.5px] text-muted mt-0.5 first-letter:uppercase">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

Object.assign(window, { Dashboard, PageHeader, FunnelSVG });
