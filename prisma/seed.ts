import { PrismaClient } from "../src/generated/prisma"
import bcrypt from "bcrypt"

const prisma = new PrismaClient()

async function main() {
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

main()
  .catch((e) => {
    console.error("Seed error:", e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
