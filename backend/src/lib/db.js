import mongoose from "mongoose";

import { ENV } from "./env.js";

// In serverless environments, module state is not preserved across executions.
// We must cache the MongoDB connection in the global scope to reuse it.
let cached = global.mongoose;

if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

export const connectDB = async () => {
  if (cached.conn) {
    return cached.conn;
  }

  if (!ENV.DB_URL) {
    throw new Error("DB_URL is not defined in environment variables");
  }

  if (!cached.promise) {
    const opts = {
      bufferCommands: false, // Recommended for Serverless
      serverSelectionTimeoutMS: 5000,
    };

    cached.promise = mongoose.connect(ENV.DB_URL, opts).then((mongoose) => {
      console.log("✅ Connected to MongoDB serverless:", mongoose.connection.host);
      return mongoose;
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (e) {
    cached.promise = null;
    console.error("❌ Error connecting to MongoDB Serverless", e);
    throw e;
  }

  return cached.conn;
};
