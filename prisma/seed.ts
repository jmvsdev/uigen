import { PrismaClient } from "../src/generated/prisma"
import bcrypt from "bcrypt"

const prisma = new PrismaClient()

async function main() {
  const alreadySeeded = await prisma.user.findFirst()
  if (alreadySeeded) {
    console.log("✓ Database already seeded, skipping")
    return
  }
  console.log("🌱 Seeding database...")

  // ── Users ──────────────────────────────────────────────────────────────────
  const adminPassword = await bcrypt.hash("admin1234", 10)
  const admin = await prisma.user.upsert({
    where: { email: "admin@encuestas.com" },
    update: {},
    create: { email: "admin@encuestas.com", password: adminPassword, name: "Administrador", role: "admin" },
  })

  const surveyorPasswords = await Promise.all([
    bcrypt.hash("encuestador1", 10),
    bcrypt.hash("encuestador2", 10),
  ])

  const [s1, s2] = await Promise.all([
    prisma.user.upsert({
      where: { email: "maria@encuestas.com" },
      update: {},
      create: { email: "maria@encuestas.com", password: surveyorPasswords[0], name: "María López", role: "surveyor" },
    }),
    prisma.user.upsert({
      where: { email: "carlos@encuestas.com" },
      update: {},
      create: { email: "carlos@encuestas.com", password: surveyorPasswords[1], name: "Carlos Ramírez", role: "surveyor" },
    }),
  ])

  console.log("✓ Users created")

  await seedContacts()
  await seedContracts()
  await seedDeals()
  await enrichContactUrgencies()
  await seedActivities()
  await seedProjects(admin.id, s1.id, s2.id)

  // ── Survey Template ────────────────────────────────────────────────────────
  const existing = await prisma.surveyTemplate.findFirst({ where: { name: "Prospección Comercial" } })
  if (existing) {
    console.log("✓ Template already exists, skipping")
    return
  }

  const template = await prisma.surveyTemplate.create({
    data: {
      name: "Prospección Comercial",
      description: "Encuesta para identificar clientes potenciales en puntos de venta",
      fields: {
        create: [
          // Contact info (no lead weight — just data capture)
          { label: "Nombre del contacto", fieldType: "text", isRequired: true, order: 1, leadWeight: 0 },
          { label: "Teléfono", fieldType: "phone", isRequired: true, order: 2, leadWeight: 0 },
          { label: "Email", fieldType: "email", isRequired: false, order: 3, leadWeight: 0 },
          { label: "Nombre de empresa / negocio", fieldType: "text", isRequired: false, order: 4, leadWeight: 0 },
          // Lead scoring fields
          {
            label: "¿Es dueño o toma de decisiones en la empresa?",
            fieldType: "radio",
            options: JSON.stringify(["Sí", "No"]),
            isRequired: true,
            order: 5,
            leadWeight: 20,
            leadRules: JSON.stringify({ "sí": 1, "si": 1, "no": 0 }),
          },
          {
            label: "Rango de ingresos mensuales de la empresa",
            fieldType: "select",
            options: JSON.stringify(["Menos de $10,000", "$10,000 - $50,000", "$50,000 - $100,000", "Más de $100,000"]),
            isRequired: true,
            order: 6,
            leadWeight: 35,
            leadRules: JSON.stringify({
              "menos de $10,000": 0,
              "$10,000 - $50,000": 0.43,
              "$50,000 - $100,000": 0.71,
              "más de $100,000": 1,
            }),
          },
          {
            label: "Nivel de interés en nuestros servicios",
            fieldType: "radio",
            options: JSON.stringify(["Muy interesado", "Interesado", "Algo interesado", "No interesado"]),
            isRequired: true,
            order: 7,
            leadWeight: 25,
            leadRules: JSON.stringify({
              "muy interesado": 1,
              "interesado": 0.6,
              "algo interesado": 0.2,
              "no interesado": 0,
            }),
          },
          {
            label: "Número de empleados",
            fieldType: "select",
            options: JSON.stringify(["Solo yo", "2-10", "11-50", "Más de 50"]),
            isRequired: false,
            order: 8,
            leadWeight: 15,
            leadRules: JSON.stringify({
              "solo yo": 0.33,
              "2-10": 0.67,
              "11-50": 0.87,
              "más de 50": 1,
            }),
          },
          {
            label: "¿Actualmente usa algún servicio similar?",
            fieldType: "radio",
            options: JSON.stringify(["Sí, y estoy insatisfecho", "Sí, y estoy satisfecho", "No uso ninguno"]),
            isRequired: false,
            order: 9,
            leadWeight: 5,
            leadRules: JSON.stringify({
              "sí, y estoy insatisfecho": 1,
              "no uso ninguno": 0.8,
              "sí, y estoy satisfecho": 0.2,
            }),
          },
          { label: "Observaciones adicionales", fieldType: "textarea", isRequired: false, order: 10, leadWeight: 0 },
          { label: "Foto del local / establecimiento", fieldType: "photo", isRequired: false, order: 11, leadWeight: 0 },
        ],
      },
    },
    include: { fields: { orderBy: { order: "asc" } } },
  })

  console.log(`✓ Template created: "${template.name}" with ${template.fields.length} fields`)

  // ── Sample Locations ───────────────────────────────────────────────────────
  await prisma.surveyorLocation.createMany({
    data: [
      { userId: s1.id, latitude: 19.4326, longitude: -99.1332, accuracy: 15 },
      { userId: s2.id, latitude: 19.4284, longitude: -99.1277, accuracy: 20 },
    ],
  })
  console.log("✓ Sample locations created")

  // ── Sample Submissions ─────────────────────────────────────────────────────
  const fields = template.fields
  const getField = (label: string) => fields.find((f) => f.label === label)!

  const sampleSubmissions = [
    {
      surveyorId: s1.id,
      lat: 19.4335,
      lng: -99.1340,
      address: 'Av. Insurgentes Sur 1234, Col. del Valle, Monterrey, NL',
      answers: [
        { field: "Nombre del contacto", value: "Ana García" },
        { field: "Teléfono", value: "5512345678" },
        { field: "Nombre de empresa / negocio", value: "Ferretería García" },
        { field: "¿Es dueño o toma de decisiones en la empresa?", value: "Sí" },
        { field: "Rango de ingresos mensuales de la empresa", value: "Más de $100,000" },
        { field: "Nivel de interés en nuestros servicios", value: "Muy interesado" },
        { field: "Número de empleados", value: "11-50" },
        { field: "¿Actualmente usa algún servicio similar?", value: "Sí, y estoy insatisfecho" },
      ],
    },
    {
      surveyorId: s1.id,
      lat: 19.4310,
      lng: -99.1310,
      address: 'Calle Morelos 450, Col. Centro, Monterrey, NL',
      answers: [
        { field: "Nombre del contacto", value: "Roberto Mendoza" },
        { field: "Teléfono", value: "5598765432" },
        { field: "¿Es dueño o toma de decisiones en la empresa?", value: "No" },
        { field: "Rango de ingresos mensuales de la empresa", value: "$10,000 - $50,000" },
        { field: "Nivel de interés en nuestros servicios", value: "Algo interesado" },
        { field: "Número de empleados", value: "2-10" },
      ],
    },
    {
      surveyorId: s2.id,
      lat: 19.4290,
      lng: -99.1280,
      address: 'Blvd. Díaz Ordaz 3000, Piso 2, San Pedro Garza García, NL',
      answers: [
        { field: "Nombre del contacto", value: "Lucía Torres" },
        { field: "Teléfono", value: "5567891234" },
        { field: "Email", value: "lucía@torres.mx" },
        { field: "Nombre de empresa / negocio", value: "Distribuciones Torres SA" },
        { field: "¿Es dueño o toma de decisiones en la empresa?", value: "Sí" },
        { field: "Rango de ingresos mensuales de la empresa", value: "$50,000 - $100,000" },
        { field: "Nivel de interés en nuestros servicios", value: "Interesado" },
        { field: "Número de empleados", value: "Más de 50" },
        { field: "¿Actualmente usa algún servicio similar?", value: "No uso ninguno" },
      ],
    },
  ]

  // Import classifier
  const { classifyLead } = await import("../src/lib/survey/lead-classifier")

  for (const sample of sampleSubmissions) {
    const answerInputs = sample.answers
      .filter((a) => {
        const f = getField(a.field)
        return f && f.leadWeight > 0
      })
      .map((a) => {
        const field = getField(a.field)
        return {
          fieldId: field.id,
          label: field.label,
          value: a.value,
          leadWeight: field.leadWeight,
          leadRules: field.leadRules,
        }
      })

    const classification = classifyLead(answerInputs)

    const sub = await prisma.surveySubmission.create({
      data: {
        templateId: template.id,
        surveyorId: sample.surveyorId,
        latitude: sample.lat,
        longitude: sample.lng,
        address: (sample as { address?: string }).address ?? null,
        leadScore: classification.score,
        leadTier: classification.tier,
        syncedAt: new Date(),
        answers: {
          create: sample.answers.map((a) => ({
            fieldId: getField(a.field).id,
            value: a.value,
          })),
        },
      },
    })

    await prisma.lead.create({
      data: {
        submissionId: sub.id,
        tier: classification.tier,
        score: classification.score,
        name: sample.answers.find((a) => a.field === "Nombre del contacto")?.value,
        phone: sample.answers.find((a) => a.field === "Teléfono")?.value,
        email: sample.answers.find((a) => a.field === "Email")?.value,
        company: sample.answers.find((a) => a.field === "Nombre de empresa / negocio")?.value,
      },
    })

    console.log(`  ✓ Submission: ${sample.answers[0].value} — ${classification.tier} (${classification.score}pts)`)
  }

  console.log("\n✅ Seed complete!\n")
  console.log("Accounts:")
  console.log("  Admin:       admin@encuestas.com / admin1234")
  console.log("  Encuestador: maria@encuestas.com / encuestador1")
  console.log("  Encuestador: carlos@encuestas.com / encuestador2")
  console.log("\nAccess:")
  console.log("  Surveyors:  http://localhost:3000/survey")
  console.log("  Admin:      http://localhost:3000/admin")
}

