import 'dotenv/config';
import { prisma } from '../src/config/prisma.js';
import { hashPassword } from '../src/utils/password.js';

async function main() {
  const email = 'admin@codecnetworks.com';
  const password = 'Admin@1234';
  const passwordHash = await hashPassword(password);

  const user = await prisma.user.upsert({
    where: { email },
    update: { passwordHash },
    create: {
      email,
      passwordHash,
      fullName: 'Demo Business Head',
      role: 'business_head',
    },
  });

  console.log('Seeded user:', { email: user.email, role: user.role });
  console.log('Password:', password);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
