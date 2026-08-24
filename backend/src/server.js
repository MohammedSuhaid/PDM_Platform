import http from 'http';
import dotenv from 'dotenv';
import app from './app.js';
import { connectDB } from './config/db.js';
import { initSockets } from './sockets/socket.js';
import logger from './utils/logger.js';

dotenv.config();

const PORT = process.env.PORT || 5000;

await connectDB();

const server = http.createServer(app);
initSockets(server);

server.listen(PORT, '0.0.0.0', () => {
  logger.info(`Server running with Socket.io on 0.0.0.0:${PORT}`, { env: process.env.NODE_ENV || 'development' });
});