async function seedContacts() {
  const count = await prisma.contact.count()
  if (count > 0) {
    console.log(`✓ Contacts already seeded (${count} records), skipping`)
    return
  }

  const contacts = [
    { institution: 'ORFANATO LA GRAN FAMILIA', type: 'Hospital privado', city: 'Santiago', phone: '+52 82 6266 0060', address: 'CARRETERA NACIONAL, Col. LOS RODRÍGUEZ, Santiago, NL C.P. 67300', nivelAtencion: 'SEGUNDO NIVEL', cluster: 31, consecutivo: 2 },
    { institution: 'CLINICA MATERNIDAD CORPORACION MEDICA', type: 'Clínica', city: 'Monterrey', phone: '+52 81 1309 0990', address: 'LINCOLN, Col. VALLE DE LAS MITRAS, Monterrey, NL C.P. 64300', nivelAtencion: 'SEGUNDO NIVEL', cluster: 24, consecutivo: 3 },
    { institution: 'CHRISTUS MUGUERZA SISTEMAS HOSPITALARIOS S.A DE C.V.', type: 'Hospital privado', city: 'San Pedro Garza García', phone: '', address: 'SAN PEDRO 325, Col. DEL VALLE, San Pedro Garza García, NL C.P. 66220', nivelAtencion: 'SEGUNDO NIVEL', cluster: 19, consecutivo: 5 },
    { institution: 'CLINICA HOSPITAL "SAN BARTOLO"', type: 'Clínica', city: 'General Escobedo', phone: '+52 81 8110 4549', address: 'AGUALEGUAS 114, Col. SANTA MARTHA, General Escobedo, NL C.P. 64910', nivelAtencion: 'SEGUNDO NIVEL', cluster: 30, consecutivo: 7 },
    { institution: 'SERVICIOS DE ONCOLOGIA MEDICA INTEGRAL S.A. DE C.V.A', type: 'Hospital privado', city: 'San Pedro Garza García', phone: '', address: 'JOSE VASCONCELOS 451-A, Col. DEL VALLE, San Pedro Garza García, NL C.P. 66220', nivelAtencion: 'SEGUNDO NIVEL', cluster: 19, consecutivo: 8 },
    { institution: 'CLINICA ABDO', type: 'Clínica', city: 'Guadalupe', phone: '+52 81 8360 2195', address: 'PABLO LIVAS 4403, Col. GUADALUPE VICTORIA, Guadalupe, NL C.P. 67180', nivelAtencion: 'SEGUNDO NIVEL', cluster: 27, consecutivo: 10 },
    { institution: 'CHRISTUS MUGUERZA S.A. DE C.V. / SUCURSAL SUR', type: 'Hospital privado', city: 'Monterrey', phone: '+52 81 8155 5024', address: 'CARRETERA NACIONAL 6501, Col. LA ESTANZUELA, Monterrey, NL C.P. 64988', nivelAtencion: 'SEGUNDO NIVEL', cluster: 20, consecutivo: 14 },
    { institution: 'SUPERA MEXFAM SERVICIOS MÉDICOS', type: 'Hospital privado', city: 'Guadalupe', phone: '+52 81 8394 1008', address: 'Col. CENTRAL DE CARGA, Guadalupe, NL C.P. 67129', nivelAtencion: 'SEGUNDO NIVEL', cluster: 23, consecutivo: 16 },
    { institution: 'HSP. DEL VALLE SA DE CV', type: 'Hospital privado', city: 'San Pedro Garza García', phone: '+52 81 8378 5400', address: 'SAN PEDRO 804, Col. FUENTES DEL VALLE, San Pedro Garza García, NL C.P. 66220', nivelAtencion: 'SEGUNDO NIVEL', cluster: 19, consecutivo: 18 },
    { institution: 'CLÍNICA DEL CARMEN CENTRO DE ESPECIALIDADES MEDICAS', type: 'Clínica', city: 'Guadalupe', phone: '', address: 'PLATINO 700, Col. SANTA CRUZ ARBOLEDAS, Guadalupe, NL C.P. 67196', nivelAtencion: 'SEGUNDO NIVEL', cluster: 27, consecutivo: 23 },
    { institution: 'CENTRO MÉDICO Y QUIRÚRGICO SAN BERNABE', type: 'Hospital privado', city: 'Monterrey', phone: '+52 81 8381 6944', address: 'SOLIDARIDAD 8956, Col. BERNABE, Monterrey, NL C.P. 64210', nivelAtencion: 'SEGUNDO NIVEL', cluster: 24, consecutivo: 27 },
    { institution: 'CENTRO MÉDICO SANTA MARTHA', type: 'Hospital privado', city: 'General Escobedo', phone: '', address: 'MONTERREY 100, Col. FRACCIONAMIENTO VIDA, General Escobedo, NL C.P. 66040', nivelAtencion: 'SEGUNDO NIVEL', cluster: 30, consecutivo: 40 },
    { institution: 'HOSPITAL Y CLINICA OCA S.A DE C.V./DOCTORS HOSPITAL EAST', type: 'Clínica', city: 'Guadalupe', phone: '+52 81 2713 2300', address: 'PROLONGACION FRANCISCO I MADERO 6060, Col. LIBERTAD, Guadalupe, NL C.P. 67123', nivelAtencion: 'TERCER NIVEL', cluster: 23, consecutivo: 36 },
    { institution: 'CENTRO MÉDICO MITRAS', type: 'Hospital privado', city: 'Monterrey', phone: '', address: 'SAN FERNANDO 721, Col. MITRAS NORTE, Monterrey, NL C.P. 64320', nivelAtencion: 'SEGUNDO NIVEL', cluster: 2, consecutivo: 58 },
    { institution: 'DOCTORS HOSPITAL', type: 'Hospital privado', city: 'Monterrey', phone: '+52 81 8289 0201', address: 'ECUADOR 2331, Col. BALCONES DE GALERIAS, Monterrey, NL C.P. 64620', nivelAtencion: 'TERCER NIVEL', cluster: 12, consecutivo: 72 },
    { institution: 'CENTRO MEDICO SAN FRANCISCO', type: 'Hospital privado', city: 'García', phone: '+52 81 1772 2404', address: 'PLOMO 338, Col. PASEO DE LAS MINAS/GARCÍA, García, NL C.P. 66003', nivelAtencion: 'SEGUNDO NIVEL', cluster: 37, consecutivo: 73 },
    { institution: 'CENTRO DE UROLOGIA AVANZADA DEL NORESTE SA. DE C.V.', type: 'Hospital privado', city: 'San Pedro Garza García', phone: '+52 81 8363 1717', address: 'LAZARO CARDENAS 2660, Col. VALLE ORIENTE, San Pedro Garza García, NL C.P. 66269', nivelAtencion: 'SEGUNDO NIVEL', cluster: 17, consecutivo: 74 },
    { institution: 'HOSPITAL MEDICAB', type: 'Hospital privado', city: 'Santiago', phone: '', address: 'PABLO MOYA 205, Col. EL CERCADO, Santiago, NL C.P. 67320', nivelAtencion: 'SEGUNDO NIVEL', cluster: 31, consecutivo: 76 },
    { institution: 'HOSPITAL MONTERREY', type: 'Hospital privado', city: 'Monterrey', phone: '+52 81 8354 1191', address: 'EMILIANO ZAPATA 2607, Col. MARTINEZ, Monterrey, NL C.P. 64550', nivelAtencion: 'SEGUNDO NIVEL', cluster: 13, consecutivo: 15 },
    { institution: 'CLÍNICA FATIMA', type: 'Clínica', city: 'Monterrey', phone: '+52 81 8365 9666', address: 'SAN ÁNGEL 4003, Col. SAN ÁNGEL SUR, Monterrey, NL C.P. 99999', nivelAtencion: 'SEGUNDO NIVEL', cluster: 20, consecutivo: 84 },
    { institution: 'HOSPITAL DE ESPECIALIDADES QUIRURGICAS', type: 'Hospital privado', city: 'Monterrey', phone: '+52 81 8375 0703', address: 'MAGNOLIA 2006, Col. REFORMA, Monterrey, NL C.P. 64530', nivelAtencion: 'SEGUNDO NIVEL', cluster: 13, consecutivo: 85 },
    { institution: 'CENTRO MÉDICO SAN SEBASTIAN', type: 'Hospital privado', city: 'Guadalupe', phone: '+52 81 8007 9670', address: 'SAN SEBASTIAN CRUZ CON LAS TORRES 300, Col. INF. SAN SEBASTIAN, Guadalupe, NL C.P. 67198', nivelAtencion: 'SEGUNDO NIVEL', cluster: 27, consecutivo: 86 },
    { institution: 'AMA CARE SERVICIOS MEDICOS S.A DE C.V', type: 'Hospital privado', city: 'San Nicolás de los Garza', phone: '+52 81 8376 2020', address: 'PALACIO DE JUSTICIA 318, Col. ANAHUAC, San Nicolás de los Garza, NL C.P. 66450', nivelAtencion: 'SEGUNDO NIVEL', cluster: 1, consecutivo: 82 },
    { institution: 'CENTRO HOSPITALARIO OBISPADO S.A DE C.V', type: 'Hospital privado', city: 'Monterrey', phone: '+52 81 8255 5184', address: 'VICENTE FERRARA 112, Col. PARQUE OBISPADO, Monterrey, NL C.P. 64060', nivelAtencion: 'SEGUNDO NIVEL', cluster: 10, consecutivo: 81 },
    { institution: 'LASIK MONTERREY S.A. DE C.V.', type: 'Hospital privado', city: 'Monterrey', phone: '+52 81 8675 6891', address: 'DEGOLLADO 306, Col. MARÍA LUISA, Monterrey, NL C.P. 64060', nivelAtencion: 'SEGUNDO NIVEL', cluster: 9, consecutivo: 63 },
    { institution: 'SOLUCIONES, SALUD Y COMUNICACIONES, S.A. DE C.V', type: 'Hospital privado', city: 'Santa Catarina', phone: '+52 81 8388 4260', address: 'CUAUHTÉMOC 155, Col. RESIDENCIAL CUAUHTÉMOC, Santa Catarina, NL C.P. 66360', nivelAtencion: 'SEGUNDO NIVEL', cluster: 25, consecutivo: 71 },
    { institution: 'CHRISTUS MUGUERZA SISTEMAS HOSPITALARIOS, S.A. DE C.V.', type: 'Hospital privado', city: 'García', phone: '+52 81 1090 6292', address: 'PASEO DE LOS LEONES 8001, Col. VALLE DE CUMBRES, García, NL C.P. 66035', nivelAtencion: 'SEGUNDO NIVEL', cluster: 32, consecutivo: 90 },
    { institution: 'CENTRO MÉDICO SAN GERARDO S.A.DE C.V.', type: 'Hospital privado', city: 'Monterrey', phone: '+52 81 8344 4706', address: 'TREVIÑO 2411, Col. COLONIA OBRERA, Monterrey, NL C.P. 64010', nivelAtencion: 'SEGUNDO NIVEL', cluster: 13, consecutivo: 88 },
    { institution: 'AMA HOSPITAL', type: 'Hospital privado', city: 'Apodaca', phone: '', address: 'SANTA LUCIA, Col. MODERNO APODACA I, Apodaca, NL C.P. 66600', nivelAtencion: '', cluster: 29, consecutivo: 6 },
    { institution: 'CLINICA SAN ANDRES', type: 'Clínica', city: 'Cadereyta Jiménez', phone: '+52 82 8111 1111', address: 'MIGUEL HIDALGO 514-A, Col. CENTRO, Cadereyta Jiménez, NL C.P. 67480', nivelAtencion: '', cluster: 36, consecutivo: 7 },
    { institution: 'CENTRO MEDICO AEROREGIO', type: 'Hospital privado', city: 'Guadalupe', phone: '', address: 'VISTA REGIA 300, Col. LINDA VISTA, Guadalupe, NL C.P. 67130', nivelAtencion: '', cluster: 21, consecutivo: 8 },
    { institution: 'UNIDAD MEDICA DE ESPECIALIDADES SAN NICOLAS', type: 'Hospital privado', city: 'San Nicolás de los Garza', phone: '', address: 'BENITO JUAREZ 301-A, Col. ITURBIDE, San Nicolás de los Garza, NL C.P. 66420', nivelAtencion: '', cluster: 22, consecutivo: 11 },
    { institution: 'CENTRO MEDICO METROPLEX', type: 'Hospital privado', city: 'Apodaca', phone: '+52 81 8382 5644', address: 'N17 468, Col. METROPLEX, Apodaca, NL C.P. 66612', nivelAtencion: '', cluster: 16, consecutivo: 51 },
    { institution: 'CLINICA Y MATERNIDAD VIRGINIA', type: 'Clínica', city: 'Cadereyta Jiménez', phone: '+52 82 8269 2500', address: 'MATAMOROS 113, Col. CENTRO, Cadereyta Jiménez, NL C.P. 67480', nivelAtencion: '', cluster: 36, consecutivo: 53 },
    { institution: 'HOSPITAL CLINICA VALLE', type: 'Clínica', city: 'Cadereyta Jiménez', phone: '+52 82 8284 0688', address: 'JOSEFA ORTIZ DE DOMINGUEZ 114, Col. CENTRO, Cadereyta Jiménez, NL C.P. 67485', nivelAtencion: '', cluster: 36, consecutivo: 43 },
    { institution: 'GINECOLOGIAY OBSTETRICIA', type: 'Hospital privado', city: 'San Pedro Garza García', phone: '+52 81 1183 8376', address: 'RIO AMAZONAS 50, Col. FUENTES DEL VALLE, San Pedro Garza García, NL C.P. 66224', nivelAtencion: '', cluster: 19, consecutivo: 30 },
    { institution: 'GRUPO ICEBRG', type: 'Hospital privado', city: 'San Pedro Garza García', phone: '+52 81 8100 9060', address: 'CALZADA DEL VALLE 400-137, Col. DEL VALLE, San Pedro Garza García, NL C.P. 66220', nivelAtencion: '', cluster: 19, consecutivo: 47 },
    { institution: 'CENTRO MEDICO CAMINO REAL', type: 'Hospital privado', city: 'Monterrey', phone: '+52 81 8102 5379', address: 'ENRIQUE RANGEL MELENDEZ 2322, Col. FOMERREY 35, Monterrey, NL C.P. 64209', nivelAtencion: '', cluster: 30, consecutivo: 50 },
    { institution: 'CLINICA DE NIÑOS PATRICIA', type: 'Clínica', city: 'Monterrey', phone: '+52 81 8372 4423', address: 'Luis Carvajal y de la Cueva 527, Col. CENTRO, Monterrey, NL C.P. 64000', nivelAtencion: '', cluster: 4, consecutivo: 27 },
    { institution: 'CLINICA Y MATERNIDAD LA PURISIMA', type: 'Clínica', city: 'Monterrey', phone: '+52 81 8342 0316', address: 'FRAY SERVANDO TERESA DE MIER 751, Col. CENTRO, Monterrey, NL C.P. 64000', nivelAtencion: '', cluster: 6, consecutivo: 28 },
    { institution: 'BIOCENTRO DE ATENCION MEDICO', type: 'Hospital privado', city: 'García', phone: '+52 81 8147 7086', address: 'SIERRA CANTABRIA 139, Col. SIERRA REAL, García, NL C.P. 66004', nivelAtencion: '', cluster: 37, consecutivo: 21 },
    { institution: 'CENTRO MEDICO ALMA MATER', type: 'Hospital privado', city: 'Guadalupe', phone: '+52 81 1178 3778', address: 'DELFINES 5900, Col. DELFINES, Guadalupe, NL C.P. 67183', nivelAtencion: '', cluster: 27, consecutivo: 24 },
    { institution: 'UNIDAD MEDICA AZTLAN', type: 'Hospital privado', city: 'Monterrey', phone: '+52 81 1056 4952', address: 'AZTLAN 6620, Col. FOMERREY 51, Monterrey, NL C.P. 64140', nivelAtencion: '', cluster: 24, consecutivo: 25 },
    { institution: 'ACCELERIUM S. DE R.L. DE C.V.', type: 'Hospital privado', city: 'Monterrey', phone: '+52 81 5515 8000', address: 'MODESTO ARREOLA 917, Col. CENTRO, Monterrey, NL C.P. 64000', nivelAtencion: 'SEGUNDO NIVEL', cluster: 4, consecutivo: 91 },
    { institution: 'CENTRO DE ESPECIALIDADES MÉDICAS Y CIRUGIA AMBULATORIA, S.A DE C.V.', type: 'Hospital privado', city: 'Monterrey', phone: '+52 81 8031 3213', address: 'JOSE BENITEZ 2704, Col. OBISPADO, Monterrey, NL C.P. 64060', nivelAtencion: 'SEGUNDO NIVEL', cluster: 11, consecutivo: 93 },
    { institution: 'CENTRO MEDICO MIRASUR', type: 'Hospital privado', city: 'General Escobedo', phone: '+52 81 1816 9185', address: 'ARTICULO 123 135, Col. ALIANZA REAL, General Escobedo, NL C.P. 66084', nivelAtencion: '', cluster: 35, consecutivo: 23 },
    { institution: 'CENTRO MEDICO EL CERRITO', type: 'Hospital privado', city: 'General Escobedo', phone: '', address: 'REVOLUCION 423, Col. ALIANZA REAL, General Escobedo, NL C.P. 66084', nivelAtencion: '', cluster: 35, consecutivo: 14 },
    { institution: 'CENTRO MEDICO SALUD FAMILIAR', type: 'Hospital privado', city: 'General Escobedo', phone: '', address: 'PELICANO 161-A, Col. VILLAS DE SAN FRANCISCO, General Escobedo, NL C.P. 66062', nivelAtencion: '', cluster: 34, consecutivo: 10 },
    { institution: 'CENTRO MEDICO SALUD FAMILIAR', type: 'Hospital privado', city: 'General Escobedo', phone: '+52 81 1006 7991', address: 'JESUS AYALA LOPEZ SUR, Col. LA PROVIDENCIA, General Escobedo, NL C.P. 66050', nivelAtencion: '', cluster: 33, consecutivo: 20 },
    { institution: 'CENTRO DE ESPECIALIDADES LAS AMERICAS', type: 'Hospital privado', city: 'Guadalupe', phone: '', address: 'PASEO DE LAS AMERICAS 1881, Col. CONTRY SOL, Guadalupe, NL C.P. 67174', nivelAtencion: '', cluster: 21, consecutivo: 54 },
    { institution: 'CENTRO MEDICO MARANATHA', type: 'Hospital privado', city: 'General Escobedo', phone: '', address: 'HALCON 201, Col. VILLAS DE SAN FRANCISCO, General Escobedo, NL C.P. 66062', nivelAtencion: '', cluster: 34, consecutivo: 46 },
  ]

  await prisma.contact.createMany({
    data: contacts.map(c => ({
      institution: c.institution,
      type: c.type,
      city: c.city,
      phone: c.phone,
      address: c.address,
      nivelAtencion: c.nivelAtencion,
      cluster: c.cluster,
      consecutivo: c.consecutivo,
      urgency: 'sin calificar',
      source: 'Directorio AMM',
    }))
  })

  console.log(`✓ Contacts seeded: ${contacts.length} instituciones`)
}

