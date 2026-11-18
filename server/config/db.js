/**
 * MongoDB connection helper.
 *
 * The server starts even if the database is down, so the API can return a
 * clear "database not connected" message instead of crashing.
 */
import mongoose from 'mongoose';

export async function connectDB(uri) {
  if (!uri) {
    console.error('[db] MONGODB_URI is missing in server/.env. Database features will not work.');
    return false;
  }
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
    console.log('[db] Connected to MongoDB');
    return true;
  } catch (err) {
    console.error('[db] Could not connect to MongoDB:', err.message);
    return false;
  }
}

/** true when Mongoose has a live connection (readyState 1 = connected). */
export const isDBConnected = () => mongoose.connection.readyState === 1;
