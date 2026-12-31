import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { prisma } from './config/prisma.js';
import apiRouter from './routes/index.js';
import { errorHandler } from './middleware/errorHandler.js';

const app = express();

// Security and CORS
const allowedOrigins = [
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  ...(process.env.FRONTEND_URL ? [process.env.FRONTEND_URL] : []),
];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin) || process.env.NODE_ENV === 'production') {
        callback(null, true);
      } else {
        callback(null, true);
      }
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static file serving for uploads
const uploadDir = path.join(process.cwd(), 'uploads');
app.use('/uploads', express.static(uploadDir));

// Health check endpoint — tests live Prisma/PostgreSQL connection
app.get('/api/health', async (_req, res) => {
  let dbStatus = 'disconnected';
  let dbHost: string | null = null;
  let dbName: string | null = null;

  try {
    await prisma.$queryRaw`SELECT 1`;
    dbStatus = 'connected';

    // Extract host and database name from DATABASE_URL (without exposing credentials)
    const dbUrl = process.env.DATABASE_URL || '';
    const match = dbUrl.match(/@([^:/]+).*\/([^?]+)/);
    if (match) {
      dbHost = match[1];
      dbName = match[2];
    }
  } catch {
    dbStatus = 'disconnected';
  }

  res.json({
    status: 'ok',
    app: 'CollegeMax API',
    university: 'Mohan Babu University (MBU)',
    database: dbStatus,
    dbHost,
    dbName,
    time: new Date().toISOString(),
  });
});

// API Routes
app.use('/api', apiRouter);

// Serve frontend build in production if available (Single-service deployment)
const frontendDist = path.join(process.cwd(), '../frontend/dist');
const localDist = path.join(process.cwd(), 'dist/public');

const staticDir = fs.existsSync(frontendDist)
  ? frontendDist
  : fs.existsSync(localDist)
  ? localDist
  : null;

if (staticDir) {
  app.use(express.static(staticDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads') || req.path.startsWith('/socket.io')) {
      return next();
    }
    res.sendFile(path.join(staticDir, 'index.html'));
  });
}

// Centralized error handler
app.use(errorHandler);

export default app;
