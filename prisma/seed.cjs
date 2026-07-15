const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const db = new PrismaClient();

async function main() {
  const department = await db.department.upsert({
    where: { name: '管理层' },
    update: {},
    create: { name: '管理层' }
  });

  await db.user.upsert({
    where: { email: 'admin@geo-crm.local' },
    update: { active: true, role: 'OWNER', departmentId: department.id },
    create: {
      email: 'admin@geo-crm.local',
      name: '系统管理员',
      role: 'OWNER',
      active: true,
      departmentId: department.id,
      passwordHash: await bcrypt.hash(process.env.SEED_ADMIN_PASSWORD, 12)
    }
  });
}

main().finally(() => db.$disconnect());
