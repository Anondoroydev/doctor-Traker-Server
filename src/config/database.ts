// Establishes the MongoDB connection and ensures the application indexes are present.
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { Doctor } from "../models/Doctor.js";
import { Patient } from "../models/Patient.js";
import { User } from "../models/User.js";
import env from "./env.js";

let connectionPromise: Promise<void> | undefined;
let databaseInitialized = false;

async function ensureConfiguredAdmin(): Promise<void> {
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = env;
  if (!ADMIN_EMAIL && !ADMIN_PASSWORD) {
    return;
  }
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    throw new Error("ADMIN_EMAIL and ADMIN_PASSWORD must both be configured.");
  }

  const email = ADMIN_EMAIL.trim().toLowerCase();
  const existingAdmin = await User.findOne({ email }).select("_id");
  if (existingAdmin) {
    console.log("Admin account already exists; no changes made.");
    return;
  }

  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
  try {
    await User.create({ email, passwordHash });
    console.log("Admin account created.");
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      console.log("Admin account already exists; no changes made.");
      return;
    }
    throw error;
  }
}

async function connectDatabase(): Promise<void> {
  if (mongoose.connection.readyState === 1 && databaseInitialized) {
    return;
  }

  const pendingConnection =
    connectionPromise ??
    (connectionPromise = (async () => {
      if (mongoose.connection.readyState !== 1) {
        await mongoose.connect(env.MONGODB_URI);
      }
      // Ensure required text and filter indexes exist even when automatic indexing is disabled.
      await Promise.all([
        Doctor.createIndexes(),
        Patient.createIndexes(),
        User.createIndexes(),
      ]);
      await ensureConfiguredAdmin();
      databaseInitialized = true;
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