async function seedContracts() {
  const count = await prisma.contract.count()
  if (count > 0) {
    console.log(`✓ Contracts already seeded (${count} records), skipping`)
    return
  }

  const find = (namePart: string) =>
    prisma.contact.findFirst({ where: { institution: { contains: namePart } }, select: { id: true } })

  const rows = [
    {
      search: 'CHRISTUS MUGUERZA SISTEMAS',
      numero: 'CTR-2026-001', tipo: 'Servicios', estado: 'Activo',
      fechaInicio: new Date('2025-05-08'), fechaVence: new Date('2026-05-08'),
      monto: 350000, moneda: 'MXN', responsable: 'Ana Martínez',
      clausulas: 'Servicio de mantenimiento preventivo y correctivo para equipos de UCI. Tiempo de respuesta máximo 4 horas.',
      notas: 'Próximo a vencer — gestionar renovación.',
      creadoEn: new Date('2025-04-20'),
    },
    {
      search: 'SUCURSAL SUR',
      numero: 'CTR-2025-009', tipo: 'Suministros', estado: 'Vencido',
      fechaInicio: new Date('2025-04-05'), fechaVence: new Date('2026-04-05'),
      monto: 85000, moneda: 'MXN', responsable: 'Carlos Rendón',
      clausulas: 'Suministro mensual de material quirúrgico desechable. Precio fijo por 12 meses.',
      notas: 'Venció sin renovar. Contactar esta semana.',
      creadoEn: new Date('2025-03-15'),
    },
    {
      search: 'CLINICA MATERNIDAD',
      numero: 'CTR-2026-003', tipo: 'Arrendamiento', estado: 'Activo',
      fechaInicio: new Date('2025-06-05'), fechaVence: new Date('2026-06-05'),
      monto: 120000, moneda: 'MXN', responsable: 'Ana Martínez',
      clausulas: 'Arrendamiento de equipo de ultrasonido portátil. Renovación automática si no se notifica con 45 días de anticipación.',
      notas: '',
      creadoEn: new Date('2025-05-20'),
    },
    {
      search: 'ONCOLOGIA',
      numero: 'CTR-2026-004', tipo: 'Consultoría', estado: 'Por renovar',
      fechaInicio: new Date('2025-06-22'), fechaVence: new Date('2026-06-22'),
      monto: 60000, moneda: 'MXN', responsable: 'Laura Vega',
      clausulas: 'Consultoría técnica trimestral para evaluación y selección de equipos de diagnóstico.',
      notas: 'Cliente interesado en renovar. Enviar propuesta actualizada.',
      creadoEn: new Date('2025-06-01'),
    },
    {
      search: 'ORFANATO',
      numero: 'CTR-2026-005', tipo: 'Suministros', estado: 'Activo',
      fechaInicio: new Date('2026-01-01'), fechaVence: new Date('2026-09-30'),
      monto: 95000, moneda: 'MXN', responsable: 'Carlos Rendón',
      clausulas: 'Suministro de consumibles para equipo de diagnóstico básico.',
      notas: '',
      creadoEn: new Date('2025-12-10'),
    },
    {
      search: 'SAN BARTOLO',
      numero: 'CTR-2026-006', tipo: 'Servicios', estado: 'Activo',
      fechaInicio: new Date('2026-02-15'), fechaVence: new Date('2026-11-15'),
      monto: 180000, moneda: 'MXN', responsable: 'Diego Salinas',
      clausulas: 'Servicio técnico especializado para mantenimiento de equipo de rayos X. Incluye partes.',
      notas: '',
      creadoEn: new Date('2026-01-30'),
    },
    {
      search: 'SUPERA MEXFAM',
      numero: 'CTR-2026-007', tipo: 'Arrendamiento', estado: 'En renovación',
      fechaInicio: new Date('2026-02-01'), fechaVence: new Date('2027-01-31'),
      monto: 240000, moneda: 'MXN', responsable: 'Ana Martínez',
      clausulas: 'Arrendamiento de monitor de signos vitales para área de urgencias. Mantenimiento incluido.',
      notas: 'En proceso de renovación por 2 años adicionales.',
      creadoEn: new Date('2026-01-15'),
    },
    {
      search: 'CLINICA ABDO',
      numero: 'CTR-2025-012', tipo: 'Otro', estado: 'Activo',
      fechaInicio: new Date('2025-10-01'), fechaVence: new Date('2027-04-01'),
      monto: 320000, moneda: 'MXN', responsable: 'Laura Vega',
      clausulas: 'Contrato marco de colaboración para provisión de equipos y servicios. Revisión semestral de precios.',
      notas: '',
      creadoEn: new Date('2025-09-15'),
    },
  ]

  let created = 0
  for (const row of rows) {
    const contact = await find(row.search)
    if (!contact) { console.log(`  ⚠ Contact not found: ${row.search}`); continue }
    await prisma.contract.create({
      data: {
        numero: row.numero, tipo: row.tipo, estado: row.estado,
        fechaInicio: row.fechaInicio, fechaVence: row.fechaVence,
        monto: row.monto, moneda: row.moneda, responsable: row.responsable,
        clausulas: row.clausulas, notas: row.notas, creadoEn: row.creadoEn,
        contactId: contact.id,
      },
    })
    created++
  }
  console.log(`✓ Contracts seeded: ${created} registros`)
}

