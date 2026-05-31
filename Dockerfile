FROM node:20-alpine AS base

WORKDIR /app

COPY package*.json ./

FROM base AS builder
RUN npm ci

COPY . .
RUN npm run build

FROM base AS production
ENV NODE_ENV=production

RUN npm ci --only=production

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/api ./api
COPY --from=builder /app/package.json ./

EXPOSE 3000

CMD ["node", "api/index.js"]
