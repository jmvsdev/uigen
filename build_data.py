import openpyxl, re

wb = openpyxl.load_workbook('Directorio final hospitales privados AMM Nuevo León con clústeres copia.xlsx')
ws = wb['Spreadsheet48']

def fix(s):
    if s is None: return None
    try:
        return s.encode('latin-1').decode('utf-8')
    except:
        return s

def fmt_phone(p):
    if not p: return None
    s = str(int(p)) if isinstance(p, float) else str(p)
    s = re.sub(r'\D', '', s)
    if len(s) == 10:
        return '+52 {0} {1} {2}'.format(s[:2], s[2:6], s[6:])
    return s

def build_address(row):
    parts = []
    vial     = fix(row[6])
    ext      = row[7]
    letra_ext= fix(row[8])
    edificio = fix(row[9])
    num_int  = row[11]
    letra_int= fix(row[12])
    asent    = fix(row[13])
    cp       = row[16]
    mun      = fix(row[3])

    if vial:
        addr = vial
        if ext: addr += ' {0}'.format(ext)
        if letra_ext: addr += '-{0}'.format(letra_ext)
        parts.append(addr)
    if edificio:
        ed = 'Edif. {0}'.format(edificio)
        if num_int: ed += ', Int. {0}'.format(num_int)
        if letra_int: ed += '-{0}'.format(letra_int)
        parts.append(ed)
    if asent: parts.append('Col. {0}'.format(asent))
    if cp and mun: parts.append('{0}, NL C.P. {1}'.format(mun, cp))
    elif mun: parts.append('{0}, NL'.format(mun))
    return ', '.join(parts) if parts else ''

def inst_type(row):
    nom = str(row[4] or '').upper()
    if 'CONSULTORIO' in nom: return 'Consultorio'
    if 'CLINICA' in nom or 'CL\xcdNICA' in nom: return 'Cl\xednica'
    return 'Hospital privado'

def jsstr(v):
    if v is None: return 'null'
    s = str(v)
    s = s.replace('\\', '\\\\').replace("'", "\\'")
    return "'{0}'".format(s)

contacts_lines = []
for row_idx, row in enumerate(ws.iter_rows(min_row=2, values_only=True), start=1):
    consec   = row[0]
    nom_estab= fix(row[4]) or fix(row[5]) or 'Hospital {0}'.format(consec)
    municipio= fix(row[3]) or 'Monterrey'
    phone1   = fmt_phone(row[19])
    ext1     = row[20]
    phone2   = fmt_phone(row[21])
    email    = fix(row[23]) or ''
    www      = fix(row[24]) or ''
    nivel    = fix(row[28]) or ''
    cluster  = row[32]

    phone_str = phone1 or ''
    if ext1: phone_str += ' ext. {0}'.format(ext1)
    if phone2 and phone2 != phone1: phone_str += ' / {0}'.format(phone2)

    itype = inst_type(row)
    addr  = build_address(row)
    cluster_val = str(cluster) if cluster is not None else 'null'

    line = (
        "  {{ id:{id}, institution:{inst}, "
        "type:{t}, city:{city}, "
        "phone:{ph}, email:{em}, www:{www}, "
        "address:{addr}, "
        "name:'', title:'', seller:null, source:'Directorio AMM', "
        "firstContact:null, lastContact:null, beds:null, budgetMx:null, "
        "decisionMaker:null, urgency:'sin calificar', currentEquipment:[], "
        "nivelAtencion:{niv}, cluster:{cl}, "
        "consecutivo:{con}, validado:null }},"
    ).format(
        id=jsstr('h{0}'.format(row_idx)),
        inst=jsstr(nom_estab),
        t=jsstr(itype),
        city=jsstr(municipio),
        ph=jsstr(phone_str),
        em=jsstr(email),
        www=jsstr(www),
        addr=jsstr(addr),
        niv=jsstr(nivel),
        cl=cluster_val,
        con=consec,
    )
    contacts_lines.append(line)