async function seedDeals() {
  const count = await prisma.deal.count()
  if (count > 0) {
    console.log(`✓ Deals already seeded (${count} records), skipping`)
    return
  }

  const find = (namePart: string) =>
    prisma.contact.findFirst({ where: { institution: { contains: namePart } }, select: { id: true } })

  const rows = [
    { search: 'CHRISTUS MUGUERZA SISTEMAS', stage: 'negotiation', amount: 480000, probability: 75, equipment: '["ultrasonido"]', daysInStage: 8, closingDate: new Date('2026-06-30'), notes: 'Cliente interesado en 2 equipos para UCI. Solicita propuesta con financiamiento.' },
    { search: 'SUCURSAL SUR',               stage: 'proposal',     amount: 320000, probability: 50, equipment: '["monitor"]',      daysInStage: 12, closingDate: new Date('2026-07-15'), notes: 'Propuesta enviada. Pendiente respuesta de compras.' },
    { search: 'DEL VALLE',                  stage: 'proposal',     amount: 650000, probability: 50, equipment: '["ventilador"]',   daysInStage: 5,  closingDate: new Date('2026-08-01'), notes: 'Demo agendada próxima semana. Expansión UCI.' },
    { search: 'DOCTORS HOSPITAL',           stage: 'negotiation',  amount: 890000, probability: 75, equipment: '["rayos"]',        daysInStage: 3,  closingDate: new Date('2026-07-31'), notes: 'En negociación de precio. Financiamiento 18 meses.' },
    { search: 'OCA',                         stage: 'qualified',    amount: 210000, probability: 25, equipment: '["desfibrilador"]',daysInStage: 15, closingDate: new Date('2026-09-30'), notes: 'Primer contacto positivo. Pendiente reunión con dirección.' },
    { search: 'SAN BARTOLO',                stage: 'won',          amount: 95000,  probability: 100, equipment: '["monitor"]',     daysInStage: 0,  closingDate: new Date('2026-04-20'), notes: 'Cerrado. Contrato firmado.' },
    { search: 'OBISPADO',                   stage: 'proposal',     amount: 1200000, probability: 50, equipment: '["ventilador","monitor"]', daysInStage: 6, closingDate: new Date('2026-06-15'), notes: 'Deal de alto valor. Licitación interna en resolución.' },
    { search: 'SUPERA MEXFAM',              stage: 'prospect',     amount: 180000, probability: 10, equipment: '["ultrasonido"]', daysInStage: 2,  closingDate: new Date('2026-10-01'), notes: 'Contacto inicial. Interés en equipo portátil.' },
    { search: 'NACERES',                    stage: 'prospect',     amount: 95000,  probability: 10, equipment: '["monitor"]',     daysInStage: 1,  closingDate: new Date('2026-11-01'), notes: 'Referido por otro cliente. Evaluando presupuesto.' },
    { search: 'QUIRÚRGICO SUR',             stage: 'lost',         amount: 320000, probability: 0,  equipment: '["rayos"]',       daysInStage: 0,  closingDate: new Date('2026-03-15'), notes: 'Perdido ante competencia. Precio no competitivo.' },
  ]

  let created = 0
  for (const row of rows) {
    const contact = await find(row.search)
    if (!contact) { console.log(`  ⚠ Contact not found: ${row.search}`); continue }
    await prisma.deal.create({
      data: {
        stage: row.stage, amount: row.amount, probability: row.probability,
        equipment: row.equipment, daysInStage: row.daysInStage,
        closingDate: row.closingDate, notes: row.notes,
        contactId: contact.id,
      },
    })
    created++
  }
  console.log(`✓ Deals seeded: ${created} registros`)
}

