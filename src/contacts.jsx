// Contacts: table with search, filters, detail panel
const { useState: useStateC, useMemo: useMemoC } = React;

function Contacts({ state, dispatch, onOpenContact }) {
  const { CRMData } = window;
  const { sellerById, fmtDateShort, daysSince } = CRMData;

  const [q, setQ] = useStateC('');
  const [typeF, setTypeF] = useStateC('');
  const [cityF, setCityF] = useStateC('');
  const [sellerF, setSellerF] = useStateC('');
  const [urgencyF, setUrgencyF] = useStateC('');

  const filtered = useMemoC(() => {
    const term = q.trim().toLowerCase();
    return state.contacts.filter(c => {
      if (term && !(c.name.toLowerCase().includes(term)
        || c.institution.toLowerCase().includes(term)
        || c.email.toLowerCase().includes(term)
        || c.city.toLowerCase().includes(term))) return false;
      if (typeF && c.type !== typeF) return false;
      if (cityF && c.city !== cityF) return false;
      if (sellerF && c.seller !== sellerF) return false;
      if (urgencyF && c.urgency !== urgencyF) return false;
      return true;
    });
  }, [q, typeF, cityF, sellerF, urgencyF, state.contacts]);

  const hasFilters = q || typeF || cityF || sellerF || urgencyF;
  const clearAll = () => { setQ(''); setTypeF(''); setCityF(''); setSellerF(''); setUrgencyF(''); };

  const [showNew, setShowNew] = useStateC(false);

  return (
    <div className="p-5 max-w-[1440px] mx-auto fade-in">
      <PageHeader
        title="Contactos"
        subtitle={`${state.contacts.length} contactos · ${filtered.length} visibles`}
        actions={<Button icon="plus" variant="primary" onClick={()=>setShowNew(true)}>Nuevo contacto</Button>}
      />

      {/* Search + filters */}
      <div className="bg-card hairline rounded-xl mt-5 p-4">
        <div className="flex flex-wrap gap-2 items-center">
          <div className="relative flex-1 min-w-[260px]">
            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-muted">
              <Icon name="search" size={14}/>
            </div>
            <input
              value={q}
              onChange={(e)=>setQ(e.target.value)}
              placeholder="Buscar por nombre, institución, email, ciudad…"
              className="w-full bg-[#0D0D14] hairline rounded-lg pl-9 pr-3 py-2 text-[13px] focus-ring"
            />
          </div>
          <FilterSelect value={typeF} onChange={setTypeF} placeholder="Tipo"
            options={CRMData.INST_TYPES.map(t => ({ value:t, label:t }))}/>
          <FilterSelect value={cityF} onChange={setCityF} placeholder="Ciudad"
            options={CRMData.CITIES.map(c => ({ value:c, label:c }))}/>
          <FilterSelect value={sellerF} onChange={setSellerF} placeholder="Vendedor"
            options={CRMData.SELLERS.map(s => ({ value:s.id, label:s.name }))}/>
          <FilterSelect value={urgencyF} onChange={setUrgencyF} placeholder="Urgencia"
            options={[{value:'caliente',label:'Caliente'},{value:'tibio',label:'Tibio'},{value:'frio',label:'Frío'},{value:'sin calificar',label:'Sin calificar'}]}/>
          {hasFilters && (
            <button onClick={clearAll} className="text-[12px] text-muted hover:text-ink px-2 py-1.5">
              Limpiar
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="bg-card hairline rounded-xl mt-4 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="hairline-b text-left">
                <Th>Contacto</Th>
                <Th>Institución</Th>
                <Th>Tipo</Th>
                <Th>Ciudad</Th>
                <Th>Vendedor</Th>
                <Th>Último contacto</Th>
                <Th>Deals</Th>
                <Th className="text-right pr-5">Acciones</Th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(c => {
                const seller = sellerById(c.seller);
                const dealCount = state.deals.filter(d => d.contactId === c.id && d.stage !== 'won' && d.stage !== 'lost').length;
                const days = daysSince(c.lastContact);
                const stale = days !== null && days > 14;
                return (
                  <tr key={c.id} onClick={()=>onOpenContact(c.id)}
                      className="hairline-b hover:bg-[#1f1f33] cursor-pointer row-hover group">
                    <Td>
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full hairline flex items-center justify-center text-[11px] font-semibold bg-[#0D0D14] shrink-0">
                          {c.name ? c.name.split(' ').filter(x=>x.length>1).slice(0,2).map(x=>x[0]).join('') : c.institution.slice(0,2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="font-medium truncate">{c.name || <span className="text-muted italic text-[11px]">Sin contacto</span>}</div>
                          <div className="text-[11px] text-muted truncate">{c.title || (c.consecutivo ? `#${c.consecutivo}` : '')}</div>
                        </div>
                      </div>
                    </Td>
                    <Td><div className="truncate max-w-[260px]" title={c.institution}>{c.institution}</div></Td>
                    <Td><Chip color={typeColor(c.type)}>{c.type}</Chip></Td>
                    <Td className="text-muted">{c.city}</Td>
                    <Td>
                      <div className="flex items-center gap-2">
                        <Avatar seller={seller} size={22}/>
                        <span className="text-[12px] text-muted">{seller?.name.split(' ')[0]}</span>
                      </div>
                    </Td>
                    <Td>
                      <div className="flex items-center gap-2">
                        <span className={stale ? 'text-[#F59E0B]' : 'text-muted'}>{fmtDateShort(c.lastContact)}</span>
                        {stale && <Chip color="#F59E0B">+{days}d</Chip>}
                      </div>
                    </Td>
                    <Td>
                      {dealCount === 0
                        ? <span className="text-muted">—</span>
                        : <Chip color="#7C3AED">{dealCount} activo{dealCount>1?'s':''}</Chip>}
                    </Td>
                    <Td className="text-right pr-5">
                      <div className="inline-flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <IconBtn icon="phone" title="Llamar" onClick={(e)=>{e.stopPropagation();}}/>
                        <IconBtn icon="mail"  title="Email"  onClick={(e)=>{e.stopPropagation();}}/>
                        <IconBtn icon="chevron" title="Abrir" onClick={(e)=>{e.stopPropagation(); onOpenContact(c.id);}}/>
                      </div>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {filtered.length === 0 && (
            <EmptyState
              title="Sin resultados"
              subtitle="Ajusta los filtros o crea un nuevo contacto."
              action={hasFilters
                ? <Button variant="outline" onClick={clearAll}>Limpiar filtros</Button>
                : <Button variant="primary" icon="plus" onClick={()=>setShowNew(true)}>Nuevo contacto</Button>
              }
            />
          )}
        </div>
      </div>

      <NewContactModal
        open={showNew}
        onClose={()=>setShowNew(false)}
        onCreate={(c)=>{ dispatch({ type:'ADD_CONTACT', contact:c }); setShowNew(false); }}
      />
    </div>
  );
}

// ── Contact Detail Panel ──────────────────────────────────
function ContactDetail({ contactId, state, dispatch, onClose, onOpenDeal }) {
  const { CRMData } = window;
  const { sellerById, stageById, fmtDateShort, fmtMx, fmtMxShort } = CRMData;
  const c = state.contacts.find(x => x.id === contactId);
  const [newActivity, setNewActivity] = useStateC({ type:'note', summary:'' });

  if (!c) return null;

  const seller = sellerById(c.seller);
  const contactDeals = state.deals.filter(d => d.contactId === c.id);
  const activeDeals = contactDeals.filter(d => d.stage !== 'won' && d.stage !== 'lost');
  const contactActivities = state.activities
    .filter(a => a.contactId === c.id)
    .sort((a,b)=>b.date.localeCompare(a.date));

  const addActivity = () => {
    if (!newActivity.summary.trim()) return;
    dispatch({
      type:'ADD_ACTIVITY',
      activity: {
        id:'a'+Date.now(),
        type:newActivity.type,
        contactId:c.id,
        dealId:activeDeals[0]?.id,
        date:new Date().toISOString(),
        seller:c.seller,
        note:newActivity.summary.trim(),
      }
    });
    setNewActivity({ type:newActivity.type, summary:'' });
  };

  return (
    <div className="fixed inset-0 z-40 flex justify-end fade-in" style={{background:'rgba(5,5,12,0.65)'}} onClick={onClose}>
      <div className="w-full max-w-[960px] bg-app h-full overflow-y-auto hairline-l" onClick={(e)=>e.stopPropagation()}>
        {/* Header */}
        <div className="sticky top-0 bg-app z-10 hairline-b px-6 py-5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-4 min-w-0">
              <div className="w-14 h-14 rounded-full hairline flex items-center justify-center text-[16px] font-semibold bg-[#0D0D14] shrink-0">
                {c.name ? c.name.split(' ').filter(x=>x.length>1).slice(0,2).map(x=>x[0]).join('') : c.institution.slice(0,2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <h2 className="text-[19px] font-semibold tracking-tight truncate">{c.name || c.institution}</h2>
                <div className="text-[12px] text-muted mt-0.5 truncate">{c.title ? c.title + ' · ' : ''}{c.institution}</div>
                <div className="flex items-center gap-2 mt-2 flex-wrap">
                  <Chip color={typeColor(c.type)}>{c.type}</Chip>
                  <Chip color="#8888AA">{c.city}</Chip>
                  {c.decisionMaker && <Chip color="#10B981">Decisor</Chip>}
                  <Chip color={c.urgency==='caliente'?'#EF4444':c.urgency==='tibio'?'#F59E0B':'#8888AA'}>
                    Urgencia {c.urgency}
                  </Chip>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button variant="outline" icon="phone" size="sm">Llamar</Button>
              <Button variant="outline" icon="mail" size="sm">Email</Button>
              <Button variant="outline" icon="edit" size="sm">Editar</Button>
              <button onClick={onClose} className="text-muted hover:text-ink p-1 rounded"><Icon name="x" size={20}/></button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-0">
          {/* Main */}
          <div className="col-span-2 px-6 py-5 hairline-r space-y-5">
            {/* Active deals mini-pipeline */}
            <section>
              <h3 className="text-[11px] uppercase tracking-wider text-muted font-medium mb-2">Deals activos ({activeDeals.length})</h3>
              {activeDeals.length === 0 ? (
                <div className="text-[12px] text-muted py-3">Sin deals activos.</div>
              ) : (
                <div className="space-y-2">
                  {activeDeals.map(d => (
                    <button key={d.id} onClick={()=>onOpenDeal(d.id)}
                      className="w-full text-left hairline rounded-lg p-3 hover:bg-[#1f1f33]">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-[13px] font-medium truncate">{d.name}</div>
                          <div className="text-[11px] text-muted mt-0.5">{stageById(d.stage).label} · {d.probability}% prob · cierre {fmtDateShort(d.closeDate)}</div>
                        </div>
                        <div className="text-[13px] font-semibold tabular-nums">{fmtMxShort(d.value)}</div>
                      </div>
                      <div className="mt-2"><StageDots stageId={d.stage}/></div>
                    </button>
                  ))}
                </div>
              )}
            </section>

            {/* Add activity */}
            <section>
              <h3 className="text-[11px] uppercase tracking-wider text-muted font-medium mb-2">Registrar actividad</h3>
              <div className="hairline rounded-lg p-3 bg-card">
                <div className="flex gap-1 mb-2">
                  {[
                    {id:'call',label:'Llamada',icon:'phone'},
                    {id:'email',label:'Email',icon:'mail'},
                    {id:'meeting',label:'Reunión',icon:'calendar'},
                    {id:'visit',label:'Visita',icon:'visit'},
                    {id:'note',label:'Nota',icon:'note'},
                  ].map(t => (
                    <button key={t.id} onClick={()=>setNewActivity({...newActivity, type:t.id})}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-medium transition-colors
                        ${newActivity.type===t.id ? 'bg-purple2 text-white' : 'text-muted hover:bg-[#1f1f33]'}`}>
                      <Icon name={t.icon} size={12}/> {t.label}
                    </button>
                  ))}
                </div>
                <Textarea
                  value={newActivity.summary}
                  onChange={(v)=>setNewActivity({...newActivity, summary:v})}
                  placeholder="Describe brevemente la interacción…"
                  rows={2}
                />
                <div className="flex justify-end mt-2">
                  <Button size="sm" variant="primary" onClick={addActivity} disabled={!newActivity.summary.trim()}>Registrar</Button>
                </div>
              </div>
            </section>

            {/* Timeline */}
            <section>
              <h3 className="text-[11px] uppercase tracking-wider text-muted font-medium mb-3">Historial · {contactActivities.length} interacciones</h3>
              <div className="space-y-0">
                {contactActivities.map((a, i) => {
                  const iconMap = { call:'phone', email:'mail', meeting:'calendar', note:'note', visit:'visit' };
                  const labelMap = { call:'Llamada', email:'Email', meeting:'Reunión', note:'Nota', visit:'Visita' };
                  const s = sellerById(a.seller);
                  return (
                    <div key={a.id} className="flex gap-3 relative">
                      {/* connector */}
                      {i < contactActivities.length - 1 &&
                        <div className="absolute left-[15px] top-8 bottom-0 w-px bg-border"/>}
                      <div className="shrink-0 w-8 h-8 rounded-full hairline bg-app flex items-center justify-center text-muted z-[1]">
                        <Icon name={iconMap[a.type]} size={13}/>
                      </div>
                      <div className="flex-1 min-w-0 pb-5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[11px] font-medium uppercase tracking-wider text-muted">{labelMap[a.type]}</span>
                          <span className="text-[11px] text-muted">·</span>
                          <span className="text-[11px] text-muted tabular-nums">
                            {new Date(a.date).toLocaleString('es-MX', { day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' })}
                          </span>
                        </div>
                        <div className="text-[13px] text-ink mt-1 leading-snug">{a.note}</div>
                        <div className="flex items-center gap-1.5 mt-1.5">
                          <Avatar seller={s} size={16}/>
                          <span className="text-[10px] text-muted">{s?.name}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
                {contactActivities.length === 0 && (
                  <div className="text-[12px] text-muted py-6 text-center">Aún no hay interacciones registradas.</div>
                )}
              </div>
            </section>
          </div>

          {/* Sidebar info */}
          <aside className="col-span-1 px-6 py-5 space-y-5">
            <InfoBlock label="Contacto">
              <InfoRow icon="phone" value={c.phone}/>
              <InfoRow icon="mail"  value={c.email}/>
              <InfoRow icon="visit" value={c.address}/>
            </InfoBlock>

            <InfoBlock label="Relación">
              <div className="space-y-2">
                <InfoKV k="Vendedor asignado" v={
                  <div className="flex items-center gap-2">
                    <Avatar seller={seller} size={20}/>
                    <span>{seller?.name}</span>
                  </div>
                }/>
                <InfoKV k="Fuente del lead"    v={c.source}/>
                <InfoKV k="Primer contacto"    v={fmtDateShort(c.firstContact)}/>
                <InfoKV k="Último contacto"    v={fmtDateShort(c.lastContact)}/>
              </div>
            </InfoBlock>

            <InfoBlock label="Perfil operativo">
              <div className="space-y-2">
                <InfoKV k="Camas operativas"   v={c.beds > 0 ? c.beds + ' camas' : '—'}/>
                <InfoKV k="Presupuesto anual"  v={c.budgetMx ? fmtMx(c.budgetMx) : '—'}/>
                <InfoKV k="Decisor de compras" v={c.decisionMaker === null ? '—' : c.decisionMaker ? 'Sí' : 'No'}/>
                {c.nivelAtencion && <InfoKV k="Nivel de atención" v={c.nivelAtencion}/>}
                {c.cluster != null && <InfoKV k="Clúster" v={c.cluster}/>}
                <InfoKV k="Validado en campo" v={c.validado === null ? 'Pendiente' : c.validado ? 'Sí' : 'No'}/>
              </div>
            </InfoBlock>

            {c.currentEquipment && c.currentEquipment.length > 0 && (
              <InfoBlock label="Equipo actual">
                <div className="flex flex-wrap gap-1.5">
                  {c.currentEquipment.map(e => <Chip key={e} color="#8888AA">{e}</Chip>)}
                </div>
              </InfoBlock>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}

// ── New Contact Modal ─────────────────────────────────────
function NewContactModal({ open, onClose, onCreate }) {
  const [f, setF] = useStateC({
    name:'', title:'', institution:'', type:'Hospital privado',
    city:'Monterrey', phone:'', email:'', seller:'s1',
    source:'', urgency:'sin calificar', beds:0, budgetMx:0
  });
  const valid = f.name && f.institution && f.email;
  const create = () => {
    if (!valid) return;
    onCreate({
      id:'c'+Date.now(),
      ...f,
      beds: Number(f.beds)||0,
      budgetMx: Number(f.budgetMx)||0,
      address:'',
      decisionMaker:false,
      firstContact: new Date().toISOString().slice(0,10),
      lastContact:  new Date().toISOString().slice(0,10),
      currentEquipment:[],
    });
    setF({ name:'', title:'', institution:'', type:'Hospital privado', city:'Monterrey', phone:'', email:'', seller:'s1', source:'', urgency:'sin calificar', beds:0, budgetMx:0 });
  };
  return (
    <Modal open={open} onClose={onClose} title="Nuevo contacto" subtitle="Agrega un contacto a la base de Gestum"
      footer={<>
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button variant="primary" onClick={create} disabled={!valid}>Crear contacto</Button>
      </>}>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Nombre completo" required>
          <TextInput value={f.name} onChange={(v)=>setF({...f,name:v})} placeholder="Dr. / Dra. / Ing. …"/>
        </Field>
        <Field label="Cargo">
          <TextInput value={f.title} onChange={(v)=>setF({...f,title:v})} placeholder="Jefe de compras, etc."/>
        </Field>
        <Field label="Institución" required className="col-span-2">
          <TextInput value={f.institution} onChange={(v)=>setF({...f,institution:v})} placeholder="Nombre del hospital o clínica"/>
        </Field>
        <Field label="Tipo">
          <Select value={f.type} onChange={(v)=>setF({...f,type:v})}
            options={window.CRMData.INST_TYPES.map(t=>({value:t,label:t}))}/>
        </Field>
        <Field label="Ciudad">
          <Select value={f.city} onChange={(v)=>setF({...f,city:v})}
            options={window.CRMData.CITIES.map(c=>({value:c,label:c}))}/>
        </Field>
        <Field label="Teléfono">
          <TextInput value={f.phone} onChange={(v)=>setF({...f,phone:v})} placeholder="+52 …"/>
        </Field>
        <Field label="Email" required>
          <TextInput value={f.email} onChange={(v)=>setF({...f,email:v})} placeholder="correo@institucion.mx"/>
        </Field>
        <Field label="Vendedor asignado">
          <Select value={f.seller} onChange={(v)=>setF({...f,seller:v})}
            options={window.CRMData.SELLERS.map(s=>({value:s.id,label:s.name}))}/>
        </Field>
        <Field label="Urgencia">
          <Select value={f.urgency} onChange={(v)=>setF({...f,urgency:v})}
            options={[{value:'alta',label:'Alta'},{value:'media',label:'Media'},{value:'baja',label:'Baja'}]}/>
        </Field>
        <Field label="Fuente del lead" className="col-span-2">
          <TextInput value={f.source} onChange={(v)=>setF({...f,source:v})} placeholder="Referido, evento, licitación…"/>
        </Field>
        <Field label="Camas operativas">
          <TextInput type="number" value={f.beds} onChange={(v)=>setF({...f,beds:v})}/>
        </Field>
        <Field label="Presupuesto estimado (MXN)">
          <TextInput type="number" value={f.budgetMx} onChange={(v)=>setF({...f,budgetMx:v})}/>
        </Field>
      </div>
    </Modal>
  );
}

// ── Helpers ──────────────────────────────────────────────
function Th({ children, className='' }) {
  return <th className={`text-[10px] font-medium uppercase tracking-wider text-muted px-4 py-2.5 ${className}`}>{children}</th>;
}
function Td({ children, className='' }) {
  return <td className={`px-4 py-2.5 align-middle ${className}`}>{children}</td>;
}
function IconBtn({ icon, onClick, title }) {
  return (
    <button onClick={onClick} title={title}
      className="w-7 h-7 inline-flex items-center justify-center rounded-md hairline text-muted hover:text-ink hover:bg-[#1f1f33]">
      <Icon name={icon} size={13}/>
    </button>
  );
}
function FilterSelect({ value, onChange, options, placeholder }) {
  return (
    <div className="relative">
      <select value={value} onChange={(e)=>onChange(e.target.value)}
        className="bg-[#0D0D14] hairline rounded-lg pl-3 pr-8 py-2 text-[12px] appearance-none cursor-pointer focus-ring min-w-[120px]">
        <option value="">{placeholder}</option>
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <div className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-muted">
        <Icon name="chevronDown" size={12}/>
      </div>
    </div>
  );
}
function InfoBlock({ label, children }) {
  return (
    <div>
      <div className="text-[11px] uppercase tracking-wider text-muted font-medium mb-2">{label}</div>
      <div className="bg-card hairline rounded-lg p-3 text-[12px]">{children}</div>
    </div>
  );
}
function InfoRow({ icon, value }) {
  return (
    <div className="flex items-start gap-2 py-1">
      <span className="text-muted mt-0.5"><Icon name={icon} size={13}/></span>
      <span className="flex-1 min-w-0 break-words">{value}</span>
    </div>
  );
}
function InfoKV({ k, v }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1">
      <span className="text-muted">{k}</span>
      <span className="text-ink text-right">{v}</span>
    </div>
  );
}
function typeColor(t) {
  if (t === 'Hospital público') return '#3B82F6';
  if (t === 'Hospital privado') return '#7C3AED';
  if (t === 'Clínica')          return '#10B981';
  if (t === 'Consultorio')      return '#F59E0B';
  return '#8888AA';
}

Object.assign(window, {
  Contacts, ContactDetail, NewContactModal,
  Th, Td, IconBtn, FilterSelect, InfoBlock, InfoRow, InfoKV, typeColor
});
