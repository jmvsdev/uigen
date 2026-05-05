// Contracts module data — constants, semaphore logic, sample data
const TIPOS_CONTRATO = ['Servicios', 'Suministros', 'Arrendamiento', 'Consultoría', 'Otro'];
const ESTADOS_CONTRATO = ['Activo', 'Por renovar', 'En renovación', 'Vencido', 'Cancelado'];

function diasRestantes(fechaVence) {
  return Math.ceil((new Date(fechaVence) - new Date()) / 86400000);
}

function semaforo(contrato) {
  if (contrato.estado === 'Cancelado') return 'gris';
  const dias = diasRestantes(contrato.fechaVence);
  if (dias > 60)  return 'verde';
  if (dias > 30)  return 'amarillo';
  return 'rojo';
}

function fmtDiasRestantes(dias) {
  if (dias < 0)   return `Venció hace ${Math.abs(dias)} días`;
  if (dias === 0) return 'Vence hoy';
  return `Vence en ${dias} días`;
}

const SEMAFORO_COLOR = { verde: '#10B981', amarillo: '#F59E0B', rojo: '#EF4444', gris: '#8888AA' };
const SEMAFORO_LABEL = { verde: 'Al día', amarillo: 'Revisar', rojo: 'Urgente', gris: 'Cancelado' };

const CONTRACTS = [
  {
    id: 'ctr-1',
    numero: 'CTR-2026-001',
    clienteId: 'h3',
    clienteNombre: 'Christus Muguerza Sistemas Hospitalarios',
    tipo: 'Servicios',
    estado: 'Activo',
    fechaInicio: '2025-05-08',
    fechaVence: '2026-05-08',
    monto: 350000,
    moneda: 'MXN',
    responsable: 'Ana Martínez',
    clausulas: 'Servicio de mantenimiento preventivo y correctivo para equipos de UCI. Tiempo de respuesta máximo 4 horas.',
    notas: 'Próximo a vencer — gestionar renovación.',
    creadoEn: '2025-04-20',
  },
  {
    id: 'ctr-2',
    numero: 'CTR-2025-009',
    clienteId: 'h7',
    clienteNombre: 'Christus Muguerza Sucursal Sur',
    tipo: 'Suministros',
    estado: 'Vencido',
    fechaInicio: '2025-04-05',
    fechaVence: '2026-04-05',
    monto: 85000,
    moneda: 'MXN',
    responsable: 'Carlos Rendón',
    clausulas: 'Suministro mensual de material quirúrgico desechable. Precio fijo por 12 meses.',
    notas: 'Venció sin renovar. Contactar esta semana.',
    creadoEn: '2025-03-15',
  },
  {
    id: 'ctr-3',
    numero: 'CTR-2026-003',
    clienteId: 'h2',
    clienteNombre: 'Clínica Maternidad Corporación Médica',
    tipo: 'Arrendamiento',
    estado: 'Activo',
    fechaInicio: '2025-06-05',
    fechaVence: '2026-06-05',
    monto: 120000,
    moneda: 'MXN',
    responsable: 'Ana Martínez',
    clausulas: 'Arrendamiento de equipo de ultrasonido portátil. Renovación automática si no se notifica con 45 días de anticipación.',
    notas: '',
    creadoEn: '2025-05-20',
  },
  {
    id: 'ctr-4',
    numero: 'CTR-2026-004',
    clienteId: 'h5',
    clienteNombre: 'Servicios de Oncología Médica Integral',
    tipo: 'Consultoría',
    estado: 'Por renovar',
    fechaInicio: '2025-06-22',
    fechaVence: '2026-06-22',
    monto: 60000,
    moneda: 'MXN',
    responsable: 'Laura Vega',
    clausulas: 'Consultoría técnica trimestral para evaluación y selección de equipos de diagnóstico.',
    notas: 'Cliente interesado en renovar. Enviar propuesta actualizada.',
    creadoEn: '2025-06-01',
  },
  {
    id: 'ctr-5',
    numero: 'CTR-2026-005',
    clienteId: 'h1',
    clienteNombre: 'Orfanato La Gran Familia',
    tipo: 'Suministros',
    estado: 'Activo',
    fechaInicio: '2026-01-01',
    fechaVence: '2026-09-30',
    monto: 95000,
    moneda: 'MXN',
    responsable: 'Carlos Rendón',
    clausulas: 'Suministro de consumibles para equipo de diagnóstico básico.',
    notas: '',
    creadoEn: '2025-12-10',
  },
  {
    id: 'ctr-6',
    numero: 'CTR-2026-006',
    clienteId: 'h4',
    clienteNombre: 'Clínica Hospital San Bartolo',
    tipo: 'Servicios',
    estado: 'Activo',
    fechaInicio: '2026-02-15',
    fechaVence: '2026-11-15',
    monto: 180000,
    moneda: 'MXN',
    responsable: 'Diego Salinas',
    clausulas: 'Servicio técnico especializado para mantenimiento de equipo de rayos X. Incluye partes.',
    notas: '',
    creadoEn: '2026-01-30',
  },
  {
    id: 'ctr-7',
    numero: 'CTR-2026-007',
    clienteId: 'h8',
    clienteNombre: 'Supera Mexfam Servicios Médicos',
    tipo: 'Arrendamiento',
    estado: 'En renovación',
    fechaInicio: '2026-02-01',
    fechaVence: '2027-01-31',
    monto: 240000,
    moneda: 'MXN',
    responsable: 'Ana Martínez',
    clausulas: 'Arrendamiento de monitor de signos vitales para área de urgencias. Mantenimiento incluido.',
    notas: 'En proceso de renovación por 2 años adicionales.',
    creadoEn: '2026-01-15',
  },
  {
    id: 'ctr-8',
    numero: 'CTR-2025-012',
    clienteId: 'h6',
    clienteNombre: 'Clínica Abdo',
    tipo: 'Otro',
    estado: 'Activo',
    fechaInicio: '2025-10-01',
    fechaVence: '2027-04-01',
    monto: 320000,
    moneda: 'MXN',
    responsable: 'Laura Vega',
    clausulas: 'Contrato marco de colaboración para provisión de equipos y servicios. Revisión semestral de precios.',
    notas: '',
    creadoEn: '2025-09-15',
  },
];

