// Pipeline Kanban with drag-and-drop
const { useState: useStateP, useRef: useRefP } = React;

function Pipeline({ state, dispatch, onOpenDeal, onNewDeal }) {
  const { CRMData } = window;
  const { STAGES, sellerById, contactById, fmtMxShort } = CRMData;
  const [dragId, setDragId] = useStateP(null);
  const [dragOver, setDragOver] = useStateP(null);

  const dealsByStage = (stageId) => state.deals.filter(d => d.stage === stageId);

  const handleDragStart = (e, dealId) => {
    setDragId(dealId);
    e.dataTransfer.effectAllowed = 'move';
    try { e.dataTransfer.setData('text/plain', dealId); } catch {}
  };
  const handleDragEnd = () => { setDragId(null); setDragOver(null); };
  const handleDragOver = (e, stageId) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOver !== stageId) setDragOver(stageId);
  };
  const handleDrop = (e, stageId) => {
    e.preventDefault();
    const id = dragId || e.dataTransfer.getData('text/plain');
    if (id) {
      const s = STAGES.find(x => x.id === stageId);
      dispatch({ type:'MOVE_DEAL', dealId:id, stage:stageId, probability: s.prob });
    }
    setDragId(null); setDragOver(null);
  };

  return (
    <div className="px-5 py-5 max-w-[1920px] mx-auto fade-in h-full flex flex-col">
      <PageHeader
        title="Pipeline"
        subtitle={`${state.deals.length} deals · ${fmtMxShort(state.deals.filter(d=>d.stage!=='won'&&d.stage!=='lost').reduce((a,d)=>a+d.value,0))} en curso`}
        actions={<Button icon="plus" variant="primary" onClick={()=>onNewDeal()}>Nuevo deal</Button>}
      />

      <div className="flex-1 mt-5 overflow-x-auto pb-3">
        <div className="flex gap-3 min-w-max h-full">
          {STAGES.map(stage => {
            const deals = dealsByStage(stage.id);
            const total = deals.reduce((a,d)=>a+d.value,0);
            const isOver = dragOver === stage.id;
            return (
              <div key={stage.id}
                   onDragOver={(e)=>handleDragOver(e, stage.id)}
                   onDragLeave={()=>setDragOver(null)}
                   onDrop={(e)=>handleDrop(e, stage.id)}
                   className={`w-[300px] shrink-0 bg-panel hairline rounded-xl flex flex-col ${isOver?'drag-over':''}`}>
                {/* col header */}
                <div className="px-3.5 py-3 hairline-b">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{background: stage.color}}/>
                      <div className="text-[12px] font-semibold tracking-tight truncate">{stage.label}</div>
                      <Chip color={stage.color}>{deals.length}</Chip>
                    </div>
                    <button onClick={()=>onNewDeal(stage.id)} title="Nuevo deal" className="w-6 h-6 rounded hairline text-muted hover:text-ink hover:bg-[#1f1f33] inline-flex items-center justify-center">
                      <Icon name="plus" size={12}/>
                    </button>
                  </div>
                  <div className="text-[11px] text-muted tabular-nums mt-1.5">{fmtMxShort(total)} MXN</div>
                </div>

                {/* cards */}
                <div className="p-2.5 space-y-2 overflow-y-auto" style={{maxHeight: 'calc(100vh - 260px)'}}>
                  {deals.map(d => {
                    const c = contactById(d.contactId);
                    const s = sellerById(d.seller);
                    const isDragging = dragId === d.id;
                    return (
                      <div key={d.id}
                           draggable
                           onDragStart={(e)=>handleDragStart(e, d.id)}
                           onDragEnd={handleDragEnd}
                           onClick={()=>onOpenDeal(d.id)}
                           className={`bg-card hairline rounded-md p-2.5 cursor-grab active:cursor-grabbing card-hover hover:bg-[#22223a] ${isDragging?'dragging':''}`}>
                        <div className="flex items-start justify-between gap-2">
                          <div className="text-[12.5px] font-medium leading-snug flex-1 min-w-0" style={{wordBreak:'break-word'}}>
                            {d.name}
                          </div>
                          <Avatar seller={s} size={22}/>
                        </div>
                        <div className="text-[11px] text-muted mt-1 truncate">{c?.institution}</div>

                        <div className="flex items-center justify-between mt-2.5">
                          <div className="text-[13px] font-semibold tabular-nums">{fmtMxShort(d.value)}</div>
                          <Chip color={stage.color}>{d.probability}%</Chip>
                        </div>

                        <div className="flex items-center justify-between mt-2 text-[10px] text-muted tabular-nums">
                          <span className="flex items-center gap-1"><Icon name="calendar" size={10}/> {d.daysInStage}d en etapa</span>
                          <span>cierre {window.CRMData.fmtDateShort(d.closeDate)}</span>
                        </div>
                      </div>
                    );
                  })}
                  {deals.length === 0 && (
                    <div className="text-[11px] text-muted text-center py-8 hairline rounded-lg border-dashed" style={{borderStyle:'dashed'}}>
                      Sin deals
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ── Deal Detail Modal ─────────────────────────────────────
function DealDetail({ dealId, state, dispatch, onClose, onOpenContact }) {
  const { CRMData } = window;
  const { sellerById, contactById, stageById, fmtMx, fmtDateShort, STAGES, EQUIPMENT } = CRMData;
  const d = state.deals.find(x => x.id === dealId);
  if (!d) return null;
  const c = contactById(d.contactId);
  const s = sellerById(d.seller);
  const dealActivities = state.activities.filter(a => a.dealId === d.id).sort((a,b)=>b.date.localeCompare(a.date));
  const eqLabels = d.equipment.map(id => EQUIPMENT.find(e=>e.id===id)?.label || id);

  return (
    <Modal open={true} onClose={onClose} title={d.name}
      subtitle={`${c?.institution} · ${c?.city}`} width="max-w-3xl"
      footer={<>
        <Button variant="ghost" onClick={onClose}>Cerrar</Button>
        <Button variant="outline" icon="edit">Editar deal</Button>
      </>}>
      <div className="grid grid-cols-5 gap-5">
        <div className="col-span-3 space-y-4">
          <div className="flex items-center gap-4 flex-wrap">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-muted">Valor</div>
              <div className="text-[22px] font-semibold tabular-nums mt-0.5">{fmtMx(d.value)}</div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wider text-muted">Probabilidad</div>
              <div className="text-[22px] font-semibold tabular-nums mt-0.5">{d.probability}%</div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wider text-muted">Valor esperado</div>
              <div className="text-[22px] font-semibold tabular-nums mt-0.5" style={{color:'#10B981'}}>
                {fmtMx(Math.round(d.value * d.probability / 100))}
              </div>
            </div>
          </div>

          <div>
            <div className="text-[11px] uppercase tracking-wider text-muted font-medium mb-2">Etapa</div>
            <StageDots stageId={d.stage}/>
            <div className="flex gap-1 mt-2 flex-wrap">
              {STAGES.map(st => (
                <button key={st.id}
                  onClick={()=>dispatch({ type:'MOVE_DEAL', dealId:d.id, stage:st.id, probability:st.prob })}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors
                    ${d.stage===st.id ? 'text-white' : 'text-muted hover:bg-[#1f1f33]'}`}
                  style={{ background: d.stage===st.id ? st.color : 'transparent', border:'0.5px solid ' + (d.stage===st.id ? st.color : '#2A2A45') }}>
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="text-[11px] uppercase tracking-wider text-muted font-medium mb-2">Equipo de interés</div>
            <div className="flex flex-wrap gap-1.5">
              {eqLabels.length
                ? eqLabels.map(e => <Chip key={e} color="#7C3AED">{e}</Chip>)
                : <span className="text-[12px] text-muted">—</span>}
            </div>
          </div>

          <div>
            <div className="text-[11px] uppercase tracking-wider text-muted font-medium mb-2">Notas</div>
            <div className="text-[13px] text-ink bg-[#0D0D14] hairline rounded-lg p-3 leading-relaxed">{d.notes}</div>
          </div>

          <div>
            <div className="text-[11px] uppercase tracking-wider text-muted font-medium mb-2">Actividades del deal ({dealActivities.length})</div>
            <div className="space-y-2">
              {dealActivities.map(a => {
                const iconMap = { call:'phone', email:'mail', meeting:'calendar', note:'note', visit:'visit' };
                return (
                  <div key={a.id} className="flex gap-2.5 hairline rounded-lg p-2.5">
                    <div className="shrink-0 w-7 h-7 rounded-full bg-[#0D0D14] flex items-center justify-center text-muted">
                      <Icon name={iconMap[a.type]} size={12}/>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-[12px] text-ink">{a.summary}</div>
                      <div className="text-[10px] text-muted tabular-nums mt-0.5">
                        {new Date(a.date).toLocaleString('es-MX', { day:'2-digit', month:'short', hour:'2-digit', minute:'2-digit' })}
                      </div>
                    </div>
                  </div>
                );
              })}
              {dealActivities.length === 0 && (
                <div className="text-[12px] text-muted py-3 text-center hairline rounded-lg">Sin actividades vinculadas.</div>
              )}
            </div>
          </div>
        </div>

        <aside className="col-span-2 space-y-4">
          <InfoBlock label="Contacto">
            <button onClick={()=>onOpenContact(c.id)} className="text-left w-full">
              <div className="text-[13px] font-medium hover:text-purple2">{c?.name}</div>
              <div className="text-[11px] text-muted mt-0.5">{c?.title}</div>
              <div className="text-[11px] text-muted mt-1">{c?.institution}</div>
            </button>
          </InfoBlock>

          <InfoBlock label="Detalles">
            <div className="space-y-2">
              <InfoKV k="Vendedor" v={<div className="flex items-center gap-2"><Avatar seller={s} size={20}/><span>{s?.name}</span></div>}/>
              <InfoKV k="Cierre estimado" v={fmtDateShort(d.closeDate)}/>
              <InfoKV k="Días en etapa" v={d.daysInStage + ' días'}/>
              <InfoKV k="Creado" v={fmtDateShort(d.createdAt)}/>
            </div>
          </InfoBlock>
        </aside>
      </div>
    </Modal>
  );
}

Object.assign(window, { Pipeline, DealDetail });
