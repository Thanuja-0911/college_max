import mongoose from 'mongoose';

export async function connectDB(): Promise<void> {
  // Read MONGODB_URI here — AFTER dotenv.config() has already executed in server.ts
  const MONGODB_URI = process.env.MONGODB_URI || '';

  if (!MONGODB_URI) {
    console.error('❌ MONGODB_URI is not defined in backend/.env');
    console.error('   Add: MONGODB_URI=mongodb+srv://<user>:<pass>@cluster.mongodb.net/collegemax');
    return;
  }

  try {
    await mongoose.connect(MONGODB_URI, {
      dbName: 'collegemax',
    });
    console.log('✅ MongoDB connected successfully');
    console.log(`   Database: ${mongoose.connection.db?.databaseName}`);
    console.log(`   Host:     ${mongoose.connection.host}`);
  } catch (error) {
    console.error('❌ MongoDB connection failed:', (error as Error).message);
    console.warn('⚠️  Server running — check MONGODB_URI in backend/.env');
  }
}

// Graceful shutdown helpers
mongoose.connection.on('disconnected', () => {
  console.warn('⚠️  MongoDB disconnected');
});

mongoose.connection.on('reconnected', () => {
  console.log('✅ MongoDB reconnected');
});

process.on('SIGINT', async () => {
  await mongoose.connection.close();
  console.log('MongoDB connection closed (app terminated)');
  process.exit(0);
});