out = []
out.append("// Datos Gestum Equipos Médicos CRM — AMM Nuevo León")
out.append("")
out.append("const SELLERS = [")
out.append("  { id: 's1', name: 'Ana Martínez',   initials: 'AM', color: '#7C3AED' },")
out.append("  { id: 's2', name: 'Carlos Rendón',  initials: 'CR', color: '#10B981' },")
out.append("  { id: 's3', name: 'Diego Salinas',  initials: 'DS', color: '#3B82F6' },")
out.append("  { id: 's4', name: 'Laura Vega',     initials: 'LV', color: '#F59E0B' },")
out.append("];")
out.append("")
out.append("const CITIES = [")
out.append("  'Monterrey', 'San Pedro Garza García', 'San Nicolás de los Garza',")
out.append("  'Guadalupe', 'Apodaca', 'General Escobedo', 'Santa Catarina',")
out.append("  'Juárez', 'García', 'Santiago', 'Cadereyta Jiménez'")
out.append("];")
out.append("")
out.append("const INST_TYPES = ['Hospital privado', 'Clínica', 'Consultorio'];")
out.append("")
out.append("const STAGES = [")
out.append("  { id: 'prospect',    label: 'Prospecto',          prob: 10,  color: '#8888AA' },")
out.append("  { id: 'qualified',   label: 'Calificado',         prob: 25,  color: '#3B82F6' },")
out.append("  { id: 'proposal',    label: 'Propuesta enviada',  prob: 50,  color: '#7C3AED' },")
out.append("  { id: 'negotiation', label: 'Negociación',        prob: 75,  color: '#F59E0B' },")
out.append("  { id: 'won',         label: 'Ganado',             prob: 100, color: '#10B981' },")
out.append("  { id: 'lost',        label: 'Perdido',            prob: 0,   color: '#EF4444' },")
out.append("];")
out.append("")
out.append("const EQUIPMENT = [")
out.append("  { id: 'ultrasonido',   label: 'Ultrasonido' },")
out.append("  { id: 'monitor',       label: 'Monitor de signos vitales' },")
out.append("  { id: 'ventilador',    label: 'Ventilador mecánico' },")
out.append("  { id: 'desfibrilador', label: 'Desfibrilador' },")
out.append("  { id: 'mesa',          label: 'Mesa quirúrgica' },")
out.append("  { id: 'rayos',         label: 'Rayos X portátil' },")
out.append("  { id: 'otro',          label: 'Otro' },")
out.append("];")
out.append("")
out.append("const CONTACTS = [")
out.extend(contacts_lines)
out.append("];")
out.append("")
out.append("const DEALS = [];")
out.append("")
out.append("const ACTIVITIES = [];")
out.append("")

