const fs = require('node:fs');
const source = fs.readFileSync('prisma/schema.prisma', 'utf8');
if (!source.includes('provider = "sqlite"')) throw new Error('Canonical Prisma datasource is not SQLite.');
fs.writeFileSync('prisma/.schema.postgres.prisma', source.replace('provider = "sqlite"', 'provider = "postgresql"'));