async function enrichContactUrgencies() {
  const find = (namePart: string) =>
    prisma.contact.findFirst({ where: { institution: { contains: namePart } }, select: { id: true } })

  const updates = [
    // caliente — active negotiations or high-value proposals
    { search: 'CHRISTUS MUGUERZA SISTEMAS', urgency: 'caliente' },
    { search: 'DOCTORS HOSPITAL',           urgency: 'caliente' },
    { search: 'OBISPADO',                   urgency: 'caliente' },
    { search: 'SUCURSAL SUR',               urgency: 'caliente' },
    // tibio — proposals, qualified, recently won
    { search: 'DEL VALLE',                  urgency: 'tibio' },
    { search: 'OCA',                        urgency: 'tibio' },
    { search: 'SAN BARTOLO',                urgency: 'tibio' },
    { search: 'CLINICA ABDO',               urgency: 'tibio' },
    { search: 'CHRISTUS MUGUERZA S.A',      urgency: 'tibio' },
    { search: 'CLINICA MATERNIDAD',         urgency: 'tibio' },
    { search: 'ONCOLOGIA',                  urgency: 'tibio' },
    // frio — early prospects, little activity
    { search: 'SUPERA MEXFAM',              urgency: 'frio' },
    { search: 'HSP. DEL VALLE',             urgency: 'frio' },
    { search: 'AMA HOSPITAL',               urgency: 'frio' },
    { search: 'CENTRO MEDICO METROPLEX',    urgency: 'frio' },
    { search: 'CENTRO MEDICO AEROREGIO',    urgency: 'frio' },
  ]

  let updated = 0
  for (const { search, urgency } of updates) {
    const contact = await find(search)
    if (!contact) continue
    await prisma.contact.update({ where: { id: contact.id }, data: { urgency } })
    updated++
  }
  console.log(`✓ Contact urgencies enriched: ${updated} actualizados`)
}

