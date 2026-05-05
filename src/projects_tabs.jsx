// Projects module — tab components (Overview, Contacts, Companies, Pipeline, Activities, Reports)
const { useState: useStatePT, useMemo: useMemoPT } = React;

// ── Overview tab ─────────────────────────────────────────
function ProjectOverview({ project }) {
  const { fmtMx, fmtMxShort, fmtDateShort, daysSince } = window.CRMData;
  const completedTasks = project.tasks.filter(t => t.progress === 100).length;
  const totalCosts = project.costs.reduce((a,c)=>a+c.amount, 0);
  const margin = project.contractValue ? ((project.contractValue - totalCosts) / project.contractValue) * 100 : 0;
  const marginColor = margin >= 25 ? '#10B981' : margin >= 10 ? '#F59E0B' : '#EF4444';

  const invoicedTotal = project.invoices.reduce((a,i)=>a+i.amount, 0);
  const paidTotal = project.invoices.filter(i=>i.status==='paid').reduce((a,i)=>a+i.amount, 0);

  const nextPolicy = [...project.policies].map(p => ({...p, days: -daysSince(p.endDate)})).sort((a,b)=>a.days-b.days)[0];
  const pendingActs = project.activities.filter(a => a.nextDate && a.nextDate >= new Date().toISOString().slice(0,10)).length;

  const startDays = daysSince(project.startDate) || 0;
  const totalDays = daysSince(project.startDate) - daysSince(project.estimatedDelivery);
  const timeProgress = totalDays > 0 ? Math.min(100, (startDays / totalDays) * 100) : 100;

  const kpis = [
    { label:'Valor contrato',     value: fmtMx(project.contractValue), color:'#7C3AED' },
    { label:'Costo acumulado',    value: fmtMx(totalCosts), color:'#3B82F6' },
    { label:'Margen actual',      value: margin.toFixed(1)+'%', color: marginColor },
    { label:'Tareas completadas', value: `${completedTasks}/${project.tasks.length}`, color:'#10B981' },
  ];
  const sub = [
    { label:'Tiempo',              value: `${startDays}/${totalDays}d`, hint:`${timeProgress.toFixed(0)}% transcurrido` },
    { label:'Facturado / Cobrado', value: `${fmtMxShort(invoicedTotal)} / ${fmtMxShort(paidTotal)}`, hint:'emitido vs. pagado' },
    { label:'Próxima póliza',      value: nextPolicy ? (nextPolicy.days<0?`Vencida ${Math.abs(nextPolicy.days)}d`:`${nextPolicy.days}d`) : '—', hint: nextPolicy?.equipment || '' },
    { label:'Actividades pend.',   value: pendingActs, hint:'próximas acciones' },
  ];

  return (
    <div className="grid grid-cols-12 gap-3">
      <div className="col-span-12 grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {kpis.map(k => (
          <div key={k.label} className="bg-card hairline rounded-lg p-3 relative overflow-hidden kpi-hover">
            <div className="absolute top-0 left-0 w-full h-[2px]" style={{ background: k.color }}/>
            <div className="text-[10px] uppercase tracking-wider text-muted font-medium">{k.label}</div>
            <div className="text-[22px] font-semibold mt-1 tabular-nums leading-none" style={{color: k.label==='Margen actual'?k.color:undefined}}>{k.value}</div>
          </div>
        ))}
      </div>
      <div className="col-span-12 grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {sub.map(k => (
          <div key={k.label} className="bg-card hairline rounded-lg p-3">
            <div className="text-[10px] uppercase tracking-wider text-muted font-medium">{k.label}</div>
            <div className="text-[15px] font-semibold mt-1 tabular-nums">{k.value}</div>
            <div className="text-[10px] text-muted mt-0.5 truncate">{k.hint}</div>
          </div>
        ))}
      </div>

      {/* Cumulative costs chart */}
      <div className="col-span-12 bg-card hairline rounded-lg p-4">
        <h3 className="text-[13px] font-semibold mb-2">Costos acumulados</h3>
        <CumulativeCostsChart data={project.weeklyCosts} budget={project.costsBudget}/>
      </div>
    </div>
  );
}

