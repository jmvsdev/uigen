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

  const s     = semaforo(contract);
  const color = SEMAFORO_COLOR[s];
  const dias  = diasRestantes(contract.fechaVence);

  const handleDelete = () => {
    if (window.confirm(`¿Eliminar el contrato ${contract.numero}? Esta acción no se puede deshacer.`)) {
      dispatch({ type: 'DELETE_CONTRACT', id: contract.id });
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex justify-end"
         style={{ background: 'rgba(5,5,12,0.6)' }}
         onClick={onClose}>
      <div className="w-full max-w-[480px] bg-panel h-full overflow-y-auto hairline-l fade-in"
           onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div className="flex items-start justify-between px-5 py-4 hairline-b sticky top-0 bg-panel z-10">
          <div>
            <div className="flex items-center gap-2">
              <div style={{
                width: 10, height: 10, borderRadius: '50%', background: color,
                boxShadow: s !== 'verde' && s !== 'gris' ? `0 0 6px ${color}` : 'none',
              }}/>
              <h2 className="text-[15px] font-semibold">{contract.numero}</h2>
            </div>
            <p className="text-[12px] text-muted mt-0.5">{contract.clienteNombre}</p>
          </div>
          <div className="flex items-center gap-1.5">
            <Button size="sm" variant="outline" icon="edit" onClick={() => onEdit(contract)}>Editar</Button>
            <button onClick={onClose} className="text-muted hover:text-ink p-1 rounded ml-1">
              <Icon name="x" size={18}/>
            </button>
          </div>
        </div>

        <div className="px-5 py-4 space-y-4">
          {/* Alerta de semáforo */}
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
              { label: 'Tipo',        value: contract.tipo },
              { label: 'Estado',      value: <EstadoBadge estado={contract.estado}/> },
              { label: 'Fecha inicio',value: fmtDateShort(contract.fechaInicio) },
              { label: 'Vencimiento', value: <span style={{ color }}>{fmtDateShort(contract.fechaVence)}</span> },
              { label: 'Monto',       value: <span className="font-semibold text-purple2">{fmtMx(contract.monto)}</span> },
              { label: 'Moneda',      value: contract.moneda },
              { label: 'Responsable', value: contract.responsable || '—' },
              { label: 'Creado',      value: fmtDateShort(contract.creadoEn) },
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
    if (open) {
      setForm(initial ? { ...initial, monto: String(initial.monto) } : empty);
      setErrors({});
    }
  }, [open, initial]);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const validate = () => {
    const e = {};
    if (!form.numero.trim()) e.numero    = 'Requerido';
    if (!form.fechaVence)    e.fechaVence = 'Requerido';
    if (!form.clienteId)     e.clienteId  = 'Selecciona un cliente';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = () => {
    if (!validate()) return;
    const contact = state.contacts.find(c => c.id === form.clienteId);
    onSave({
      ...form,
      id:            initial?.id || 'ctr-' + Date.now(),
      monto:         parseFloat(form.monto) || 0,
      clienteNombre: contact?.institution || contact?.name || form.clienteNombre,
      creadoEn:      initial?.creadoEn || new Date().toISOString().slice(0, 10),
    });
  };

  const clienteOpts = state.contacts
    .filter(c => c.institution || c.name)
    .map(c => ({ value: c.id, label: c.institution || c.name }))
    .sort((a, b) => a.label.localeCompare(b.label));

  return (
    <Modal open={open} onClose={onClose}
      title={initial ? 'Editar contrato' : 'Nuevo contrato'}
      subtitle={initial ? `Editando ${initial.numero}` : 'Completa los datos del contrato'}
      footer={<>
        <Button variant="outline" onClick={onClose}>Cancelar</Button>
        <Button variant="primary" onClick={handleSave}>
          {initial ? 'Guardar cambios' : 'Crear contrato'}
        </Button>
      </>}>
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Número de contrato" required>
            <TextInput value={form.numero} onChange={v => set('numero', v)} placeholder="CTR-2026-001"/>
            {errors.numero && <span className="text-[10px] text-[#EF4444] mt-0.5 block">{errors.numero}</span>}
          </Field>
          <Field label="Tipo">
            <Select value={form.tipo} onChange={v => set('tipo', v)}
              options={TIPOS_CONTRATO.map(t => ({ value: t, label: t }))}/>
          </Field>
        </div>

        <Field label="Cliente" required>
          <Select value={form.clienteId} onChange={v => set('clienteId', v)}
            placeholder="Selecciona un cliente…" options={clienteOpts}/>
          {errors.clienteId && <span className="text-[10px] text-[#EF4444] mt-0.5 block">{errors.clienteId}</span>}
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Estado">
            <Select value={form.estado} onChange={v => set('estado', v)}
              options={ESTADOS_CONTRATO.map(e => ({ value: e, label: e }))}/>
          </Field>
          <Field label="Responsable">
            <TextInput value={form.responsable} onChange={v => set('responsable', v)} placeholder="Ana Martínez"/>
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Fecha de inicio">
            <TextInput type="date" value={form.fechaInicio} onChange={v => set('fechaInicio', v)}/>
          </Field>
          <Field label="Fecha de vencimiento" required>
            <TextInput type="date" value={form.fechaVence} onChange={v => set('fechaVence', v)}/>
            {errors.fechaVence && <span className="text-[10px] text-[#EF4444] mt-0.5 block">{errors.fechaVence}</span>}
          </Field>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <Field label="Monto" className="col-span-2">
            <TextInput type="number" value={form.monto} onChange={v => set('monto', v)} placeholder="120000"/>
          </Field>
          <Field label="Moneda">
            <Select value={form.moneda} onChange={v => set('moneda', v)}
              options={[{ value: 'MXN', label: 'MXN' }, { value: 'USD', label: 'USD' }]}/>
          </Field>
        </div>

        <Field label="Cláusulas clave">
          <Textarea value={form.clausulas} onChange={v => set('clausulas', v)}
            placeholder="Términos importantes del contrato…" rows={3}/>
        </Field>

        <Field label="Notas">
          <Textarea value={form.notas} onChange={v => set('notas', v)}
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
  const rojosCount = state.contracts.filter(c => semaforo(c) === 'rojo').length;

  const tabs = [
    { id: 'dashboard', label: 'Dashboard',  icon: 'dashboard' },
    { id: 'lista',     label: 'Contratos',  icon: 'contracts' },
    { id: 'porVencer', label: 'Por vencer', icon: 'alert',    badge: rojosCount },
    { id: 'reportes',  label: 'Reportes',   icon: 'bars' },
  ];

  const handleNew = () => { setEditContract(null); setFormOpen(true); };
  const handleEdit = c => { setEditContract(c); setFormOpen(true); setOpenId(null); };
  const handleSave = contract => {
    dispatch({ type: editContract ? 'EDIT_CONTRACT' : 'ADD_CONTRACT', contract });
    setFormOpen(false);
    setEditContract(null);
  };

  return (
    <div className="flex flex-col h-full fade-in">
      {/* Header con tabs */}
      <div className="px-5 pt-5 pb-0 hairline-b">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-[17px] font-semibold tracking-tight">Contratos</h1>
            <p className="text-[12px] text-muted">Gestión y seguimiento de contratos comerciales</p>
          </div>
          <Button variant="primary" icon="plus" onClick={handleNew}>Nuevo contrato</Button>
        </div>

        <div className="flex gap-0 -mb-px overflow-x-auto">
          {tabs.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`flex items-center gap-1.5 px-4 py-2.5 text-[12.5px] font-medium border-b-2 transition-colors whitespace-nowrap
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

      {/* Contenido de la pestaña activa */}
      <div className="flex-1 overflow-y-auto">
        {tab === 'dashboard' && <ContractsDashboard state={state} onNav={setTab}/>}
        {tab === 'lista'     && <ContractsTable state={state} onOpen={setOpenId} onNew={handleNew}/>}
        {tab === 'porVencer' && <ContractsPorVencer state={state} onOpen={setOpenId}/>}
        {tab === 'reportes'  && <ContractsReportes state={state}/>}
      </div>

      {/* Panel de detalle */}
      {openId && (
        <ContractDetail contractId={openId} state={state} dispatch={dispatch}
          onClose={() => setOpenId(null)} onEdit={handleEdit}/>
      )}

      {/* Modal de formulario */}
      <ContractForm open={formOpen}
        onClose={() => { setFormOpen(false); setEditContract(null); }}
        initial={editContract} state={state} onSave={handleSave}/>
    </div>
  );
}