# Census survey
out.append("const SURVEYS = [")
out.append("  {")
out.append("    id:'sv1',")
out.append("    name:'Censo hospitales AMM — Validación y contacto 2026',")
out.append("    intro:'Formulario de campo para validar el directorio y calificar cada establecimiento como prospecto de ventas.',")
out.append("    status:'active',")
out.append("    startDate:'2026-04-27',")
out.append("    endDate:'2026-07-31',")
out.append("    segment:'Hospitales privados AMM · Nuevo León',")
out.append("    sent:229, opened:0, received:0,")
out.append("    avgResponseMins:12,")
out.append("    questions:[")
out.append("      { id:'q1',  type:'yesno',  label:'¿Existe el establecimiento en el domicilio indicado en el directorio?' },")
out.append("      { id:'q2',  type:'text',   label:'Si no existe: motivo (cerró, cambió domicilio, dirección incorrecta, otro)' },")
out.append("      { id:'q3',  type:'yesno',  label:'¿El establecimiento tiene servicios de hospitalización?' },")
out.append("      { id:'q4',  type:'yesno',  label:'¿Se concretó una cita para ofrecer los servicios de GESTUM?' },")
out.append("      { id:'q5',  type:'text',   label:'Nombre del contacto de ventas' },")
out.append("      { id:'q6',  type:'text',   label:'Puesto del contacto' },")
out.append("      { id:'q7',  type:'text',   label:'Teléfono del contacto' },")
out.append("      { id:'q8',  type:'text',   label:'E-mail del contacto' },")
out.append("      { id:'q9',  type:'multi',  label:'Niveles de atención del establecimiento',")
out.append("        options:['Primer nivel (ambulatorio, sin hospitalización)','Segundo nivel (especializado con hospitalización)','Tercer nivel (alta especialidad)','Otro'] },")
out.append("      { id:'q10', type:'multi',  label:'Servicios médicos del establecimiento',")
out.append("        options:['Medicina preventiva','Atención ambulatoria general','Atención ambulatoria especializada','Hospitalización y cirugía','Ginecología y obstetricia','Pediatría','Medicina interna','Cirugía general y especializada','Urgencias médico-quirúrgicas','Anestesiología','Nutrición','Odontología','Otros'] },")
out.append("      { id:'q11', type:'number', label:'Número aproximado de camas de salud' },")
out.append("      { id:'q12', type:'multi',  label:'Áreas de servicio con que cuenta',")
out.append("        options:['Quirófanos','Cirugía ambulatoria','Medicina ambulatoria','UCI adultos','UCI neonatal','Cuidados intermedios','Cuidados coronarios','Área de quemados','Salas de expulsión','Neonatología y cunero','Hemodiálisis','Radioterapia','Quimioterapia','Medicina física y rehabilitación','Laboratorio clínico','Banco de sangre','Consultorios','Urgencias','Gestión de residuos peligrosos'] },")
out.append("      { id:'q13', type:'multi',  label:'Equipos o dispositivos médicos con que cuenta',")
out.append("        options:['Camas hospitalización','Camillas','Cunas recién nacido','Cunas calor radiante','Incubadoras','Aceleradores lineales','Mastógrafos','Resonancia magnética','Tomógrafo computado','Unidades hemodiálisis','Equipos ultrasonido','Litotriptores','Electrocardiógrafos','Electroencefalógrafos','Ambulancias','Otros'] },")
out.append("    ],")
out.append("    responses:[]")
out.append("  }")
out.append("];")
out.append("")
out.append("window.CRMData = {")
out.append("  SELLERS, CITIES, INST_TYPES, STAGES, EQUIPMENT,")
out.append("  CONTACTS, DEALS, ACTIVITIES, SURVEYS,")
out.append("  sellerById:  (id) => SELLERS.find(s => s.id === id),")
out.append("  contactById: (id) => CONTACTS.find(c => c.id === id),")
out.append("  stageById:   (id) => STAGES.find(s => s.id === id),")
out.append("  fmtMx: (n) => '$' + Number(n||0).toLocaleString('es-MX'),")
out.append("  fmtMxShort: (n) => {")
out.append("    const v = Number(n||0);")
out.append("    if (v >= 1e6) return '$' + (v/1e6).toFixed(v >= 1e7 ? 1 : 2) + 'M';")
out.append("    if (v >= 1e3) return '$' + (v/1e3).toFixed(0) + 'k';")
out.append("    return '$' + v;")
out.append("  },")
out.append("  fmtDateShort: (iso) => {")
out.append("    if (!iso) return '—';")
out.append("    const d = new Date(iso);")
out.append("    return d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short' });")
out.append("  },")
out.append("  daysSince: (iso) => {")
out.append("    if (!iso) return null;")
out.append("    return Math.floor((Date.now() - new Date(iso).getTime()) / (1000*60*60*24));")
out.append("  }")
out.append("};")

with open('src/data.jsx', 'w', encoding='utf-8') as f:
    f.write('\n'.join(out))

print('OK — src/data.jsx generado con {0} contactos'.format(len(contacts_lines)))
