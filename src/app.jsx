// Main App shell — sidebar (desktop + mobile drawer) + router + global state
const { useReducer, useState: useStateA, useEffect: useEffectA } = React;

function appReducer(state, action) {
  switch (action.type) {
    case 'ADD_CONTACT':  return { ...state, contacts: [action.contact, ...state.contacts] };
    case 'ADD_ACTIVITY': return {
      ...state,
      activities: [action.activity, ...state.activities],
      contacts: state.contacts.map(c =>
        c.id === action.activity.contactId ? { ...c, lastContact: action.activity.date.slice(0,10) } : c
      ),
    };
    case 'ADD_DEAL':     return { ...state, deals: [action.deal, ...state.deals] };
    case 'MOVE_DEAL':    return {
      ...state,
      deals: state.deals.map(d =>
        d.id === action.dealId ? { ...d, stage: action.stage, probability: action.probability ?? d.probability, daysInStage: 0 } : d
      ),
    };
    case 'ADD_SURVEY':   return { ...state, surveys: [action.survey, ...state.surveys] };
    case 'ADD_SURVEY_RESPONSE': return {
      ...state,
      surveys: state.surveys.map(sv =>
        sv.id === action.surveyId
          ? { ...sv, responses: [...(sv.responses || []), action.response] }
          : sv
      ),
      contacts: state.contacts.map(c =>
        c.id === action.contactId
          ? {
              ...c,
              validado: action.validado,
              ...(action.contactName  ? { name:  action.contactName  } : {}),
              ...(action.contactTitle ? { title: action.contactTitle } : {}),
              lastContact:  new Date().toISOString().slice(0,10),
              firstContact: c.firstContact || new Date().toISOString().slice(0,10),
            }
          : c
      ),
    };
    case 'ADD_PROJECT':    return { ...state, projects: [action.project, ...state.projects] };
    case 'ADD_CONTRACT':   return { ...state, contracts: [action.contract, ...state.contracts] };
    case 'EDIT_CONTRACT':  return { ...state, contracts: state.contracts.map(c => c.id === action.contract.id ? action.contract : c) };
    case 'DELETE_CONTRACT':return { ...state, contracts: state.contracts.filter(c => c.id !== action.id) };
    case 'MOVE_TASK':    return {
      ...state,
      projects: state.projects.map(p =>
        p.id === action.projectId
          ? { ...p, tasks: p.tasks.map(t => t.id === action.taskId ? { ...t, stage: action.stage } : t) }
          : p
      ),
    };
    case 'LOAD_ALL': return {
      ...state,
      contacts:   action.contacts   ?? state.contacts,
      deals:      action.deals      ?? state.deals,
      activities: action.activities ?? state.activities,
      contracts:  action.contracts  ?? state.contracts,
    };
    default: return state;
  }
}