function CumulativeCostsChart({ data, budget }) {
  const { fmtMxShort } = window.CRMData;
  const W = 800, H = 160, pad = 30;
  const max = Math.max(...data, budget, 1);
  const step = (W - pad*2) / Math.max(1, data.length - 1);
  const pts = data.map((v, i) => `${pad + i*step},${H - pad - (v/max) * (H - pad*2)}`).join(' ');
  const bY = H - pad - (budget/max) * (H - pad*2);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ maxHeight: 180 }}>
      {/* Grid */}
      {[0, 0.25, 0.5, 0.75, 1].map(t => (
        <line key={t} x1={pad} x2={W-pad} y1={pad + t*(H-pad*2)} y2={pad + t*(H-pad*2)} stroke="#2A2A45" strokeWidth="0.5"/>
      ))}
      {/* Budget line */}
      <line x1={pad} x2={W-pad} y1={bY} y2={bY} stroke="#EF4444" strokeWidth="1" strokeDasharray="4 3"/>
      <text x={W-pad} y={bY-4} textAnchor="end" fontSize="9" fill="#EF4444">Presupuesto {fmtMxShort(budget)}</text>
      {/* Area */}
      <polyline points={`${pad},${H-pad} ${pts} ${pad + (data.length-1)*step},${H-pad}`}
        fill="#7C3AED" opacity="0.15"/>
      <polyline points={pts} fill="none" stroke="#7C3AED" strokeWidth="1.5"/>
      {/* Points */}
      {data.map((v,i) => (
        <circle key={i} cx={pad + i*step} cy={H - pad - (v/max)*(H-pad*2)} r="2" fill="#7C3AED"/>
      ))}
      {/* Y labels */}
      <text x={8} y={pad+4} fontSize="9" fill="#8888AA">{fmtMxShort(max)}</text>
      <text x={8} y={H-pad+3} fontSize="9" fill="#8888AA">$0</text>
    </svg>
  );
}

