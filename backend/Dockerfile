FROM node:24-alpine
RUN apk add --no-cache openssl
WORKDIR /app

COPY package*.json prisma.config.js ./
COPY prisma ./prisma
RUN DATABASE_URL=postgres://build:build@localhost:5432/build npm ci --omit=dev

COPY . .

ENV NODE_ENV=production
EXPOSE 3000

USER node

# apply pending migrations, then start the server (exec = node is PID 1 and receives SIGTERM)
CMD ["sh", "-c", "npx prisma migrate deploy && exec node src/server.js"]