import { MongoMemoryServer } from 'mongodb-memory-server';
import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function startDev() {
  let mongoServer;
  try {
    mongoServer = await MongoMemoryServer.create({
      instance: { dbName: 'et_platform' }
    });
    const uri = mongoServer.getUri();
    console.log(`In-memory MongoDB ready at ${uri}`);
    process.env.MONGO_URI = uri;
  } catch (err) {
    console.warn('Could not start in-memory MongoDB, using local fallback:', err.message);
    process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/et_platform';
  }

  // Auto seed in-memory instance
  try {
    const { seed } = await import('./utils/seedData.js');
    await seed(process.env.MONGO_URI);
  } catch (err) {
    console.log('Seeding note:', err.message);
  }

  // Spawn actual server with MONGO_URI injected
  const serverPath = path.join(__dirname, 'server.js');
  const child = spawn(process.execPath, [serverPath], {
    env: { ...process.env, PORT: '5000' },
    stdio: 'inherit'
  });

  child.on('exit', async (code) => {
    if (mongoServer) await mongoServer.stop();
    process.exit(code || 0);
  });
}

startDev();
