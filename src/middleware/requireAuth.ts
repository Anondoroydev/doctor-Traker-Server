// Authenticates protected requests using the browser cookie or an API Bearer token.
import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";
import env from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";

declare global {
  namespace Express {
    interface Request {
      userId?: string;
    }
  }
}

export const requireAuth: RequestHandler = (request, _response, next) => {
  // Use the browser session cookie first, with Bearer tokens available to API clients.
  const cookieToken = request.cookies?.accessToken;
  const authorization = request.headers.authorization;
  const bearerToken = authorization?.startsWith("Bearer ")
    ? authorization.slice("Bearer ".length)
    : undefined;
  const token = cookieToken || bearerToken;

  if (!token) {
    next(new ApiError(401, "Authentication required"));
    return;
  }

  try {
    const payload = jwt.verify(token, env.JWT_SECRET);
    if (typeof payload === "string" || !payload.sub) {
      throw new ApiError(401, "Invalid authentication token");
    }
    request.userId = payload.sub;
    next();
  } catch (error) {
    next(error instanceof ApiError ? error : new ApiError(401, "Invalid or expired token"));
  }
};