async function seedActivities() {
  const count = await prisma.activity.count()
  if (count > 0) {
    console.log(`✓ Activities already seeded (${count} records), skipping`)
    return
  }

  const find = (namePart: string) =>
    prisma.contact.findFirst({ where: { institution: { contains: namePart } }, select: { id: true } })

  const ago = (days: number) => new Date(Date.now() - days * 86400000)

  const rows = [
    // CHRISTUS MUGUERZA — negotiation, caliente
    { search: 'CHRISTUS MUGUERZA SISTEMAS', type: 'visit',   date: ago(3),  notes: 'Visita presencial con Dr. Fuentes. Confirmaron presupuesto aprobado. Pendiente firma de contrato.' },
    { search: 'CHRISTUS MUGUERZA SISTEMAS', type: 'call',    date: ago(10), notes: 'Llamada con compras. Solicitan ajuste en términos de garantía a 24 meses.' },
    { search: 'CHRISTUS MUGUERZA SISTEMAS', type: 'email',   date: ago(18), notes: 'Propuesta técnica enviada con especificaciones del equipo y plan de instalación.' },
    // DOCTORS HOSPITAL — negotiation, caliente
    { search: 'DOCTORS HOSPITAL',           type: 'meeting', date: ago(2),  notes: 'Reunión con comité de compras. Proponen financiamiento a 18 meses con TIR del 12%.' },
    { search: 'DOCTORS HOSPITAL',           type: 'call',    date: ago(7),  notes: 'Llamada de seguimiento. Interés confirmado. Solicitan segunda cotización con opción modular.' },
    { search: 'DOCTORS HOSPITAL',           type: 'email',   date: ago(20), notes: 'Brochure técnico enviado. Incluye comparativa con equipo actual.' },
    // OBISPADO — proposal, caliente
    { search: 'OBISPADO',                   type: 'visit',   date: ago(6),  notes: 'Visita a instalaciones. Evaluamos espacio disponible para nuevos equipos. Muy receptivos.' },
    { search: 'OBISPADO',                   type: 'meeting', date: ago(15), notes: 'Presentación ejecutiva al director médico. Se aprobó iniciar proceso de licitación.' },
    // SUCURSAL SUR — proposal, caliente
    { search: 'SUCURSAL SUR',               type: 'email',   date: ago(4),  notes: 'Propuesta enviada a compras. Monto final $320,000 MXN con 10% descuento por volumen.' },
    { search: 'SUCURSAL SUR',               type: 'call',    date: ago(12), notes: 'Llamada con jefa de enfermería. Confirmaron necesidad urgente por equipo actual fuera de servicio.' },
    // DEL VALLE — proposal, tibio
    { search: 'DEL VALLE',                  type: 'visit',   date: ago(5),  notes: 'Demo del ventilador programada. Asistieron 3 médicos del área de UCI. Retroalimentación positiva.' },
    { search: 'DEL VALLE',                  type: 'call',    date: ago(22), notes: 'Primer contacto. Directora de operaciones interesada en expansión de UCI.' },
    // OCA — qualified, tibio
    { search: 'OCA',                        type: 'meeting', date: ago(8),  notes: 'Reunión introductoria con administrador hospitalario. Evaluando 2 opciones de desfibrilador.' },
    { search: 'OCA',                        type: 'note',    date: ago(16), notes: 'Referido por cliente CHRISTUS. Perfil promisorio. Presupuesto aprox. $200K.' },
    // CLINICA ABDO — contrato activo, tibio
    { search: 'CLINICA ABDO',               type: 'call',    date: ago(1),  notes: 'Revisión de contrato marco. Interés en ampliar servicios.' },
    { search: 'CLINICA ABDO',               type: 'visit',   date: ago(30), notes: 'Visita de mantenimiento preventivo. Todo en orden.' },
    // CLINICA MATERNIDAD — tibio
    { search: 'CLINICA MATERNIDAD',         type: 'email',   date: ago(9),  notes: 'Enviado catálogo de ultrasonidos portátiles para evaluación.' },
    // ONCOLOGIA — tibio
    { search: 'ONCOLOGIA',                  type: 'call',    date: ago(14), notes: 'Seguimiento trimestral de consultoría. Solicitan nueva reunión para Q3.' },
    // SUPERA MEXFAM — prospect, frio
    { search: 'SUPERA MEXFAM',              type: 'call',    date: ago(2),  notes: 'Primer contacto. Interés en equipo portátil para consultorios satélite.' },
    // SAN BARTOLO — won
    { search: 'SAN BARTOLO',                type: 'visit',   date: ago(25), notes: 'Instalación completada. Capacitación al personal de enfermería realizada.' },
  ]

  let created = 0
  const latestByContact = new Map<string, Date>()
  for (const row of rows) {
    const contact = await find(row.search)
    if (!contact) { console.log(`  ⚠ Contact not found for activity: ${row.search}`); continue }
    await prisma.activity.create({ data: { contactId: contact.id, type: row.type, date: row.date, notes: row.notes } })
    const prev = latestByContact.get(contact.id)
    if (!prev || row.date > prev) latestByContact.set(contact.id, row.date)
    created++
  }
  // Set lastContact to the most recent activity per contact
  for (const [id, date] of latestByContact) {
    await prisma.contact.update({ where: { id }, data: { lastContact: date } })
  }
  console.log(`✓ Activities seeded: ${created} registros`)
}

