// Projects module — root list view + shell with tabs, integrates with global state
const { useState: useStateP, useMemo: useMemoP } = React;

function Projects({ state, dispatch, onOpenContact }) {
  const [openId, setOpenId] = useStateP(null);
  const [newOpen, setNewOpen] = useStateP(false);

  if (openId) {
    const project = state.projects.find(p => p.id === openId);
    if (!project) { setOpenId(null); return null; }
    return <ProjectDetail project={project} state={state} dispatch={dispatch}
      onBack={()=>setOpenId(null)} onOpenContact={onOpenContact}/>;
  }

  return <>
    <ProjectsList state={state} onOpen={setOpenId} onNew={()=>setNewOpen(true)}/>
    <NewProjectModal open={newOpen} onClose={()=>setNewOpen(false)} state={state}
      onCreate={(p)=>{ dispatch({type:'ADD_PROJECT', project:p}); setNewOpen(false); }}/>
  </>;
}

// ── List view ────────────────────────────────────────────
function ProjectsList({ state, onOpen, onNew }) {
  const { CRMData } = window;
  const { fmtMxShort, sellerById, contactById, daysSince, fmtDateShort } = CRMData;

  const [q, setQ] = useStateP('');
  const [fStatus, setFStatus] = useStateP('all');
  const [fSeller, setFSeller] = useStateP('all');

  const filtered = useMemoP(() => state.projects.filter(p => {
    if (fStatus !== 'all' && p.status !== fStatus) return false;
    if (fSeller !== 'all' && p.seller !== fSeller) return false;
    if (q.trim()) {
      const qq = q.toLowerCase();
      if (!p.name.toLowerCase().includes(qq) && !p.client.toLowerCase().includes(qq)) return false;
    }
    return true;
  }), [state.projects, q, fStatus, fSeller]);

  const statusColor = (s) => ({
    active:'#10B981', paused:'#F59E0B', completed:'#3B82F6', cancelled:'#EF4444'
  })[s] || '#8888AA';
  const statusLabel = (s) => ({
    active:'Activo', paused:'En pausa', completed:'Completado', cancelled:'Cancelado'
  })[s] || s;

  return (
    <div className="p-5 max-w-[1440px] mx-auto fade-in">
      <PageHeader
        title="Proyectos"
        subtitle="Instalación, capacitación y post-venta de equipo médico"
        actions={<Button variant="primary" icon="plus" onClick={onNew}>Nuevo proyecto</Button>}
      />

      <div className="flex flex-wrap items-center gap-2 mt-4">
        <div className="relative flex-1 min-w-[200px] max-w-[360px]">
          <Icon name="search" size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted"/>
          <input value={q} onChange={(e)=>setQ(e.target.value)} placeholder="Buscar proyecto o cliente…"
            className={inputCls + ' !pl-8 !py-1.5'}/>
        </div>
        <select value={fStatus} onChange={(e)=>setFStatus(e.target.value)} className={inputCls + ' !py-1.5 w-[160px]'}>
          <option value="all">Todos los estados</option>
          <option value="active">Activos</option>
          <option value="paused">En pausa</option>
          <option value="completed">Completados</option>
          <option value="cancelled">Cancelados</option>
        </select>
        <select value={fSeller} onChange={(e)=>setFSeller(e.target.value)} className={inputCls + ' !py-1.5 w-[180px]'}>
          <option value="all">Todos los vendedores</option>
          {CRMData.SELLERS.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </div>

      <div className="bg-card hairline rounded-lg mt-3 overflow-hidden">
        <table className="w-full text-[12.5px]">
          <thead>
            <tr className="hairline-b text-left">
              <Th>Proyecto</Th>
              <Th>Cliente</Th>
              <Th>Vendedor</Th>
              <Th className="text-right">Valor</Th>
              <Th>Estado</Th>
              <Th>Avance</Th>
              <Th>Póliza más próxima</Th>
              <Th className="text-right pr-5">Entrega</Th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(p => {
              const seller = sellerById(p.seller);
              const daysLeft = daysSince(p.estimatedDelivery);
              const deliveryDays = daysLeft !== null ? -daysLeft : null;
              const nextPolicy = [...p.policies].map(pol => ({ ...pol, days: -daysSince(pol.endDate) }))
                .sort((a,b)=>a.days-b.days)[0];
              const polColor = nextPolicy
                ? (nextPolicy.days < 0 ? '#EF4444' : nextPolicy.days < 30 ? '#F59E0B' : '#10B981')
                : '#8888AA';
              return (
                <tr key={p.id} onClick={()=>onOpen(p.id)}
                    className="hairline-b hover:bg-[#1f1f33] cursor-pointer row-hover">
                  <Td>
                    <div className="font-medium">{p.name}</div>
                    <div className="text-[10px] text-muted truncate max-w-[280px]">{p.equipment.join(' · ')}</div>
                  </Td>
                  <Td className="text-muted">{p.client}</Td>
                  <Td><div className="flex items-center gap-1.5"><Avatar seller={seller} size={20}/><span className="text-[11.5px]">{seller?.name}</span></div></Td>
                  <Td className="text-right tabular-nums font-semibold">{fmtMxShort(p.contractValue)}</Td>
                  <Td><Chip color={statusColor(p.status)}>{statusLabel(p.status)}</Chip></Td>
                  <Td>
                    <div className="w-[120px]">
                      <div className="flex justify-between text-[10px] text-muted tabular-nums mb-1"><span>{p.progress}%</span></div>
                      <Progress value={p.progress} color={p.progress>=90?'#10B981':p.progress>=50?'#7C3AED':'#3B82F6'}/>
                    </div>
                  </Td>
                  <Td>
                    {nextPolicy ? (
                      <div className="inline-flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: polColor }}/>
                        <span className="text-[11px] tabular-nums" style={{ color: polColor }}>
                          {nextPolicy.days < 0 ? `vencida ${Math.abs(nextPolicy.days)}d` : `${nextPolicy.days}d`}
                        </span>
                      </div>
                    ) : <span className="text-[11px] text-muted">—</span>}
                  </Td>
                  <Td className="text-right tabular-nums text-[11px]">
                    {fmtDateShort(p.estimatedDelivery)}
                    <div className="text-[10px] text-muted">
                      {deliveryDays !== null ? (deliveryDays > 0 ? `${deliveryDays}d restantes` : `${Math.abs(deliveryDays)}d vencido`) : '—'}
                    </div>
                  </Td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <EmptyState title="Sin proyectos"
            subtitle="Ajusta los filtros o crea un nuevo proyecto."
            action={<Button variant="primary" icon="plus" onClick={onNew}>Nuevo proyecto</Button>}/>
        )}
      </div>
    </div>
  );
}

const Th = ({ children, className='' }) => (
  <th className={`px-4 py-2.5 text-[10px] uppercase tracking-wider text-muted font-medium ${className}`}>{children}</th>
);
const Td = ({ children, className='' }) => (
  <td className={`px-4 py-2.5 align-middle ${className}`}>{children}</td>
);

// ── New project modal ────────────────────────────────────
function NewProjectModal({ open, onClose, onCreate, state }) {
  const { CRMData } = window;
  const [f, setF] = useStateP({
    name:'', client:'', clientContactId:'', description:'',
    equipment:'', contractValue:'', startDate: new Date().toISOString().slice(0,10),
    estimatedDelivery:'', seller: CRMData.SELLERS[0].id, team:[CRMData.SELLERS[0].id]
  });
  const valid = f.name.trim() && f.client.trim() && f.contractValue && f.estimatedDelivery;
  const save = () => {
    onCreate({
      id:'p'+Date.now(),
      ...f,
      contractValue: Number(f.contractValue),
      equipment: f.equipment.split(',').map(s=>s.trim()).filter(Boolean),
      status:'active', progress:0,
      linkedContacts:[], companies:[], tasks:[], activities:[], policies:[], invoices:[], costs:[],
      costsBudget: Number(f.contractValue) * 0.7,
      weeklyCosts: [0],
    });
  };
  return (
    <Modal open={open} onClose={onClose} title="Nuevo proyecto"
      subtitle="Captura los datos básicos. Los equipos, actividades y costos se agregan después."
      footer={<>
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button variant="primary" icon="check" onClick={save} disabled={!valid}>Crear proyecto</Button>
      </>}>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Nombre del proyecto" required className="col-span-2">
          <TextInput value={f.name} onChange={(v)=>setF({...f, name:v})} placeholder="Ej: Instalación monitores UCI — Hospital X"/>
        </Field>
        <Field label="Cliente / Hospital" required>
          <TextInput value={f.client} onChange={(v)=>setF({...f, client:v})} placeholder="Razón social"/>
        </Field>
        <Field label="Contacto principal">
          <Select value={f.clientContactId} onChange={(v)=>setF({...f, clientContactId:v})}
            options={[{value:'', label:'—'}, ...state.contacts.map(c => ({value:c.id, label:`${c.name} (${c.institution})`}))]}/>
        </Field>
        <Field label="Equipo médico (separar por coma)" className="col-span-2">
          <TextInput value={f.equipment} onChange={(v)=>setF({...f, equipment:v})} placeholder="Ej: Monitor BeneVision N15 (x4), Carro de reanimación"/>
        </Field>
        <Field label="Descripción" className="col-span-2">
          <Textarea value={f.description} onChange={(v)=>setF({...f, description:v})} rows={2}/>
        </Field>
        <Field label="Valor contrato (MXN)" required>
          <TextInput type="number" value={f.contractValue} onChange={(v)=>setF({...f, contractValue:v})}/>
        </Field>
        <Field label="Vendedor responsable" required>
          <Select value={f.seller} onChange={(v)=>setF({...f, seller:v})}
            options={CRMData.SELLERS.map(s => ({value:s.id, label:s.name}))}/>
        </Field>
        <Field label="Fecha de inicio">
          <TextInput type="date" value={f.startDate} onChange={(v)=>setF({...f, startDate:v})}/>
        </Field>
        <Field label="Entrega estimada" required>
          <TextInput type="date" value={f.estimatedDelivery} onChange={(v)=>setF({...f, estimatedDelivery:v})}/>
        </Field>
      </div>
    </Modal>
  );
}

// ── Project detail shell w/ tabs ─────────────────────────
function ProjectDetail({ project, state, dispatch, onBack, onOpenContact }) {
  const { CRMData } = window;
  const { sellerById, contactById, fmtMxShort, fmtMx, fmtDateShort, daysSince } = CRMData;
  const [tab, setTab] = useStateP('overview');

  const seller = sellerById(project.seller);
  const contact = contactById(project.clientContactId);

  const statusColor = ({active:'#10B981', paused:'#F59E0B', completed:'#3B82F6', cancelled:'#EF4444'})[project.status] || '#8888AA';
  const statusLabel = ({active:'Activo', paused:'En pausa', completed:'Completado', cancelled:'Cancelado'})[project.status];
  const daysLeft = -daysSince(project.estimatedDelivery);

  const tabs = [
    { id:'overview',   label:'Overview',     icon:'dashboard' },
    { id:'contacts',   label:'Contactos',    icon:'contacts'  },
    { id:'companies',  label:'Empresas',     icon:'tag'       },
    { id:'pipeline',   label:'Pipeline',     icon:'pipeline'  },
    { id:'activities', label:'Actividades',  icon:'calendar'  },
    { id:'reports',    label:'Reportes',     icon:'bars'      },
  ];

  return (
    <div className="p-5 max-w-[1440px] mx-auto fade-in">
      <button onClick={onBack} className="text-[11.5px] text-muted hover:text-ink inline-flex items-center gap-1 mb-2">
        <Icon name="chevron" size={12} className="rotate-180"/> Volver a proyectos
      </button>

      {/* Header */}
      <div className="bg-card hairline rounded-lg p-4">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-[19px] font-semibold tracking-tight">{project.name}</h1>
              <Chip color={statusColor}>{statusLabel}</Chip>
            </div>
            <div className="text-[12px] text-muted mt-1">{project.description}</div>
            <div className="flex items-center gap-4 mt-2.5 text-[11.5px] text-muted flex-wrap">
              <span className="inline-flex items-center gap-1.5"><Icon name="tag" size={12}/>{project.client}</span>
              {contact && <button onClick={()=>onOpenContact(contact.id)} className="inline-flex items-center gap-1.5 hover:text-ink">
                <Icon name="contacts" size={12}/>{contact.name}
              </button>}
              <span className="inline-flex items-center gap-1.5"><Avatar seller={seller} size={16}/>{seller?.name}</span>
              <span className="inline-flex items-center gap-1.5"><Icon name="calendar" size={12}/>Inicio {fmtDateShort(project.startDate)}</span>
              <span className="inline-flex items-center gap-1.5"><Icon name="calendar" size={12}/>Entrega {fmtDateShort(project.estimatedDelivery)} · <span style={{color: daysLeft<0?'#EF4444':daysLeft<14?'#F59E0B':'#10B981'}}>{daysLeft>=0?`${daysLeft}d restantes`:`${Math.abs(daysLeft)}d vencido`}</span></span>
            </div>
          </div>
          <div className="shrink-0 w-[280px]">
            <div className="flex items-center justify-between text-[10.5px] uppercase tracking-wider text-muted font-medium mb-1">
              <span>Avance general</span><span className="tabular-nums text-ink">{project.progress}%</span>
            </div>
            <Progress value={project.progress} color={project.progress>=90?'#10B981':project.progress>=50?'#7C3AED':'#3B82F6'} height={8}/>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-0.5 mt-4 hairline-b overflow-x-auto">
        {tabs.map(t => (
          <button key={t.id} onClick={()=>setTab(t.id)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-[12px] font-medium border-b-2 -mb-px transition-colors whitespace-nowrap
              ${tab===t.id ? 'border-purple2 text-ink' : 'border-transparent text-muted hover:text-ink'}`}>
            <Icon name={t.icon} size={12}/> {t.label}
          </button>
        ))}
      </div>

      <div className="mt-4">
        {tab === 'overview'   && <ProjectOverview project={project}/>}
        {tab === 'contacts'   && <ProjectContacts project={project} state={state} onOpenContact={onOpenContact}/>}
        {tab === 'companies'  && <ProjectCompanies project={project}/>}
        {tab === 'pipeline'   && <ProjectPipeline project={project} dispatch={dispatch}/>}
        {tab === 'activities' && <ProjectActivities project={project}/>}
        {tab === 'reports'    && <ProjectReports project={project}/>}
      </div>
    </div>
  );
}

Object.assign(window, { Projects, Th, Td });
