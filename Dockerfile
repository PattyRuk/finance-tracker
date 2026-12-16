FROM node:22-bookworm-slim

WORKDIR /app

# Native deps for better-sqlite3 + OpenSSL for Prisma
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl python3 make g++ \
  && rm -rf /var/lib/apt/lists/*

# Install workspace dependencies
COPY package.json package-lock.json ./
COPY client/package.json ./client/package.json
COPY server/package.json ./server/package.json
RUN npm ci

# Copy source and build
COPY . .
RUN cd server && npx prisma generate
RUN npm run build

# SQLite database will be stored in a mounted volume
RUN mkdir -p /app/data

ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

WORKDIR /app/server

# Apply migrations on startup, then start the server
CMD ["sh", "-c", "npx prisma migrate deploy && exec npx tsx src/server.ts"]
