// Projects module data — projects, tasks, invoices, costs, policies, project contacts
const PROJECT_STAGES = [
  { id:'contract',   label:'Contrato firmado',   color:'#8888AA' },
  { id:'po',         label:'Orden de compra',    color:'#3B82F6' },
  { id:'logistics',  label:'Logística / Envío',  color:'#7C3AED' },
  { id:'install',    label:'Instalación',        color:'#F59E0B' },
  { id:'training',   label:'Capacitación',       color:'#EC4899' },
  { id:'delivery',   label:'Entrega formal',     color:'#10B981' },
  { id:'support',    label:'Soporte post-venta', color:'#06B6D4' },
];

const PROJECT_ROLES = ['Decisor', 'Técnico', 'Administrativo', 'Usuario Final'];

const COST_CATEGORIES = [
  { id:'equipo',       label:'Equipo médico',     color:'#7C3AED' },
  { id:'instalacion',  label:'Instalación',       color:'#3B82F6' },
  { id:'logistica',    label:'Logística',         color:'#F59E0B' },
  { id:'capacitacion', label:'Capacitación',      color:'#EC4899' },
  { id:'mantenimiento',label:'Mantenimiento',     color:'#06B6D4' },
  { id:'viajes',       label:'Gastos de viaje',   color:'#10B981' },
  { id:'otros',        label:'Otros',             color:'#8888AA' },
];

