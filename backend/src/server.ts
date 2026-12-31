import http from 'http';
import dotenv from 'dotenv';

// Load env vars FIRST before any other imports that might read them
dotenv.config();

import app from './app.js';
import { initSocketIO } from './services/socketService.js';
import { prisma } from './config/prisma.js';

const PORT = process.env.PORT || 5000;
const server = http.createServer(app);

// Initialize Socket.io
initSocketIO(server);

async function startServer() {
  // Test Prisma/PostgreSQL connection on startup
  try {
    await prisma.$connect();
    await prisma.$queryRaw`SELECT 1`;
    console.log('✅ PostgreSQL connected via Prisma');
  } catch (error: any) {
    console.error('❌ PostgreSQL connection failed:', error.message);
    console.warn('⚠️  Server will start but database is unavailable.');
    console.warn('   Set DATABASE_URL in backend/.env to your PostgreSQL connection string.');
  }

  server.listen(PORT, () => {
    console.log(`=========================================`);
    console.log(`🎓 CollegeMax Backend Server Running`);
    console.log(`📡 URL: http://localhost:${PORT}`);
    console.log(`🏛️ College: Mohan Babu University (MBU)`);
    console.log(`=========================================`);
  });
}

startServer().catch((err) => {
  console.error('❌ Failed to start server:', err);
  process.exit(1);
});
