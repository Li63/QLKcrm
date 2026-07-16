FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN node scripts/prepare-postgres-schema.cjs && npx prisma generate --schema prisma/.schema.postgres.prisma && npm run build

FROM node:22-alpine
WORKDIR /app
COPY --from=build /app ./
EXPOSE 3000
CMD ["sh", "-c", "node scripts/prepare-postgres-schema.cjs && npx prisma db push --schema prisma/.schema.postgres.prisma --skip-generate && npm run start"]