// ── Contacts tab ─────────────────────────────────────────
function ProjectContacts({ project, state, onOpenContact }) {
  const { contactById, fmtDateShort } = window.CRMData;
  const [mapView, setMapView] = useStatePT(false);

  const linked = project.linkedContacts.map(lc => ({ ...lc, c: contactById(lc.contactId) })).filter(x=>x.c);

  if (mapView) {
    const byRole = {};
    linked.forEach(x => {
      byRole[x.role] = byRole[x.role] || [];
      byRole[x.role].push(x);
    });
    return (
      <div className="bg-card hairline rounded-lg p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-[13px] font-semibold">Mapa de stakeholders</h3>
          <Button size="sm" variant="outline" onClick={()=>setMapView(false)}>Vista tabla</Button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
          {window.CRMData.PROJECT_ROLES.map(role => (
            <div key={role} className="hairline rounded-md p-3 bg-[#0D0D14]">
              <div className="text-[11px] uppercase tracking-wider text-muted font-medium mb-2">{role}</div>
              <div className="space-y-1.5">
                {(byRole[role] || []).map(x => (
                  <button key={x.contactId} onClick={()=>onOpenContact(x.c.id)}
                    className="w-full text-left hairline rounded-md p-2 hover:bg-[#1f1f33] row-hover">
                    <div className="text-[12px] font-medium truncate">{x.c.name}</div>
                    <div className="text-[10px] text-muted truncate">{x.c.title}</div>
                    <div className="text-[10px] text-muted truncate mt-0.5">{x.c.institution}</div>
                  </button>
                ))}
                {!(byRole[role] || []).length && <div className="text-[10.5px] text-muted italic">—</div>}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-card hairline rounded-lg overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 hairline-b">
        <h3 className="text-[13px] font-semibold">Contactos del proyecto · {linked.length}</h3>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={()=>setMapView(true)}>Mapa de stakeholders</Button>
          <Button size="sm" variant="outline" icon="plus">Vincular contacto</Button>
          <Button size="sm" variant="primary" icon="plus">Nuevo contacto</Button>
        </div>
      </div>
      <table className="w-full text-[12px]">
        <thead>
          <tr className="hairline-b text-left">
            <Th>Nombre</Th>
            <Th>Cargo</Th>
            <Th>Institución</Th>
            <Th>Rol en proyecto</Th>
            <Th>Última interacción</Th>
            <Th>Canal</Th>
            <Th>Próxima acción</Th>
          </tr>
        </thead>
        <tbody>
          {linked.map(x => (
            <tr key={x.contactId} onClick={()=>onOpenContact(x.c.id)} className="hairline-b hover:bg-[#1f1f33] cursor-pointer row-hover">
              <Td className="font-medium">{x.c.name}</Td>
              <Td className="text-muted">{x.c.title}</Td>
              <Td className="text-muted">{x.c.institution}</Td>
              <Td><Chip color={x.role==='Decisor'?'#7C3AED':x.role==='Técnico'?'#3B82F6':x.role==='Administrativo'?'#F59E0B':'#10B981'}>{x.role}</Chip></Td>
              <Td className="tabular-nums text-[11px]">{fmtDateShort(x.lastInteraction)}</Td>
              <Td className="text-[11px]">{x.channel}</Td>
              <Td className="text-[11px] text-muted truncate max-w-[240px]">{x.nextAction}</Td>
            </tr>
          ))}
        </tbody>
      </table>
      {linked.length === 0 && <EmptyState title="Sin contactos vinculados" subtitle="Vincula contactos del directorio global al proyecto." icon="contacts"/>}
    </div>
  );
}

// ── Companies tab ────────────────────────────────────────
function ProjectCompanies({ project }) {
  const { contactById, fmtDateShort, daysSince } = window.CRMData;
  const typeColor = (t) => ({
    'Hospital público':'#3B82F6','Hospital privado':'#7C3AED','Clínica':'#10B981',
    'Distribuidor':'#F59E0B','Proveedor':'#EC4899','Gobierno':'#06B6D4','Otro':'#8888AA'
  })[t] || '#8888AA';

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="text-[13px] font-semibold">Empresas vinculadas · {project.companies.length}</h3>
          <p className="text-[11px] text-muted">Hospitales, distribuidores y proveedores del proyecto</p>
        </div>
        <Button variant="primary" icon="plus">Agregar empresa</Button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
        {project.companies.map(co => {
          const contact = contactById(co.primaryContactId);
          const daysLeft = -daysSince(co.contractUntil);
          return (
            <div key={co.id} className="bg-card hairline rounded-lg p-3.5 card-hover">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-semibold truncate">{co.name}</div>
                  <Chip color={typeColor(co.type)} className="mt-1">{co.type}</Chip>
                </div>
              </div>
              <div className="mt-2.5 space-y-1 text-[11px]">
                <ProjInfoRow icon="visit" text={`${co.city} · ${co.address}`}/>
                <ProjInfoRow icon="phone" text={co.phone}/>
                <ProjInfoRow icon="tag"   text={`RFC ${co.rfc}`}/>
                {contact && <ProjInfoRow icon="contacts" text={contact.name}/>}
              </div>
              <div className="hairline-t mt-3 pt-2.5 flex items-center justify-between text-[10.5px]">
                <div className="text-muted">
                  Contrato <span className="text-ink font-medium">{co.contractNo}</span>
                  <div className="mt-0.5">Vigente hasta {fmtDateShort(co.contractUntil)} · <span style={{color: daysLeft<60?'#F59E0B':'#10B981'}}>{daysLeft}d</span></div>
                </div>
                <div className="flex items-center gap-1">
                  <IconBtn icon="eye"  title="Historial"/>
                  <IconBtn icon="edit" title="Editar"/>
                  <IconBtn icon="x"    title="Desvincular"/>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {project.companies.length === 0 && <EmptyState title="Sin empresas" subtitle="Agrega hospitales, distribuidores o proveedores." icon="tag"/>}
    </div>
  );
}

function ProjInfoRow({ icon, text }) {
  return <div className="flex items-start gap-1.5 text-muted"><Icon name={icon} size={11} className="mt-0.5 shrink-0"/><span className="truncate">{text}</span></div>;
}
function IconBtn({ icon, title, onClick }) {
  return <button onClick={onClick} title={title} className="icon-btn p-1 rounded text-muted hover:text-ink hover:bg-[#1f1f33]"><Icon name={icon} size={12}/></button>;
}

// ── Pipeline tab ─────────────────────────────────────────
function ProjectPipeline({ project, dispatch }) {
  const { PROJECT_STAGES, sellerById, daysSince } = window.CRMData;
  const [dragId, setDragId] = useStatePT(null);
  const [overStage, setOverStage] = useStatePT(null);

  const tasksByStage = {};
  PROJECT_STAGES.forEach(s => tasksByStage[s.id] = project.tasks.filter(t => t.stage === s.id));

  const onDrop = (stageId) => {
    if (!dragId) return;
    dispatch({ type:'MOVE_TASK', projectId: project.id, taskId: dragId, stage: stageId });
    setDragId(null); setOverStage(null);
  };

  return (
    <div className="flex gap-2.5 overflow-x-auto pb-2">
      {PROJECT_STAGES.map(stage => {
        const tasks = tasksByStage[stage.id];
        const isOver = overStage === stage.id;
        return (
          <div key={stage.id} className="w-[260px] shrink-0">
            <div className="flex items-center justify-between px-2 pb-1.5">
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full" style={{background: stage.color}}/>
                <span className="text-[11px] font-medium">{stage.label}</span>
                <span className="text-[10px] text-muted tabular-nums">{tasks.length}</span>
              </div>
              <button className="text-muted hover:text-ink p-0.5" title="Nueva tarea"><Icon name="plus" size={12}/></button>
            </div>
            <div
              onDragOver={(e)=>{e.preventDefault(); setOverStage(stage.id);}}
              onDragLeave={()=>setOverStage(s => s===stage.id?null:s)}
              onDrop={(e)=>{e.preventDefault(); onDrop(stage.id);}}
              className={`min-h-[200px] rounded-lg p-1.5 space-y-1.5 transition-colors ${isOver?'drag-over':'hairline bg-[#0D0D14]'}`}
            >
              {tasks.map(t => {
                const seller = sellerById(t.assignee);
                const daysToDue = -daysSince(t.dueDate);
                const dueColor = daysToDue < 3 ? '#EF4444' : daysToDue < 7 ? '#F59E0B' : '#10B981';
                return (
                  <div key={t.id}
                    draggable
                    onDragStart={()=>setDragId(t.id)}
                    onDragEnd={()=>{setDragId(null); setOverStage(null);}}
                    className={`bg-card hairline rounded-md p-2.5 cursor-grab active:cursor-grabbing card-hover ${dragId===t.id?'opacity-40':''}`}>
                    <div className="text-[12px] font-medium leading-snug">{t.title}</div>
                    {t.equipment && t.equipment !== '—' && (
                      <div className="text-[10px] text-muted mt-1 truncate">{t.equipment}</div>
                    )}
                    <div className="mt-2"><Progress value={t.progress} color={stage.color}/></div>
                    <div className="flex items-center justify-between gap-2 mt-2">
                      <div className="flex items-center gap-1"><Avatar seller={seller} size={16}/><span className="text-[10px] text-muted">{t.progress}%</span></div>
                      <span className="text-[10px] tabular-nums" style={{color: dueColor}}>
                        {daysToDue >= 0 ? `${daysToDue}d` : `vencida ${Math.abs(daysToDue)}d`}
                      </span>
                    </div>
                    {t.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {t.tags.map(tag => (
                          <Chip key={tag} color={tag==='Urgente'?'#EF4444':tag==='Bloqueado'?'#F59E0B':'#7C3AED'}>{tag}</Chip>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
              {tasks.length === 0 && <div className="text-[10.5px] text-muted italic text-center py-6">—</div>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ── Activities tab + Policies ────────────────────────────
function ProjectActivities({ project }) {
  const { sellerById, contactById, daysSince } = window.CRMData;
  const [fType, setFType] = useStatePT('all');
  const [fSeller, setFSeller] = useStatePT('all');
  const [q, setQ] = useStatePT('');

  const activityIcon = { call:'📞', email:'✉️', meeting:'👥', visit:'📍', install:'🔧', training:'🎓', note:'📝' };
  const activityLabel = { call:'Llamada', email:'Email', meeting:'Reunión', visit:'Visita técnica', install:'Instalación', training:'Capacitación', note:'Nota' };

  const filtered = project.activities.filter(a => {
    if (fType !== 'all' && a.type !== fType) return false;
    if (fSeller !== 'all' && a.seller !== fSeller) return false;
    if (q.trim() && !a.title.toLowerCase().includes(q.toLowerCase()) && !a.description.toLowerCase().includes(q.toLowerCase())) return false;
    return true;
  }).sort((a,b)=>b.date.localeCompare(a.date));

  const polColor = (s) => ({ active:'#10B981', warning:'#F59E0B', expired:'#EF4444', renew:'#F97316' })[s] || '#8888AA';
  const polLabel = (s) => ({ active:'Vigente', warning:'Por vencer', expired:'Vencida', renew:'Por renovar' })[s] || s;

  return (
    <div className="grid grid-cols-12 gap-3">
      {/* Policies alert panel */}
      <div className="col-span-12 bg-card hairline rounded-lg p-4"
        style={{
          borderColor: project.policies.some(p=>p.status==='expired')?'#EF444455':project.policies.some(p=>p.status==='warning')?'#F59E0B55':undefined
        }}>
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-[13px] font-semibold flex items-center gap-2">
              <Icon name="alert" size={14} className="text-[#F59E0B]"/> Pólizas de mantenimiento
            </h3>
            <p className="text-[11px] text-muted mt-0.5">Cobertura activa sobre el equipo médico del proyecto</p>
          </div>
          <Button size="sm" variant="primary" icon="plus">Nueva póliza</Button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
          {project.policies.map(p => {
            const days = -daysSince(p.endDate);
            return (
              <div key={p.id} className="hairline rounded-md p-3 bg-[#0D0D14]" style={{borderColor: polColor(p.status)+'55'}}>
                <div className="flex items-start justify-between">
                  <div className="min-w-0">
                    <div className="text-[12px] font-semibold truncate">{p.equipment}</div>
                    <div className="text-[10px] text-muted">{p.policyNo} · {p.provider}</div>
                  </div>
                  <Chip color={polColor(p.status)}>{polLabel(p.status)}</Chip>
                </div>
                <div className="text-[11px] text-muted mt-2">{p.coverage}</div>
                <div className="text-[11px] mt-1.5 tabular-nums">
                  Vence: <span style={{color: polColor(p.status)}}>{new Date(p.endDate).toLocaleDateString('es-MX')}</span>
                  {' '}<span className="text-muted">· {days>=0?`${days}d restantes`:`vencida ${Math.abs(days)}d`}</span>
                </div>
                <div className="mt-2.5 flex items-center gap-1.5">
                  <Button size="sm" variant="outline">Renovar</Button>
                  <IconBtn icon="eye" title="Historial"/>
                  <IconBtn icon="calendar" title="Recordatorio"/>
                </div>
              </div>
            );
          })}
          {project.policies.length === 0 && <div className="col-span-full text-[11.5px] text-muted text-center py-4">Sin pólizas registradas.</div>}
        </div>
      </div>

      {/* Activities timeline */}
      <div className="col-span-12 bg-card hairline rounded-lg overflow-hidden">
        <div className="px-4 py-3 hairline-b">
          <div className="flex items-center justify-between mb-2.5 flex-wrap gap-2">
            <h3 className="text-[13px] font-semibold">Actividades · {filtered.length}</h3>
            <Button size="sm" variant="primary" icon="plus">Registrar actividad</Button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[180px] max-w-[300px]">
              <Icon name="search" size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted"/>
              <input value={q} onChange={(e)=>setQ(e.target.value)} placeholder="Buscar…" className={inputCls + ' !pl-7 !py-1.5'}/>
            </div>
            <select value={fType} onChange={(e)=>setFType(e.target.value)} className={inputCls + ' !py-1.5 w-[140px]'}>
              <option value="all">Todos los tipos</option>
              {Object.entries(activityLabel).map(([k,v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <select value={fSeller} onChange={(e)=>setFSeller(e.target.value)} className={inputCls + ' !py-1.5 w-[160px]'}>
              <option value="all">Todos los responsables</option>
              {window.CRMData.SELLERS.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
        </div>
        <div className="p-4">
          <div className="space-y-3">
            {filtered.map(a => {
              const seller = sellerById(a.seller);
              return (
                <div key={a.id} className="flex gap-3">
                  <div className="shrink-0 w-8 h-8 rounded-md hairline flex items-center justify-center text-[14px] bg-[#0D0D14]">{activityIcon[a.type]}</div>
                  <div className="flex-1 min-w-0 hairline rounded-md p-2.5 bg-[#0D0D14]">
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <div className="min-w-0">
                        <div className="text-[12.5px] font-medium">{a.title}</div>
                        <div className="flex items-center gap-1.5 mt-0.5 text-[10px] text-muted">
                          <span className="uppercase tracking-wider">{activityLabel[a.type]}</span>
                          <span>·</span><Avatar seller={seller} size={14}/>
                          <span>{seller?.name}</span>
                          <span>·</span><span className="tabular-nums">{new Date(a.date).toLocaleString('es-MX',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'})}</span>
                          {a.duration && <><span>·</span><span>{a.duration} min</span></>}
                        </div>
                      </div>
                    </div>
                    <div className="text-[11.5px] mt-1.5">{a.description}</div>
                    {a.result && <div className="text-[11px] text-muted mt-1"><span className="font-medium text-ink">Resultado:</span> {a.result}</div>}
                    {a.nextAction && a.nextAction !== '—' && (
                      <div className="text-[11px] text-muted mt-1 flex items-center gap-1.5">
                        <Icon name="chevron" size={10}/> <span className="font-medium text-ink">Siguiente:</span> {a.nextAction}
                        {a.nextDate && <span className="tabular-nums">· {new Date(a.nextDate).toLocaleDateString('es-MX')}</span>}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            {filtered.length === 0 && <EmptyState title="Sin actividades" subtitle="Ajusta los filtros o registra una nueva actividad."/>}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Reports tab ──────────────────────────────────────────
function ProjectReports({ project }) {
  const { fmtMx, fmtMxShort, fmtDateShort, COST_CATEGORIES } = window.CRMData;

  const invoicedTotal = project.invoices.reduce((a,i)=>a+i.amount,0);
  const paidTotal = project.invoices.filter(i=>i.status==='paid').reduce((a,i)=>a+i.amount,0);
  const pendingTotal = project.invoices.filter(i=>i.status==='pending').reduce((a,i)=>a+i.amount,0);
  const overdueTotal = project.invoices.filter(i=>i.status==='overdue').reduce((a,i)=>a+i.amount,0);

  const totalCosts = project.costs.reduce((a,c)=>a+c.amount,0);
  const margin = ((project.contractValue - totalCosts) / project.contractValue) * 100;
  const marginColor = margin >= 25 ? '#10B981' : margin >= 10 ? '#F59E0B' : '#EF4444';
  const budgetPct = (totalCosts / project.costsBudget) * 100;
  const budgetColor = budgetPct < 80 ? '#10B981' : budgetPct < 100 ? '#F59E0B' : '#EF4444';

  // Income by month (from invoices, paid)
  const byMonth = {};
  project.invoices.filter(i=>i.status==='paid').forEach(i => {
    const m = i.issueDate.slice(0,7);
    byMonth[m] = (byMonth[m] || 0) + i.amount;
  });
  const monthKeys = Object.keys(byMonth).sort();
  const maxMonth = Math.max(...Object.values(byMonth), 1);

  const costsByCategory = {};
  COST_CATEGORIES.forEach(c => costsByCategory[c.id] = 0);
  project.costs.forEach(c => { costsByCategory[c.category] = (costsByCategory[c.category] || 0) + c.amount; });

  const invStatusColor = (s) => ({ paid:'#10B981', pending:'#F59E0B', overdue:'#EF4444' })[s];
  const invStatusLabel = (s) => ({ paid:'Pagada', pending:'Pendiente', overdue:'Vencida' })[s];

  const onTime = project.progress >= 0; // rough
  const inBudget = budgetPct < 100;
  const collected = paidTotal > 0;

  return (
    <div className="grid grid-cols-12 gap-3">
      {/* Executive summary */}
      <div className="col-span-12 lg:col-span-4 bg-card hairline rounded-lg p-4">
        <div className="text-[10.5px] uppercase tracking-wider text-muted font-medium">Rentabilidad</div>
        <div className="text-[40px] font-semibold tabular-nums leading-none mt-1" style={{color: marginColor}}>{margin.toFixed(1)}%</div>
        <div className="text-[10.5px] text-muted mt-1">margen bruto · contrato {fmtMxShort(project.contractValue)}</div>
        <div className="mt-4 space-y-1.5 text-[11.5px]">
          <IndicatorRow ok={onTime}    label="En tiempo"/>
          <IndicatorRow ok={inBudget}  label={`En presupuesto (${budgetPct.toFixed(0)}%)`}/>
          <IndicatorRow ok={collected} label={`Cobrado: ${fmtMxShort(paidTotal)} de ${fmtMxShort(invoicedTotal)}`}/>
        </div>
        <div className="hairline-t mt-4 pt-3">
          <div className="text-[10.5px] uppercase tracking-wider text-muted font-medium mb-1">Observaciones</div>
          <div className="text-[11.5px] text-muted">{project.description}</div>
        </div>
      </div>

      {/* Sales summary */}
      <div className="col-span-12 lg:col-span-8 bg-card hairline rounded-lg p-4">
        <h3 className="text-[13px] font-semibold mb-3">Ventas del proyecto</h3>
        <div className="grid grid-cols-4 gap-2 mb-4">
          <StatTile label="Contrato"  value={fmtMxShort(project.contractValue)} color="#7C3AED"/>
          <StatTile label="Facturado" value={fmtMxShort(invoicedTotal)}          color="#3B82F6"/>
          <StatTile label="Cobrado"   value={fmtMxShort(paidTotal)}              color="#10B981"/>
          <StatTile label="Vencido"   value={fmtMxShort(overdueTotal)}           color="#EF4444"/>
        </div>

        {monthKeys.length > 0 && (
          <div>
            <div className="text-[10.5px] uppercase tracking-wider text-muted font-medium mb-2">Ingresos cobrados por mes</div>
            <div className="flex items-end gap-2 h-[100px]">
              {monthKeys.map(m => {
                const v = byMonth[m];
                const h = (v/maxMonth) * 85;
                return (
                  <div key={m} className="flex-1 flex flex-col items-center gap-1">
                    <div className="text-[9.5px] text-muted tabular-nums">{fmtMxShort(v)}</div>
                    <div className="w-full rounded-t" style={{ height: Math.max(4, h)+'px', background:'#10B981', opacity:0.85 }}/>
                    <div className="text-[9px] text-muted tabular-nums">{m.slice(5)}</div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="mt-4 hairline rounded-md overflow-hidden">
          <table className="w-full text-[11.5px]">
            <thead className="bg-[#0D0D14]">
              <tr>
                <th className="text-left px-3 py-2 text-[10px] uppercase tracking-wider text-muted font-medium">Folio</th>
                <th className="text-left px-3 py-2 text-[10px] uppercase tracking-wider text-muted font-medium">Concepto</th>
                <th className="text-right px-3 py-2 text-[10px] uppercase tracking-wider text-muted font-medium">Monto</th>
                <th className="text-left px-3 py-2 text-[10px] uppercase tracking-wider text-muted font-medium">Emitida</th>
                <th className="text-left px-3 py-2 text-[10px] uppercase tracking-wider text-muted font-medium">Vence</th>
                <th className="text-left px-3 py-2 text-[10px] uppercase tracking-wider text-muted font-medium">Estado</th>
              </tr>
            </thead>
            <tbody>
              {project.invoices.map(i => (
                <tr key={i.id} className="hairline-t">
                  <td className="px-3 py-1.5 font-mono">{i.folio}</td>
                  <td className="px-3 py-1.5 truncate max-w-[200px]">{i.concept}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums font-semibold">{fmtMx(i.amount)}</td>
                  <td className="px-3 py-1.5 text-muted tabular-nums">{fmtDateShort(i.issueDate)}</td>
                  <td className="px-3 py-1.5 text-muted tabular-nums">{fmtDateShort(i.dueDate)}</td>
                  <td className="px-3 py-1.5"><Chip color={invStatusColor(i.status)}>{invStatusLabel(i.status)}</Chip></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Costs breakdown */}
      <div className="col-span-12 bg-card hairline rounded-lg p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-[13px] font-semibold">Desglose de costos</h3>
          <div className="text-[11px] text-muted">
            Real <span className="text-ink font-semibold tabular-nums">{fmtMxShort(totalCosts)}</span>
            {' '}· Presupuesto <span className="text-ink tabular-nums">{fmtMxShort(project.costsBudget)}</span>
            {' '}· <span className="tabular-nums" style={{color: budgetColor}}>{budgetPct.toFixed(0)}%</span>
          </div>
        </div>
        <div className="grid grid-cols-12 gap-3">
          <div className="col-span-12 lg:col-span-5 space-y-1.5">
            {COST_CATEGORIES.map(cat => {
              const v = costsByCategory[cat.id] || 0;
              if (v === 0) return null;
              const pct = (v/totalCosts)*100;
              return (
                <div key={cat.id} className="flex items-center gap-2">
                  <div className="w-[110px] text-[11px] text-muted shrink-0">{cat.label}</div>
                  <div className="flex-1 h-5 hairline rounded-md bg-[#0D0D14] overflow-hidden">
                    <div className="h-full flex items-center px-2 text-[10px] font-medium tabular-nums text-white"
                      style={{ width: Math.max(6,pct)+'%', background: cat.color, opacity: 0.9 }}>
                      {fmtMxShort(v)}
                    </div>
                  </div>
                  <div className="w-10 text-right text-[10px] text-muted tabular-nums">{pct.toFixed(0)}%</div>
                </div>
              );
            })}
          </div>
          <div className="col-span-12 lg:col-span-7 hairline rounded-md overflow-hidden">
            <table className="w-full text-[11.5px]">
              <thead className="bg-[#0D0D14]">
                <tr>
                  <th className="text-left px-3 py-2 text-[10px] uppercase tracking-wider text-muted font-medium">Fecha</th>
                  <th className="text-left px-3 py-2 text-[10px] uppercase tracking-wider text-muted font-medium">Categoría</th>
                  <th className="text-left px-3 py-2 text-[10px] uppercase tracking-wider text-muted font-medium">Concepto</th>
                  <th className="text-left px-3 py-2 text-[10px] uppercase tracking-wider text-muted font-medium">Proveedor</th>
                  <th className="text-right px-3 py-2 text-[10px] uppercase tracking-wider text-muted font-medium">Monto</th>
                </tr>
              </thead>
              <tbody>
                {project.costs.map(c => {
                  const cat = COST_CATEGORIES.find(x=>x.id===c.category);
                  return (
                    <tr key={c.id} className="hairline-t">
                      <td className="px-3 py-1.5 text-muted tabular-nums">{fmtDateShort(c.date)}</td>
                      <td className="px-3 py-1.5"><Chip color={cat?.color||'#8888AA'}>{cat?.label||c.category}</Chip></td>
                      <td className="px-3 py-1.5 truncate max-w-[200px]">{c.concept}</td>
                      <td className="px-3 py-1.5 text-muted truncate max-w-[140px]">{c.vendor}</td>
                      <td className="px-3 py-1.5 text-right tabular-nums font-semibold">{fmtMx(c.amount)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatTile({ label, value, color }) {
  return (
    <div className="hairline rounded-md p-2.5 bg-[#0D0D14] relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-[2px]" style={{ background: color }}/>
      <div className="text-[10px] uppercase tracking-wider text-muted font-medium">{label}</div>
      <div className="text-[16px] font-semibold mt-0.5 tabular-nums">{value}</div>
    </div>
  );
}
function IndicatorRow({ ok, label }) {
  return (
    <div className="flex items-center gap-2">
      <span className="w-4 h-4 rounded-full flex items-center justify-center shrink-0" style={{ background: ok?'#10B98122':'#EF444422' }}>
        <Icon name={ok?'check':'alert'} size={10} className={ok?'text-green2':'text-[#EF4444]'}/>
      </span>
      <span>{label}</span>
    </div>
  );
}

Object.assign(window, {
  ProjectOverview, ProjectContacts, ProjectCompanies,
  ProjectPipeline, ProjectActivities, ProjectReports
});