const PROJECTS = [
  {
    id:'p1',
    name:'Instalación Ultrasonidos — TecSalud MTY',
    client:'TecSalud — Hospital Zambrano Hellion',
    clientContactId:'c2',
    seller:'s1',
    status:'active',
    description:'Instalación y capacitación de 3 equipos Mindray DC-70 en áreas de ginecología, urgencias y UCI.',
    startDate:'2026-01-15',
    estimatedDelivery:'2026-06-15',
    contractValue: 850000,
    progress: 70,
    equipment: ['Mindray DC-70 (x3)'],
    team: ['s1','s3'],
    linkedContacts: [
      { contactId:'c2', role:'Decisor',        lastInteraction:'2026-04-21', channel:'Email',   nextAction:'Firma acta de instalación — 02-may' },
      { contactId:'c1', role:'Técnico',        lastInteraction:'2026-04-18', channel:'Teléfono',nextAction:'Confirmar calendario capacitación' },
    ],
    companies: [
      { id:'co1', name:'TecSalud — Zambrano Hellion', type:'Hospital privado', city:'Monterrey',
        phone:'+52 81 8888 2000', address:'Batallón de San Patricio 112, San Pedro Garza García',
        rfc:'ITE430222SE9', contractNo:'TSH-2026-008', contractUntil:'2029-01-14', primaryContactId:'c2' },
      { id:'co2', name:'Mindray México (Proveedor)', type:'Proveedor', city:'CDMX',
        phone:'+52 55 5980 2200', address:'Av. Vasco de Quiroga 3900, Santa Fe, CDMX',
        rfc:'MME120315KD2', contractNo:'MIN-DIST-2024', contractUntil:'2027-03-30', primaryContactId:null },
    ],
    tasks: [
      { id:'t1',  title:'Firma de contrato maestro',      stage:'contract',  assignee:'s1', dueDate:'2026-01-15', progress:100, equipment:'—',                   notes:'Firmado 15-ene',  tags:[] },
      { id:'t2',  title:'Emisión OC global (3 equipos)',  stage:'po',        assignee:'s1', dueDate:'2026-02-01', progress:100, equipment:'Mindray DC-70',       notes:'OC TSH-0301',     tags:[] },
      { id:'t3',  title:'Importación aduana Laredo',      stage:'logistics', assignee:'s3', dueDate:'2026-03-10', progress:100, equipment:'Mindray DC-70 (x3)',  notes:'Despachado 05-mar',tags:[] },
      { id:'t4',  title:'Instalación equipo #1 — UCI',    stage:'install',   assignee:'s3', dueDate:'2026-04-28', progress:85,  equipment:'Mindray DC-70 #1',    notes:'Montaje de carro y calibración', tags:['En revisión'] },
      { id:'t5',  title:'Instalación equipo #2 — GyO',    stage:'install',   assignee:'s3', dueDate:'2026-05-03', progress:40,  equipment:'Mindray DC-70 #2',    notes:'Pendiente toma corriente grado hospital', tags:['Bloqueado'] },
      { id:'t6',  title:'Instalación equipo #3 — Urg.',   stage:'install',   assignee:'s3', dueDate:'2026-05-10', progress:10,  equipment:'Mindray DC-70 #3',    notes:'',                tags:[] },
      { id:'t7',  title:'Capacitación médicos UCI',       stage:'training',  assignee:'s1', dueDate:'2026-05-18', progress:0,   equipment:'Mindray DC-70',       notes:'12 médicos',      tags:[] },
      { id:'t8',  title:'Capacitación residentes',        stage:'training',  assignee:'s1', dueDate:'2026-05-22', progress:0,   equipment:'Mindray DC-70',       notes:'',                tags:[] },
      { id:'t9',  title:'Entrega formal + acta',          stage:'delivery',  assignee:'s1', dueDate:'2026-06-05', progress:0,   equipment:'—',                   notes:'',                tags:[] },
      { id:'t10', title:'Apertura soporte + garantías',   stage:'support',   assignee:'s1', dueDate:'2026-06-15', progress:0,   equipment:'Mindray DC-70 (x3)',  notes:'',                tags:[] },
    ],
    activities: [
      { id:'pa1', date:'2026-04-22T10:30', type:'meeting',  seller:'s1', title:'Reunión de avance con Ing. Peña', duration:45, participants:['c2','s1','s3'], description:'Revisión de cronograma de instalación y bloqueos.', result:'Ok con retraso de 3 días en equipo #2.', nextAction:'Verificar suministro eléctrico GyO', nextDate:'2026-04-26' },
      { id:'pa2', date:'2026-04-20T09:00', type:'visit',    seller:'s3', title:'Visita técnica UCI',               duration:120,participants:['s3','c1'],       description:'Inspección de sitio, mediciones eléctricas y espacio.', result:'Listo para instalación equipo #1.', nextAction:'Programar instalación',         nextDate:'2026-04-28' },
      { id:'pa3', date:'2026-04-18T14:00', type:'install',  seller:'s3', title:'Inicio montaje equipo #1',         duration:180,participants:['s3'],            description:'Ensamble de carro, conexión a red, calibración inicial.', result:'Avance 85%, falta validación clínica.', nextAction:'Validación clínica', nextDate:'2026-04-28' },
      { id:'pa4', date:'2026-04-14T11:00', type:'call',     seller:'s1', title:'Llamada coordinación aduanas',     duration:20, participants:['s1'],            description:'Seguimiento despacho aduana Laredo.',                      result:'Liberado, en tránsito a MTY.',          nextAction:'—',                            nextDate:'' },
      { id:'pa5', date:'2026-04-10T16:00', type:'email',    seller:'s1', title:'Envío OC equipo #3',               duration:5,  participants:['s1','c2'],       description:'Confirmación de orden complementaria.',                    result:'Confirmada',                             nextAction:'—',                            nextDate:'' },
    ],
    policies: [
      { id:'pol1', equipment:'Mindray DC-70 #1 (UCI)', policyNo:'POL-MIN-2026-01',
        provider:'Mindray Service MX', coverage:'Preventivo + Correctivo',
        startDate:'2026-02-01', endDate:'2026-05-06', status:'warning', cost: 68000 },
      { id:'pol2', equipment:'Mindray DC-70 #2 (GyO)', policyNo:'POL-MIN-2026-02',
        provider:'Mindray Service MX', coverage:'Preventivo + Partes',
        startDate:'2026-02-01', endDate:'2027-02-01', status:'active', cost: 72000 },
      { id:'pol3', equipment:'Mindray DC-70 #3 (Urg.)', policyNo:'POL-MIN-2026-03',
        provider:'Mindray Service MX', coverage:'Preventivo',
        startDate:'2026-02-01', endDate:'2027-02-01', status:'active', cost: 58000 },
    ],
    invoices: [
      { id:'inv1', folio:'F-00312', concept:'Anticipo 40% contrato',  amount: 340000, issueDate:'2026-01-20', dueDate:'2026-02-05', status:'paid'    },
      { id:'inv2', folio:'F-00367', concept:'Equipo #1 entregado',    amount: 170000, issueDate:'2026-03-15', dueDate:'2026-04-14', status:'paid'    },
      { id:'inv3', folio:'F-00402', concept:'Equipo #2 entregado',    amount: 170000, issueDate:'2026-04-10', dueDate:'2026-05-10', status:'pending' },
      { id:'inv4', folio:'F-00418', concept:'Servicios de instalación',amount:  85000, issueDate:'2026-04-18', dueDate:'2026-05-18', status:'pending' },
    ],
    costs: [
      { id:'co1', date:'2026-02-01', category:'equipo',        concept:'Compra 3 equipos Mindray',     amount: 420000, vendor:'Mindray México' },
      { id:'co2', date:'2026-03-05', category:'logistica',     concept:'Importación + transporte MTY', amount:  38000, vendor:'Logística DHL' },
      { id:'co3', date:'2026-04-18', category:'instalacion',   concept:'Mano de obra técnica UCI',     amount:  22000, vendor:'Interno' },
      { id:'co4', date:'2026-04-22', category:'viajes',        concept:'Viáticos equipo técnico MTY',  amount:   8500, vendor:'Interno' },
      { id:'co5', date:'2026-05-15', category:'capacitacion',  concept:'Instructor certificado',       amount:  18000, vendor:'Mindray Training' },
      { id:'co6', date:'2026-03-01', category:'mantenimiento', concept:'Pólizas año 1 (x3)',           amount: 198000, vendor:'Mindray Service' },
    ],
    costsBudget: 740000,
    weeklyCosts: [0, 85000, 170000, 230000, 280000, 340000, 420000, 458000, 480000, 522000, 560000, 588000, 610000, 708000], // accumulating
  },

  {
    id:'p2',
    name:'Monitores UCI — IMSS Querétaro',
    client:'IMSS Regional Querétaro',
    clientContactId:'c5',
    seller:'s2',
    status:'active',
    description:'Provisión, instalación y capacitación de 8 monitores de signos vitales para la nueva UCI.',
    startDate:'2026-02-20',
    estimatedDelivery:'2026-07-30',
    contractValue: 1200000,
    progress: 35,
    equipment: ['Monitor BeneVision N15 (x8)'],
    team: ['s2'],
    linkedContacts: [
      { contactId:'c5', role:'Administrativo', lastInteraction:'2026-04-19', channel:'Email', nextAction:'Enviar cronograma revisado' },
      { contactId:'c3', role:'Técnico',        lastInteraction:'2026-04-12', channel:'Teléfono', nextAction:'Confirmar site survey' },
    ],
    companies: [
      { id:'co3', name:'IMSS Regional Querétaro', type:'Hospital público', city:'Querétaro',
        phone:'+52 442 229 0900', address:'Av. 5 de Febrero 105, Querétaro',
        rfc:'IMS421230I45', contractNo:'IMSS-LIC-2026-045', contractUntil:'2028-07-30', primaryContactId:'c5' },
    ],
    tasks: [
      { id:'t11', title:'Firma de contrato licitación',    stage:'contract',  assignee:'s2', dueDate:'2026-02-20', progress:100, equipment:'—',                     notes:'LIC-2026-045', tags:[] },
      { id:'t12', title:'OC oficial',                      stage:'po',        assignee:'s2', dueDate:'2026-03-15', progress:100, equipment:'BeneVision N15',        notes:'',             tags:[] },
      { id:'t13', title:'Producción proveedor',            stage:'logistics', assignee:'s2', dueDate:'2026-05-10', progress:50,  equipment:'BeneVision N15 (x8)',   notes:'Lead time 60d',tags:['En revisión'] },
      { id:'t14', title:'Site survey UCI',                 stage:'logistics', assignee:'s2', dueDate:'2026-04-30', progress:70,  equipment:'—',                     notes:'Programado 28-abr', tags:['Urgente'] },
      { id:'t15', title:'Instalación lote 1 (4 monitores)',stage:'install',   assignee:'s2', dueDate:'2026-06-15', progress:0,   equipment:'BeneVision N15 (x4)',   notes:'',             tags:[] },
      { id:'t16', title:'Instalación lote 2 (4 monitores)',stage:'install',   assignee:'s2', dueDate:'2026-06-30', progress:0,   equipment:'BeneVision N15 (x4)',   notes:'',             tags:[] },
      { id:'t17', title:'Capacitación enfermería',         stage:'training',  assignee:'s2', dueDate:'2026-07-15', progress:0,   equipment:'BeneVision N15',        notes:'20 enfermeros',tags:[] },
      { id:'t18', title:'Entrega formal IMSS',             stage:'delivery',  assignee:'s2', dueDate:'2026-07-30', progress:0,   equipment:'—',                     notes:'',             tags:[] },
    ],
    activities: [
      { id:'pa6', date:'2026-04-19T10:00', type:'email',   seller:'s2', title:'Envío de cronograma revisado',  duration:10,  participants:['s2','c5'], description:'Cronograma con fechas de instalación actualizadas tras delay de producción.', result:'En revisión por Administrativo.', nextAction:'Confirmación', nextDate:'2026-04-26' },
      { id:'pa7', date:'2026-04-12T11:30', type:'call',    seller:'s2', title:'Coordinación site survey',      duration:25,  participants:['s2','c3'], description:'Agendar visita técnica previa.',                                                  result:'Programada 28-abr.',              nextAction:'Visita',       nextDate:'2026-04-28' },
      { id:'pa8', date:'2026-03-20T15:00', type:'meeting', seller:'s2', title:'Reunión arranque proyecto',     duration:60,  participants:['s2','c5','c3'], description:'Kickoff con IMSS y equipos involucrados.',                                  result:'Plan aprobado.',                   nextAction:'Iniciar producción', nextDate:'2026-03-25' },
    ],
    policies: [
      { id:'pol4', equipment:'BeneVision N15 — Lote UCI', policyNo:'POL-MIN-2025-Q4',
        provider:'Mindray Service MX', coverage:'Preventivo',
        startDate:'2025-04-25', endDate:'2026-04-24', status:'expired', cost: 95000 },
    ],
    invoices: [
      { id:'inv5', folio:'F-00351', concept:'Anticipo 30% licitación', amount: 360000, issueDate:'2026-02-25', dueDate:'2026-03-27', status:'paid'   },
      { id:'inv6', folio:'F-00389', concept:'Avance producción',       amount: 240000, issueDate:'2026-04-05', dueDate:'2026-05-05', status:'overdue'},
    ],
    costs: [
      { id:'co7',  date:'2026-03-15', category:'equipo',       concept:'OC 8 monitores',          amount: 640000, vendor:'Mindray México' },
      { id:'co8',  date:'2026-04-10', category:'logistica',    concept:'Transporte preliminar',   amount:  18000, vendor:'Estafeta' },
      { id:'co9',  date:'2026-04-20', category:'viajes',       concept:'Viáticos site survey',    amount:   6200, vendor:'Interno' },
    ],
    costsBudget: 920000,
    weeklyCosts: [0, 0, 0, 0, 0, 640000, 640000, 648000, 658000, 664200],
  },

  {
    id:'p3',
    name:'Ventiladores — Christus Muguerza GDL',
    client:'Christus Muguerza Alta Especialidad',
    clientContactId:'c3',
    seller:'s2',
    status:'active',
    description:'Entrega e instalación de 2 ventiladores mecánicos Dräger con capacitación completa.',
    startDate:'2025-11-10',
    estimatedDelivery:'2026-05-05',
    contractValue: 620000,
    progress: 95,
    equipment: ['Dräger Evita V600 (x2)'],
    team: ['s2','s1'],
    linkedContacts: [
      { contactId:'c3', role:'Decisor',  lastInteraction:'2026-04-21', channel:'Reunión', nextAction:'Firma acta final — 05-may' },
    ],
    companies: [
      { id:'co4', name:'Christus Muguerza Alta Especialidad', type:'Hospital privado', city:'Guadalajara',
        phone:'+52 81 8399 3400', address:'Hidalgo 2525 Pte., Monterrey',
        rfc:'CMA800515V12', contractNo:'CMAE-2025-072', contractUntil:'2028-11-09', primaryContactId:'c3' },
      { id:'co5', name:'Dräger México', type:'Proveedor', city:'CDMX',
        phone:'+52 55 5201 8000', address:'Germán Gedovius 10289, Tijuana',
        rfc:'DME900301PA1', contractNo:'DRG-DIST-2023', contractUntil:'2026-12-31', primaryContactId:null },
    ],
    tasks: [
      { id:'t19', title:'Contrato maestro',          stage:'contract',  assignee:'s2', dueDate:'2025-11-10', progress:100, equipment:'—',                  notes:'Firmado', tags:[] },
      { id:'t20', title:'OC ventiladores',           stage:'po',        assignee:'s2', dueDate:'2025-11-25', progress:100, equipment:'Dräger Evita V600',  notes:'',        tags:[] },
      { id:'t21', title:'Importación y transporte',  stage:'logistics', assignee:'s2', dueDate:'2026-02-15', progress:100, equipment:'Dräger Evita V600 (x2)', notes:'',    tags:[] },
      { id:'t22', title:'Instalación UCI',           stage:'install',   assignee:'s1', dueDate:'2026-04-05', progress:100, equipment:'Dräger Evita V600 (x2)', notes:'OK',  tags:[] },
      { id:'t23', title:'Capacitación terapia resp.',stage:'training',  assignee:'s1', dueDate:'2026-04-25', progress:100, equipment:'Dräger Evita V600', notes:'Completa', tags:[] },
      { id:'t24', title:'Entrega formal + acta',     stage:'delivery',  assignee:'s2', dueDate:'2026-05-05', progress:60,  equipment:'—',                  notes:'Pendiente firma médico', tags:['Urgente'] },
      { id:'t25', title:'Apertura soporte',          stage:'support',   assignee:'s2', dueDate:'2026-05-10', progress:0,   equipment:'Dräger Evita V600 (x2)', notes:'',    tags:[] },
    ],
    activities: [
      { id:'pa9',  date:'2026-04-21T12:00', type:'meeting',  seller:'s2', title:'Reunión de cierre',            duration:40, participants:['s2','c3'], description:'Revisión final antes de firma de acta.',                 result:'Firma programada 05-may.',     nextAction:'Acta',       nextDate:'2026-05-05' },
      { id:'pa10', date:'2026-04-23T09:30', type:'training', seller:'s1', title:'Capacitación terapia resp.',   duration:240,participants:['s1','c3'], description:'Sesión práctica con 8 médicos.',                          result:'Completada.',                  nextAction:'Evaluación', nextDate:'2026-04-30' },
      { id:'pa11', date:'2026-04-05T08:00', type:'install',  seller:'s1', title:'Instalación UCI',              duration:300,participants:['s1'],       description:'Montaje y pruebas de 2 ventiladores.',                     result:'Instalación OK.',              nextAction:'Capacitación', nextDate:'2026-04-23' },
    ],
    policies: [
      { id:'pol5', equipment:'Dräger Evita V600 (x2)', policyNo:'POL-DRG-2026-11',
        provider:'Dräger Service', coverage:'Preventivo + Correctivo + Partes',
        startDate:'2026-04-05', endDate:'2026-10-21', status:'active', cost: 140000 },
    ],
    invoices: [
      { id:'inv7', folio:'F-00289', concept:'Anticipo 50% contrato',  amount: 310000, issueDate:'2025-11-15', dueDate:'2025-12-15', status:'paid' },
      { id:'inv8', folio:'F-00345', concept:'Equipos entregados',     amount: 186000, issueDate:'2026-02-20', dueDate:'2026-03-22', status:'paid' },
      { id:'inv9', folio:'F-00410', concept:'Instalación + cap. 20%', amount: 124000, issueDate:'2026-04-15', dueDate:'2026-05-15', status:'pending' },
    ],
    costs: [
      { id:'co10', date:'2025-11-28', category:'equipo',        concept:'2 ventiladores Dräger',      amount: 320000, vendor:'Dräger México' },
      { id:'co11', date:'2026-02-01', category:'logistica',     concept:'Importación + transporte',   amount:  24000, vendor:'DHL' },
      { id:'co12', date:'2026-04-05', category:'instalacion',   concept:'Mano de obra técnica',       amount:  18000, vendor:'Interno' },
      { id:'co13', date:'2026-04-23', category:'capacitacion',  concept:'Instructor certificado',     amount:  22000, vendor:'Dräger Training' },
      { id:'co14', date:'2026-04-05', category:'mantenimiento', concept:'Póliza año 1',               amount: 140000, vendor:'Dräger Service' },
      { id:'co15', date:'2026-02-18', category:'viajes',        concept:'Viáticos equipo',            amount:   9800, vendor:'Interno' },
    ],
    costsBudget: 540000,
    weeklyCosts: [0, 320000, 320000, 344000, 344000, 353800, 353800, 371800, 393800, 533800],
  },
];

window.CRMData.PROJECT_STAGES   = PROJECT_STAGES;
window.CRMData.PROJECT_ROLES    = PROJECT_ROLES;
window.CRMData.COST_CATEGORIES  = COST_CATEGORIES;
window.CRMData.PROJECTS         = PROJECTS;
window.CRMData.projectById      = (id) => PROJECTS.find(p => p.id === id);
