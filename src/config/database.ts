// Establishes the MongoDB connection and ensures the application indexes are present.
import mongoose from "mongoose";
import { Doctor } from "../models/Doctor.js";
import { Patient } from "../models/Patient.js";
import { User } from "../models/User.js";
import env from "./env.js";

let connectionPromise: Promise<void> | undefined;

async function connectDatabase(): Promise<void> {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  const pendingConnection =
    connectionPromise ??
    (connectionPromise = (async () => {
      await mongoose.connect(env.MONGODB_URI);
      // Ensure required text and filter indexes exist even when automatic indexing is disabled.
      await Promise.all([
        Doctor.createIndexes(),
        Patient.createIndexes(),
        User.createIndexes(),
      ]);
      console.log("Connected to MongoDB");
    })());

  try {
    await pendingConnection;
  } finally {
    if (connectionPromise === pendingConnection) {
      connectionPromise = undefined;
    }
  }
}

export default connectDatabase;
