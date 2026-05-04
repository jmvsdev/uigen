import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { prisma } from './db.js';

async function main() {
  console.log('Seeding...');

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
}

main().catch(console.error).finally(() => prisma.$disconnect());
