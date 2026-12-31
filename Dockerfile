# Multi-stage production build for CollegeMax
FROM node:22-alpine AS builder

WORKDIR /app

# Copy root and workspace package files
COPY package.json ./
COPY backend/package.json backend/
COPY frontend/package.json frontend/

# Install dependencies
RUN npm install
RUN cd backend && npm install
RUN cd frontend && npm install

# Copy source files
COPY backend/ backend/
COPY frontend/ frontend/

# Generate Prisma Client & Build
RUN cd backend && npx prisma generate
RUN cd frontend && npm run build
RUN cd backend && npm run build

# Copy frontend build into backend static directory
RUN mkdir -p backend/dist/public && cp -r frontend/dist/* backend/dist/public/

# Production runner
FROM node:22-alpine AS runner

WORKDIR /app
ENV NODE_ENV=production
ENV PORT=5000

COPY --from=builder /app/backend/package.json ./
COPY --from=builder /app/backend/node_modules ./node_modules
COPY --from=builder /app/backend/dist ./dist
COPY --from=builder /app/backend/prisma ./prisma
COPY --from=builder /app/backend/uploads ./uploads

EXPOSE 5000

CMD ["sh", "-c", "npx prisma db push && node dist/server.js"]