window.CRMData.TIPOS_CONTRATO   = TIPOS_CONTRATO;
window.CRMData.ESTADOS_CONTRATO = ESTADOS_CONTRATO;
window.CRMData.CONTRACTS        = CONTRACTS;
window.CRMData.diasRestantes    = diasRestantes;
window.CRMData.semaforo         = semaforo;
window.CRMData.fmtDiasRestantes = fmtDiasRestantes;
window.CRMData.SEMAFORO_COLOR   = SEMAFORO_COLOR;
window.CRMData.SEMAFORO_LABEL   = SEMAFORO_LABEL;
window.CRMData.contractById     = (id) => CONTRACTS.find(c => c.id === id);

window.CRMData.buildAlertaEmail = function(contract, dias) {
  const s     = semaforo(contract);
  const nivel = s === 'rojo' ? 'URGENTE' : 'AVISO';
  const subject = encodeURIComponent(
    `[${nivel}] Contrato ${contract.numero} — ${fmtDiasRestantes(dias)} · Gestum CRM`
  );
  const body = encodeURIComponent(
    `Estimado equipo,\n\n` +
    `Se requiere atención sobre el siguiente contrato:\n\n` +
    `  Número:       ${contract.numero}\n` +
    `  Cliente:      ${contract.clienteNombre}\n` +
    `  Tipo:         ${contract.tipo}\n` +
    `  Vencimiento:  ${contract.fechaVence}\n` +
    `  Alerta:       ${SEMAFORO_LABEL[s].toUpperCase()} — ${fmtDiasRestantes(dias)}\n` +
    `  Monto:        $${contract.monto.toLocaleString('es-MX')} ${contract.moneda}\n` +
    `  Responsable:  ${contract.responsable || 'Sin asignar'}\n` +
    (contract.notas ? `  Notas:        ${contract.notas}\n` : '') +
    `\nFavor de gestionar la renovación o acción correspondiente a la brevedad posible.\n\n— Gestum CRM`
  );
  return `mailto:?subject=${subject}&body=${body}`;
};

window.CRMData.buildAlertaEmailBulk = function(contracts) {
  const nivel = 'URGENTE';
  const subject = encodeURIComponent(
    `[${nivel}] ${contracts.length} contrato${contracts.length > 1 ? 's' : ''} por vencer · Gestum CRM`
  );
  const lines = contracts.map(c => {
    const d = diasRestantes(c.fechaVence);
    return `  • ${c.numero} | ${c.clienteNombre} | ${fmtDiasRestantes(d)} | Resp: ${c.responsable || '—'}`;
  }).join('\n');
  const body = encodeURIComponent(
    `Estimado equipo,\n\nLos siguientes contratos requieren atención inmediata:\n\n` +
    lines +
    `\n\nFavor de gestionar la renovación o acción correspondiente a la brevedad posible.\n\n— Gestum CRM`
  );
  return `mailto:?subject=${subject}&body=${body}`;
};
