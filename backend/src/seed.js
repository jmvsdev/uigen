import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { prisma } from './db.js';

const contacts = [
  { id:'h3', institution:'CHRISTUS MUGUERZA SISTEMAS HOSPITALARIOS S.A DE C.V.', type:'Hospital privado', city:'San Pedro Garza García', phone:'+52 81 8399 3400', email:'equipamiento@christusmuguerza.com', www:'christusmuguerza.com', address:'SAN PEDRO 325, Col. DEL VALLE, San Pedro Garza García, NL C.P. 66220', name:'Dr. Alejandro Ramírez', title:'Director de Equipamiento', sellerId:'s1', source:'Directorio AMM', firstContact:new Date('2026-04-15'), lastContact:new Date('2026-04-29'), beds:120, budgetMx:2000000n, decisionMaker:'Dr. Alejandro Ramírez', urgency:'caliente', currentEquipment:[], nivelAtencion:'SEGUNDO NIVEL', cluster:19, consecutivo:5 },
  { id:'h4', institution:'CLINICA HOSPITAL "SAN BARTOLO"', type:'Clínica', city:'General Escobedo', phone:'+52 81 8110 4549', email:'admin@clinicasanbartolo.mx', www:'', address:'AGUALEGUAS 114, Col. SANTA MARTHA, General Escobedo, NL C.P. 64910', name:'Dra. Claudia Muñoz', title:'Directora General', sellerId:'s2', source:'Directorio AMM', firstContact:new Date('2026-02-15'), lastContact:new Date('2026-04-22'), beds:30, budgetMx:300000n, decisionMaker:'Dra. Claudia Muñoz', urgency:'caliente', currentEquipment:[], nivelAtencion:'SEGUNDO NIVEL', cluster:30, consecutivo:7 },
  { id:'h7', institution:'CHRISTUS MUGUERZA S.A. DE C.V. / SUCURSAL SUR', type:'Hospital privado', city:'Monterrey', phone:'+52 81 8155 5024', email:'compras.sur@christusmuguerza.com', www:'christusmuguerza.com', address:'CARRETERA NACIONAL 6501, Col. LA ESTANZUELA, Monterrey, NL C.P. 64988', name:'Lic. Patricia Herrera', title:'Jefa de Compras', sellerId:'s2', source:'Directorio AMM', firstContact:new Date('2026-04-08'), lastContact:new Date('2026-04-28'), beds:85, budgetMx:800000n, decisionMaker:'Lic. Patricia Herrera', urgency:'caliente', currentEquipment:[], nivelAtencion:'SEGUNDO NIVEL', cluster:20, consecutivo:14 },
  { id:'h9', institution:'HSP. DEL VALLE SA DE CV', type:'Hospital privado', city:'San Pedro Garza García', phone:'+52 81 8378 5400', email:'director@hospitaldelvalle.mx', www:'hospitaldelvalle.mx', address:'SAN PEDRO 804, Col. FUENTES DEL VALLE, San Pedro Garza García, NL C.P. 66220', name:'Dr. Marcos Treviño', title:'Director Médico', sellerId:'s1', source:'Directorio AMM', firstContact:new Date('2026-04-27'), lastContact:new Date('2026-04-27'), beds:60, budgetMx:1200000n, decisionMaker:'Dr. Marcos Treviño', urgency:'caliente', currentEquipment:[], nivelAtencion:'SEGUNDO NIVEL', cluster:19, consecutivo:18 },
  { id:'h30', institution:'DOCTORS HOSPITAL', type:'Hospital privado', city:'Monterrey', phone:'+52 81 8289 0201', email:'adquisiciones@doctorshospital.mx', www:'doctorshospital.mx', address:'ECUADOR 2331, Col. BALCONES DE GALERIAS, Monterrey, NL C.P. 64620', name:'Ing. Roberto Cisneros', title:'Gerente de Adquisiciones', sellerId:'s3', source:'Directorio AMM', firstContact:new Date('2026-04-10'), lastContact:new Date('2026-04-28'), beds:200, budgetMx:3000000n, decisionMaker:'Ing. Roberto Cisneros', urgency:'caliente', currentEquipment:[], nivelAtencion:'TERCER NIVEL', cluster:12, consecutivo:72 },
  { id:'h38', institution:'CENTRO HOSPITALARIO OBISPADO S.A DE C.V', type:'Hospital privado', city:'Monterrey', phone:'+52 81 8255 5184', email:'licitaciones@chobispado.mx', www:'chobispado.mx', address:'VICENTE FERRARA 112, Col. PARQUE OBISPADO, Monterrey, NL C.P. 64060', name:'Lic. Fernanda Garza', title:'Directora de Licitaciones', sellerId:'s1', source:'Directorio AMM', firstContact:new Date('2026-04-25'), lastContact:new Date('2026-04-25'), beds:150, budgetMx:4000000n, decisionMaker:'Lic. Fernanda Garza', urgency:'tibio', currentEquipment:[], nivelAtencion:'SEGUNDO NIVEL', cluster:10, consecutivo:81 },
];

