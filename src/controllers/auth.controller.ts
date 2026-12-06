// Implements login, logout, and current-user endpoints using the signed session cookie.
import bcrypt from "bcryptjs";
import type { Request, Response } from "express";
import jwt from "jsonwebtoken";
import env from "../config/env.js";
import { Patient } from "../models/Patient.js";
import { User } from "../models/User.js";
import { ApiError } from "../utils/ApiError.js";
import { loginSchema, registerPatientSchema } from "../validators/auth.js";

const accessCookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  // Cross-site frontend/API deployments need SameSite=None; production cookies are Secure.
  sameSite: env.NODE_ENV === "production" ? ("none" as const) : ("lax" as const),
  path: "/",
};

export async function login(request: Request, response: Response): Promise<void> {
  const { email, password } = loginSchema.parse(request.body);
  const user = await User.findOne({ email }).select("+passwordHash");

  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new ApiError(401, "Email or password is incorrect");
  }

  const token = jwt.sign({ sub: user.id, role: user.role }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });

  response.cookie("accessToken", token, accessCookieOptions);
  response.json({
    data: {
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
      },
    },
  });
}

export async function registerPatient(request: Request, response: Response): Promise<void> {
  const { name, email, password, age, phone } = registerPatientSchema.parse(request.body);
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({ email, passwordHash, role: "patient" });

  try {
    const patient = await Patient.create({
      userId: user._id,
      name,
      email,
      ...(age !== undefined ? { age } : {}),
      ...(phone !== undefined ? { phone } : {}),
    });

    response.status(201).json({
      data: {
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
        },
        patient: {
          id: patient.id,
          doctorId: patient.doctorId ?? null,
        },
      },
    });
  } catch (error) {
    await User.deleteOne({ _id: user._id });
    throw error;
  }
}

export function logout(_request: Request, response: Response): void {
  response.clearCookie("accessToken", accessCookieOptions);
  response.status(204).end();
}

export async function getCurrentUser(request: Request, response: Response): Promise<void> {
  const user = await User.findById(request.userId).select("email role");
  if (!user) {
    throw new ApiError(401, "Authentication required");
  }

  response.json({
    data: {
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
      },
    },
  });
}