async function seedProjects(adminId: string, s1Id: string, s2Id: string) {
  const count = await prisma.project.count()
  if (count > 0) {
    console.log(`✓ Projects already seeded (${count} records), skipping`)
    return
  }

  const projects = [
    {
      name: 'Expansión UCI — CHRISTUS MUGUERZA SISTEMAS',
      userId: adminId,
      messages: JSON.stringify([
        { role: 'user', content: 'Necesito rastrear el progreso de la licitación de ventiladores para UCI.' },
        { role: 'assistant', content: 'Entendido. He creado este proyecto para centralizar documentos y seguimiento del proceso.' },
        { role: 'user', content: 'La propuesta fue enviada el 15 de abril. Esperamos respuesta en 2 semanas.' },
      ]),
    },
    {
      name: 'Renovación contratos Q3 2026',
      userId: adminId,
      messages: JSON.stringify([
        { role: 'user', content: 'Necesito lista de contratos por vencer antes del 30 de septiembre.' },
        { role: 'assistant', content: 'CTR-2026-001 (CHRISTUS, vence mayo), CTR-2026-003 (Maternidad, vence junio), CTR-2026-004 (Oncología, vence junio).' },
        { role: 'user', content: 'Priorizar Oncología, ya confirmaron renovación.' },
        { role: 'assistant', content: 'CTR-2026-004 marcado como prioritario. ¿Quieres que genere un borrador de propuesta de renovación?' },
      ]),
    },
    {
      name: 'Prospección zona Cadereyta',
      userId: s2Id,
      messages: JSON.stringify([
        { role: 'user', content: 'Tengo 3 clínicas en Cadereyta pendientes de primera visita.' },
        { role: 'assistant', content: 'Registradas: Clínica San Andrés, Virginia, Clínica Valle. ¿Quieres agendar ruta de visita?' },
      ]),
    },
    {
      name: 'Encuesta campo — Monterrey Centro',
      userId: s1Id,
      messages: JSON.stringify([
        { role: 'user', content: 'Terminé las 8 encuestas de hoy en Monterrey Centro.' },
        { role: 'assistant', content: '8 encuestas registradas. 2 leads high tier (Ana García, Lucía Torres) listos para seguimiento comercial.' },
        { role: 'user', content: 'Ana García es la más prometedora, tiene una ferretería grande.' },
        { role: 'assistant', content: 'Anotado. Score 87/100 — calificada como caliente. ¿La convierto a contacto CRM?' },
        { role: 'user', content: 'Sí, procede.' },
      ]),
    },
    {
      name: 'Deal DOCTORS HOSPITAL — Rayos X',
      userId: adminId,
      messages: JSON.stringify([
        { role: 'user', content: 'El comité de compras aprobó avanzar. Piden financiamiento a 18 meses.' },
        { role: 'assistant', content: 'Deal actualizado a etapa Negociación. TIR estimada 12% — financiamiento viable.' },
        { role: 'user', content: 'Reunión agendada para el jueves con el director administrativo.' },
      ]),
    },
    {
      name: 'Análisis competencia Q2',
      userId: adminId,
      messages: JSON.stringify([
        { role: 'user', content: '¿Qué equipos perdimos ante competencia este trimestre?' },
        { role: 'assistant', content: 'Deal perdido: Quirúrgico Sur (rayos X, $320K). Razón: precio no competitivo.' },
      ]),
    },
  ]

  for (const p of projects) {
    await prisma.project.create({
      data: { name: p.name, userId: p.userId, messages: p.messages },
    })
  }
  console.log(`✓ Projects seeded: ${projects.length} proyectos`)
}

main()
  .catch((e) => {
    console.error("Seed error:", e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