const opportunities = [
  { id:'deal-1', name:'Ultrasonidos UCI — Christus Muguerza SP', contactId:'h3', institution:'CHRISTUS MUGUERZA SISTEMAS HOSPITALARIOS', equipment:['ultrasonido'], value:480000n, probability:75, closeDate:new Date('2026-06-30'), stage:'negotiation', sellerId:'s1', daysInStage:8, notes:'Cliente interesado en 2 equipos para UCI.' },
  { id:'deal-2', name:'Monitores Signos Vitales — Christus Sur', contactId:'h7', institution:'CHRISTUS MUGUERZA SUCURSAL SUR', equipment:['monitor'], value:320000n, probability:50, closeDate:new Date('2026-07-15'), stage:'proposal', sellerId:'s2', daysInStage:12, notes:'Propuesta enviada. Pendiente respuesta.' },
  { id:'deal-3', name:'Ventilador UCI — Hospital del Valle', contactId:'h9', institution:'HSP. DEL VALLE SA DE CV', equipment:['ventilador'], value:650000n, probability:50, closeDate:new Date('2026-08-01'), stage:'proposal', sellerId:'s1', daysInStage:5, notes:'Demo agendada próxima semana.' },
  { id:'deal-4', name:'Equipo Rayos X — Doctors Hospital', contactId:'h30', institution:'DOCTORS HOSPITAL', equipment:['rayos'], value:890000n, probability:75, closeDate:new Date('2026-07-31'), stage:'negotiation', sellerId:'s3', daysInStage:3, notes:'En negociación de precio. Financiamiento 18 meses.' },
  { id:'deal-9', name:'Ventiladores + Monitores — Centro Hospitalario Obispado', contactId:'h38', institution:'CENTRO HOSPITALARIO OBISPADO', equipment:['ventilador','monitor'], value:1200000n, probability:50, closeDate:new Date('2026-06-15'), stage:'proposal', sellerId:'s1', daysInStage:6, notes:'Deal de alto valor. Licitación interna en resolución.' },
  { id:'deal-10', name:'Monitor Signos Vitales — Clínica San Bartolo', contactId:'h4', institution:'CLINICA HOSPITAL "SAN BARTOLO"', equipment:['monitor'], value:95000n, probability:100, closeDate:new Date('2026-04-20'), stage:'won', sellerId:'s2', daysInStage:0, notes:'Cerrado. Contrato firmado.' },
];

const contracts = [
  { id:'ctr-1', numero:'CTR-2026-001', clienteId:'h3', clienteNombre:'Christus Muguerza Sistemas Hospitalarios', tipo:'Servicios', estado:'Activo', fechaInicio:new Date('2025-05-08'), fechaVence:new Date('2026-05-08'), monto:350000n, moneda:'MXN', responsable:'Ana Martínez', clausulas:'Servicio de mantenimiento preventivo y correctivo para equipos de UCI.', notas:'Próximo a vencer — gestionar renovación.' },
  { id:'ctr-2', numero:'CTR-2025-009', clienteId:'h7', clienteNombre:'Christus Muguerza Sucursal Sur', tipo:'Suministros', estado:'Vencido', fechaInicio:new Date('2025-04-05'), fechaVence:new Date('2026-04-05'), monto:85000n, moneda:'MXN', responsable:'Carlos Rendón', clausulas:'Suministro mensual de material quirúrgico desechable.', notas:'Venció sin renovar. Contactar esta semana.' },
];

const activities = [
  { id:'act-1', contactId:'h3', dealId:'deal-1', type:'meeting', date:new Date('2026-04-29T10:00:00'), sellerId:'s1', note:'Visita presencial Christus Muguerza SP. Presentación ultrasonidos UCI. Solicitan propuesta formal con financiamiento a 18 meses.' },
  { id:'act-2', contactId:'h7', dealId:'deal-2', type:'email',   date:new Date('2026-04-28T09:15:00'), sellerId:'s2', note:'Seguimiento de propuesta enviada. Compras confirma que está en revisión con dirección.' },
  { id:'act-3', contactId:'h30', dealId:'deal-4', type:'call',   date:new Date('2026-04-28T11:30:00'), sellerId:'s3', note:'Llamada con director de compras. Solicita reducción del 8% y financiamiento a 18 meses.' },
  { id:'act-4', contactId:'h9', dealId:'deal-3',  type:'meeting', date:new Date('2026-04-27T14:00:00'), sellerId:'s1', note:'Reunión con jefe de UCI. Confirman interés en ventilador mecánico para expansión de camas.' },
  { id:'act-5', contactId:'h38', dealId:'deal-9', type:'call',   date:new Date('2026-04-25T10:45:00'), sellerId:'s1', note:'Llamada de seguimiento. Licitación interna resuelta en 2 semanas.' },
];

async function main() {
  console.log('Seeding...');
  await prisma.activity.deleteMany();
  await prisma.contract.deleteMany();
  await prisma.opportunity.deleteMany();
  await prisma.contact.deleteMany();
  await prisma.user.deleteMany();

  await prisma.user.create({
    data: {
      email: 'admin@gestum.com.mx',
      password: await bcrypt.hash('Gestum2026!', 10),
      name: 'Administrador',
      role: 'admin',
    },
  });
  console.log('Usuario admin creado: admin@gestum.com.mx / Gestum2026!');

  for (const c of contacts) await prisma.contact.create({ data: c });
  for (const o of opportunities) await prisma.opportunity.create({ data: o });
  for (const c of contracts) await prisma.contract.create({ data: c });
  for (const a of activities) await prisma.activity.create({ data: a });

  console.log(`Seed completo: ${contacts.length} contactos, ${opportunities.length} deals, ${contracts.length} contratos, ${activities.length} actividades`);
}

main().catch(console.error).finally(() => prisma.$disconnect());
