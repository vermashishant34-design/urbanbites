import mongoose from 'mongoose';

import { env } from './env.js';

mongoose.set('strictQuery', true);

const CONNECTION_STATES = Object.freeze({
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
});

/**
 * Human-readable snapshot of the current MongoDB connection.
 * Used by the health endpoint so it reports real database state.
 */
export function getDatabaseStatus() {
  return {
    status: CONNECTION_STATES[mongoose.connection.readyState] || 'unknown',
    name: mongoose.connection.name || null,
    host: mongoose.connection.host || null,
  };
}

/**
 * Opens the single application-level MongoDB connection.
 * Called once from `server.js` before the HTTP server starts listening.
 */
export async function connectDatabase() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  mongoose.connection.on('connected', () => {
    console.log(`[db] connected to ${mongoose.connection.name}`);
  });

  mongoose.connection.on('error', (error) => {
    console.error('[db] connection error:', error.message);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[db] disconnected');
  });

  await mongoose.connect(env.MONGODB_URI, {
    serverSelectionTimeoutMS: 10000,
  });

  return mongoose.connection;
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState === 0) {
    return;
  }
  await mongoose.disconnect();
  console.log('[db] connection closed');
}

export default connectDatabase;