function App() {
  const { CRMData } = window;
  const [state, dispatch] = useReducer(appReducer, {
    contacts:  CRMData.CONTACTS,
    deals:     CRMData.DEALS,
    activities:CRMData.ACTIVITIES,
    surveys:   CRMData.SURVEYS,
    projects:  CRMData.PROJECTS,
    contracts: CRMData.CONTRACTS,
  });

  const [route, setRoute] = useStateA('dashboard');
  const [openContact, setOpenContact] = useStateA(null);
  const [openDeal, setOpenDeal] = useStateA(null);
  const [newDealOpen, setNewDealOpen] = useStateA(false);
  const [newDealStage, setNewDealStage] = useStateA('prospect');
  const [mobileNav, setMobileNav] = useStateA(false);
  const [bannerVisible, setBannerVisible] = useStateA(true);

  useEffectA(() => {
    if (!window.API) return;
    Promise.all([
      window.API.get('/api/contacts'),
      window.API.get('/api/opportunities'),
      window.API.get('/api/activities'),
      window.API.get('/api/contracts'),
    ]).then(([contacts, deals, activities, contracts]) => {
      dispatch({ type: 'LOAD_ALL', contacts, deals, activities, contracts });
    }).catch(err => console.warn('API no disponible, usando datos locales:', err));
  }, []);

  const apiDispatch = async (action) => {
    if (!window.API) { dispatch(action); return; }
    try {
      switch (action.type) {
        case 'ADD_CONTACT': {
          const saved = await window.API.post('/api/contacts', action.contact);
          dispatch({ ...action, contact: saved });
          break;
        }
        case 'ADD_DEAL': {
          const saved = await window.API.post('/api/opportunities', action.deal);
          dispatch({ ...action, deal: saved });
          break;
        }
        case 'MOVE_DEAL': {
          await window.API.put(`/api/opportunities/${action.dealId}`, { stage: action.stage, probability: action.probability, daysInStage: 0 });
          dispatch(action);
          break;
        }
        case 'ADD_ACTIVITY': {
          const saved = await window.API.post('/api/activities', action.activity);
          dispatch({ ...action, activity: saved });
          break;
        }
        case 'ADD_CONTRACT': {
          const saved = await window.API.post('/api/contracts', action.contract);
          dispatch({ ...action, contract: saved });
          break;
        }
        case 'EDIT_CONTRACT': {
          const saved = await window.API.put(`/api/contracts/${action.contract.id}`, action.contract);
          dispatch({ ...action, contract: saved });
          break;
        }
        case 'DELETE_CONTRACT': {
          await window.API.delete(`/api/contracts/${action.id}`);
          dispatch(action);
          break;
        }
        default:
          dispatch(action);
      }
    } catch (err) {
      console.error('API error, aplicando localmente:', err);
      dispatch(action);
    }
  };

  const { semaforo } = window.CRMData;
  const contractBadges = { contracts: state.contracts.filter(c => semaforo(c) === 'rojo').length };

  const nav = (r) => { setRoute(r); setOpenContact(null); setOpenDeal(null); setMobileNav(false); };
  const showNewDeal = (stage='prospect') => { setNewDealStage(stage); setNewDealOpen(true); };

  return (
    <div className="flex flex-col md:flex-row h-full bg-app text-ink">
      {/* Desktop sidebar */}
      <div className="sidebar-desktop">
        <Sidebar route={route} onNav={nav} onNewDeal={()=>showNewDeal()} badges={contractBadges}/>
      </div>

      {/* Mobile top bar */}
      <div className="topbar-mobile items-center justify-between px-4 py-3 hairline-b bg-panel sticky top-0 z-30">
        <button onClick={()=>setMobileNav(true)} className="icon-btn p-1.5 rounded-md hover:bg-[#1f1f33]">
          <Icon name="menu" size={18}/>
        </button>
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md flex items-center justify-center text-white font-bold text-[11px]"
               style={{background:'linear-gradient(135deg,#7C3AED 0%,#370850 100%)'}}>G</div>
          <div className="text-[13px] font-semibold tracking-tight">Gestum CRM</div>
        </div>
        <button onClick={()=>showNewDeal()} className="icon-btn p-1.5 rounded-md text-purple2">
          <Icon name="plus" size={18}/>
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileNav && (
        <div className="fixed inset-0 z-40 flex" style={{background:'rgba(5,5,12,0.65)'}} onClick={()=>setMobileNav(false)}>
          <div className="w-[260px] bg-panel h-full slide-in-left hairline-r" onClick={(e)=>e.stopPropagation()}>
            <Sidebar route={route} onNav={nav} onNewDeal={()=>{showNewDeal(); setMobileNav(false);}} onClose={()=>setMobileNav(false)} badges={contractBadges}/>
          </div>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
      {bannerVisible && contractBadges.contracts > 0 && (
        <div className="flex items-center gap-3 px-4 py-2.5 text-[12px]"
             style={{ background: '#EF444420', borderBottom: '1px solid #EF444440' }}>
          <span style={{ color: '#EF4444' }} className="font-semibold">⚠ {contractBadges.contracts} contrato{contractBadges.contracts > 1 ? 's' : ''} por vencer</span>
          <span className="text-muted">Revisa la sección de Contratos para más detalles.</span>
          <button onClick={() => setBannerVisible(false)} className="ml-auto text-muted hover:text-ink">
            <Icon name="x" size={13}/>
          </button>
        </div>
      )}
      <main className="flex-1 min-w-0 overflow-y-auto">
        {route === 'dashboard' && <Dashboard state={state}
          onOpenContact={(id)=>setOpenContact(id)}
          onOpenDeal={(id)=>setOpenDeal(id)}
          onNav={nav}/>}
        {route === 'contacts'  && <Contacts state={state} dispatch={apiDispatch}
          onOpenContact={(id)=>setOpenContact(id)}/>}
        {route === 'pipeline'  && <Pipeline state={state} dispatch={apiDispatch}
          onOpenDeal={(id)=>setOpenDeal(id)}
          onNewDeal={(stage)=>showNewDeal(stage)}/>}
        {route === 'projects'  && <Projects state={state} dispatch={apiDispatch}
          onOpenContact={(id)=>setOpenContact(id)}/>}
        {route === 'contracts' && <Contracts state={state} dispatch={apiDispatch}/>}
        {route === 'surveys'   && <Surveys state={state} dispatch={apiDispatch}/>}
        {route === 'reports'   && <Reports state={state}/>}
      </main>

      {openContact && (
        <ContactDetail contactId={openContact} state={state} dispatch={apiDispatch}
          onClose={()=>setOpenContact(null)}
          onOpenDeal={(id)=>{ setOpenContact(null); setOpenDeal(id); }}/>
      )}
      {openDeal && (
        <DealDetail dealId={openDeal} state={state} dispatch={apiDispatch}
          onClose={()=>setOpenDeal(null)}
          onOpenContact={(id)=>{ setOpenDeal(null); setOpenContact(id); }}/>
      )}
      <NewDealModal open={newDealOpen} onClose={()=>setNewDealOpen(false)}
        state={state} initialStage={newDealStage}
        onCreate={(d)=>{ apiDispatch({ type:'ADD_DEAL', deal:d }); setNewDealOpen(false); setRoute('pipeline'); }}/>
      </div>
    </div>
  );
}

function Sidebar({ route, onNav, onNewDeal, onClose, badges = {} }) {
  const items = [
    { id:'dashboard', label:'Dashboard', icon:'dashboard' },
    { id:'contacts',  label:'Contactos', icon:'contacts' },
    { id:'pipeline',  label:'Pipeline',  icon:'pipeline' },
    { id:'contracts', label:'Contratos', icon:'contracts' },
    { id:'projects',  label:'Proyectos', icon:'projects' },
    { id:'surveys',   label:'Encuestas', icon:'surveys' },
    { id:'reports',   label:'Reportes',  icon:'bars' },
  ];
  return (
    <aside className="w-[240px] shrink-0 bg-panel hairline-r flex flex-col h-full">
      <div className="px-5 py-4 hairline-b flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-md flex items-center justify-center text-white font-bold text-[12px]"
               style={{background:'linear-gradient(135deg,#7C3AED 0%,#370850 100%)'}}>G</div>
          <div>
            <div className="text-[13px] font-semibold tracking-tight">Gestum CRM</div>
            <div className="text-[9px] text-muted uppercase tracking-wider">Equipos médicos · MX</div>
          </div>
        </div>
        {onClose && <button onClick={onClose} className="text-muted hover:text-ink p-1 rounded"><Icon name="x" size={16}/></button>}
      </div>

      <nav className="flex-1 px-2.5 py-3 space-y-0.5">
        {items.map(it => (
          <button key={it.id} onClick={()=>onNav(it.id)}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-[12.5px] font-medium nav-item
              ${route===it.id
                ? 'bg-[#1f1f33] text-ink'
                : 'text-muted hover:text-ink hover:bg-[#17172a]'}`}>
            <Icon name={it.icon} size={15}/>
            <span>{it.label}</span>
            {badges[it.id] > 0 && (
              <span className="ml-auto bg-[#EF4444] text-white rounded-full text-[9px] font-bold min-w-[15px] h-[15px] flex items-center justify-center px-1">
                {badges[it.id]}
              </span>
            )}
            {route===it.id && !badges[it.id] && <span className="ml-auto w-1 h-4 rounded-full bg-purple2"/>}
          </button>
        ))}
      </nav>

      <div className="px-2.5 py-2.5 hairline-t">
        <Button variant="primary" icon="plus" className="w-full justify-center" onClick={onNewDeal}>Nuevo deal</Button>
      </div>

      <div className="px-3.5 py-2.5 hairline-t flex items-center gap-2.5">
        <div className="w-7 h-7 rounded-full bg-green2 flex items-center justify-center text-white text-[10px] font-semibold">AM</div>
        <div className="min-w-0 flex-1">
          <div className="text-[11.5px] font-medium truncate">Ana Martínez</div>
          <div className="text-[9.5px] text-muted truncate">Gerente comercial</div>
        </div>
        <button className="text-muted hover:text-ink icon-btn"><Icon name="logout" size={13}/></button>
      </div>
    </aside>
  );
}

