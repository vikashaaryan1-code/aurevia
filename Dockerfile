FROM node:22-alpine AS base
WORKDIR /app

COPY package*.json ./
COPY prisma ./prisma
RUN npm ci

COPY . .
RUN npx prisma generate
RUN npm run build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
ENV STORAGE_ROOT=/app/storage/private
ENV DATABASE_URL=file:/app/storage/private/aurevia.db

COPY --from=base /app/package*.json ./
COPY --from=base /app/node_modules ./node_modules
COPY --from=base /app/public ./public
COPY --from=base /app/.next ./.next
COPY --from=base /app/prisma ./prisma
COPY --from=base /app/src ./src
COPY --from=base /app/scripts ./scripts
COPY --from=base /app/tsconfig.json ./tsconfig.json
COPY --from=base /app/next.config.ts ./next.config.ts

RUN mkdir -p /app/storage/private/prescriptions /app/storage/private/dms /app/storage/private/recordings /app/storage/backups \
  && chown -R node:node /app/storage /app/.next /app/prisma

USER node
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/api/v1/health || exit 1

CMD ["sh", "-c", "npx prisma db push --skip-generate && if [ \"$AUTO_SEED_ON_BOOT\" = \"true\" ]; then npm run db:seed && npm run db:seed:az && npm run db:seed:aurevia; fi && npm run start"]
