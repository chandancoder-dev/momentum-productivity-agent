import mongoose from 'mongoose';
import { env } from '../config/env.js';

let connectionPromise = null;
let connectionWasEstablished = mongoose.connection.readyState === 1;
let stopping = false;
let missingConfigurationLogged = false;

function logConnectionDiagnostic(message, error) {
  const name =
    typeof error?.name === 'string' && /^[A-Za-z][A-Za-z0-9_]{0,63}$/.test(error.name)
      ? error.name
      : 'Error';
  const code =
    typeof error?.code === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(error.code)
      ? error.code
      : Number.isSafeInteger(error?.code)
        ? error.code
        : undefined;

  console.error(message, { name, ...(code !== undefined ? { code } : {}) });
}

export function getDatabaseStatus() {
  if (!env.mongodbUri) return 'configuration_required';
  return mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
}

mongoose.connection.on('connected', () => {
  connectionWasEstablished = true;
});

mongoose.connection.on('disconnected', () => {
  if (!connectionWasEstablished) return;
  connectionWasEstablished = false;
  connectionPromise = null;
  if (!stopping) {
    console.warn('MongoDB disconnected; a subsequent request will attempt to reconnect.');
  }
});

mongoose.connection.on('error', (error) => {
  logConnectionDiagnostic('MongoDB connection event reported an error.', error);
});

export function connectDatabase() {
  if (stopping) {
    const error = new Error('Database connection manager is shutting down.');
    error.name = 'MongoConnectionManagerError';
    error.code = 'MONGODB_SHUTTING_DOWN';
    return Promise.reject(error);
  }

  if (!env.mongodbUri) {
    const error = new Error('MongoDB configuration is required.');
    error.name = 'MongoConfigurationError';
    error.code = 'MONGODB_URI_MISSING';
    if (!missingConfigurationLogged) {
      logConnectionDiagnostic('MongoDB connection is not configured.', error);
      missingConfigurationLogged = true;
    }
    return Promise.reject(error);
  }

  if (mongoose.connection.readyState === 1) {
    connectionWasEstablished = true;
    return Promise.resolve(mongoose.connection);
  }

  if (connectionPromise) return connectionPromise;

  let attempt;
  attempt = Promise.resolve()
    .then(() => mongoose.connect(env.mongodbUri, { serverSelectionTimeoutMS: 5000 }))
    .then(() => {
      connectionWasEstablished = true;
      console.log('MongoDB connection established.');
      return mongoose.connection;
    })
    .catch((error) => {
      logConnectionDiagnostic('MongoDB connection attempt failed.', error);
      if (connectionPromise === attempt) connectionPromise = null;
      throw error;
    });

  connectionPromise = attempt;
  return attempt;
}

export async function closeDatabase() {
  stopping = true;
  connectionPromise = null;
  await mongoose.disconnect();
}
