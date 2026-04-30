// New Deal form (modal)
const { useState: useStateDF, useMemo: useMemoDF } = React;

function NewDealModal({ open, onClose, onCreate, state, initialStage='prospect' }) {
  const { CRMData } = window;
  const { STAGES, SELLERS, EQUIPMENT } = CRMData;

  const blank = () => ({
    name:'', contactId:'', institution:'',
    equipment:[], value:'', probability:25,
    closeDate:'', stage: initialStage, seller:'s1', notes:''
  });
  const [f, setF] = useStateDF(blank);
  const [contactQuery, setContactQuery] = useStateDF('');

  React.useEffect(() => { if (open) { setF({ ...blank(), stage: initialStage }); setContactQuery(''); } }, [open, initialStage]);

  const matchingContacts = useMemoDF(() => {
    const term = contactQuery.trim().toLowerCase();
    if (!term) return state.contacts.slice(0,6);
    return state.contacts.filter(c =>
      c.name.toLowerCase().includes(term) ||
      c.institution.toLowerCase().includes(term)
    ).slice(0,6);
  }, [contactQuery, state.contacts]);

  const selectedContact = state.contacts.find(c => c.id === f.contactId);
  const valid = f.name.trim() && f.contactId && f.value && f.closeDate;

  const toggleEquipment = (id) => {
    setF(prev => ({
      ...prev,
      equipment: prev.equipment.includes(id)
        ? prev.equipment.filter(x => x!==id)
        : [...prev.equipment, id]
    }));
  };

  const submit = (draft=false) => {
    if (!valid && !draft) return;
    onCreate({
      id:'d'+Date.now(),
      name: f.name.trim(),
      contactId: f.contactId,
      value: Number(f.value)||0,
      probability: Number(f.probability)||0,
      stage: f.stage,
      seller: f.seller,
      daysInStage: 0,
      closeDate: f.closeDate,
      equipment: f.equipment,
      createdAt: new Date().toISOString().slice(0,10),
      notes: f.notes || (draft ? '[BORRADOR] Deal en captura.' : ''),
    });
  };

  return (
    <Modal open={open} onClose={onClose} width="max-w-3xl"
      title="Nuevo deal"
      subtitle="Registra una oportunidad de venta o renta de equipo médico"
      footer={<>
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button variant="outline" onClick={()=>submit(true)}>Guardar borrador</Button>
        <Button variant="primary" onClick={()=>submit(false)} disabled={!valid}>Crear deal</Button>
      </>}>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Nombre del deal" required className="col-span-2">
          <TextInput value={f.name} onChange={(v)=>setF({...f,name:v})}
            placeholder="Ej: Ultrasonido Mindray DC-70 — IMSS Monterrey"/>
        </Field>

        {/* Contact autocomplete */}
        <Field label="Contacto asociado" required className="col-span-2">
          {selectedContact ? (
            <div className="flex items-center justify-between gap-3 bg-[#0D0D14] hairline rounded-lg px-3 py-2">
              <div className="min-w-0">
                <div className="text-[13px] font-medium truncate">{selectedContact.name}</div>
                <div className="text-[11px] text-muted truncate">{selectedContact.institution} · {selectedContact.city}</div>
              </div>
              <button onClick={()=>setF({...f, contactId:''})} className="text-muted hover:text-ink"><Icon name="x" size={14}/></button>
            </div>
          ) : (
            <div className="relative">
              <TextInput value={contactQuery} onChange={setContactQuery} placeholder="Busca por nombre o institución…"/>
              {contactQuery && (
                <div className="mt-1 hairline rounded-lg bg-[#0D0D14] overflow-hidden max-h-[200px] overflow-y-auto">
                  {matchingContacts.length === 0 && <div className="px-3 py-2 text-[12px] text-muted">Sin resultados</div>}
                  {matchingContacts.map(c => (
                    <button key={c.id} onClick={()=>{ setF({...f, contactId:c.id, institution:c.institution}); setContactQuery(''); }}
                      className="w-full text-left px-3 py-2 hover:bg-[#1f1f33] text-[12px]">
                      <div className="font-medium">{c.name}</div>
                      <div className="text-[11px] text-muted">{c.institution} · {c.city}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </Field>

        <Field label="Equipo médico de interés" className="col-span-2">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
            {EQUIPMENT.map(eq => (
              <Checkbox key={eq.id} label={eq.label}
                checked={f.equipment.includes(eq.id)}
                onChange={()=>toggleEquipment(eq.id)}/>
            ))}
          </div>
        </Field>

        <Field label="Valor estimado (MXN)" required>
          <TextInput type="number" value={f.value} onChange={(v)=>setF({...f,value:v})} placeholder="0"/>
        </Field>
        <Field label="Probabilidad de cierre (%)">
          <div className="flex items-center gap-3">
            <input type="range" min="0" max="100" step="5" value={f.probability}
              onChange={(e)=>setF({...f, probability: Number(e.target.value)})}
              className="flex-1 accent-purple-500"/>
            <span className="text-[13px] font-semibold tabular-nums w-12 text-right">{f.probability}%</span>
          </div>
        </Field>

        <Field label="Fecha estimada de cierre" required>
          <TextInput type="date" value={f.closeDate} onChange={(v)=>setF({...f,closeDate:v})}/>
        </Field>
        <Field label="Etapa inicial">
          <Select value={f.stage} onChange={(v)=>setF({...f,stage:v})}
            options={STAGES.map(s => ({ value:s.id, label:s.label }))}/>
        </Field>

        <Field label="Vendedor asignado" className="col-span-2">
          <div className="grid grid-cols-4 gap-2">
            {SELLERS.map(s => (
              <button key={s.id} onClick={()=>setF({...f, seller:s.id})}
                className={`flex items-center gap-2 px-2.5 py-2 rounded-lg hairline text-left transition-colors
                  ${f.seller===s.id ? 'bg-[#1f1f33]' : 'hover:bg-[#1a1a2a]'}`}
                style={{ borderColor: f.seller===s.id ? s.color : '#2A2A45' }}>
                <Avatar seller={s} size={22}/>
                <span className="text-[12px] truncate">{s.name.split(' ')[0]}</span>
              </button>
            ))}
          </div>
        </Field>

        <Field label="Notas / contexto inicial" className="col-span-2">
          <Textarea value={f.notes} onChange={(v)=>setF({...f,notes:v})} rows={3}
            placeholder="Contexto, próximos pasos, competencia, etc."/>
        </Field>
      </div>
    </Modal>
  );
}

Object.assign(window, { NewDealModal });
