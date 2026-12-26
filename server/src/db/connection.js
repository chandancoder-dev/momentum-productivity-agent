import mongoose from 'mongoose';
import { env } from '../config/env.js';

let retryTimer = null;
let stopping = false;

export function getDatabaseStatus() {
  if (!env.mongodbUri) return 'configuration_required';
  return mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
}

async function connectOnce() {
  try {
    await mongoose.connect(env.mongodbUri);
    console.log('MongoDB connection established.');
  } catch {
    console.error('MongoDB connection failed. Check MONGODB_URI and database availability.');
    scheduleRetry();
  }
}

function scheduleRetry() {
  if (stopping || retryTimer || !env.mongodbUri) return;
  retryTimer = setTimeout(() => {
    retryTimer = null;
    if (!stopping && mongoose.connection.readyState === 0) void connectOnce();
  }, 5000);
  retryTimer.unref?.();
}

mongoose.connection.on('disconnected', () => {
  if (!stopping && env.mongodbUri) {
    console.warn('MongoDB disconnected; Mongoose will attempt to reconnect.');
  }
});

mongoose.connection.on('error', () => {
  console.error('MongoDB connection error. Check database availability and configuration.');
});

export async function connectDatabase() {
  if (!env.mongodbUri) {
    console.error('MongoDB configuration required: set MONGODB_URI in server/.env.');
    return;
  }
  await connectOnce();
}

export async function closeDatabase() {
  stopping = true;
  if (retryTimer) {
    clearTimeout(retryTimer);
    retryTimer = null;
  }
  await mongoose.disconnect();
}
