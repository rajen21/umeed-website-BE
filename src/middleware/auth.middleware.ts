import { Request, Response, NextFunction } from "express";
import chalk from "chalk";
import { verifyToken, extractToken } from "../utils/jwt.js";
import prisma from "../db/index.js";

const TRANSIENT_DB_CODES = new Set([
  "ETIMEDOUT",
  "ECONNRESET",
  "ECONNREFUSED",
  "EPIPE",
  "ENOTFOUND",
  "EAI_AGAIN",
  "P1001",
  "P1008",
  "P1017",
  "57P01",
]);

function isTransientDbError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { code?: string; message?: string };
  if (err.code && TRANSIENT_DB_CODES.has(err.code)) return true;
  const msg = (err.message ?? "").toLowerCase();
  return (
    msg.includes("etimedout") ||
    msg.includes("connection terminated") ||
    msg.includes("connection timeout") ||
    msg.includes("server closed the connection")
  );
}

async function findAuthUserWithRetry(userId: string) {
  const query = () =>
    prisma.users.findUnique({
      where: { id: userId },
      select: { id: true, email: true, role: true, full_name: true },
    });

  try {
    return await query();
  } catch (error) {
    // Retry once on transient/stale pooled socket errors before failing.
    if (!isTransientDbError(error)) throw error;
    console.warn(
      chalk.yellow(
        "[Auth] Transient DB error during auth lookup; retrying once",
      ),
    );
    return await query();
  }
}

// Extend Express Request type
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        role: string;
        fullName: string;
      };
    }
  }
}

/**
 * Middleware that requires a valid JWT token
 */
export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const token = extractToken(req.headers.authorization);

    if (!token) {
      res.status(401).json({ error: "Authentication required" });
      return;
    }

    const payload = verifyToken(token);

    if (!payload) {
      res.status(401).json({ error: "Invalid or expired token" });
      return;
    }

    // Fetch user from database to ensure they still exist
    const user = await findAuthUserWithRetry(payload.userId);

    if (!user) {
      res.status(401).json({ error: "User not found" });
      return;
    }

    // Attach user to request
    req.user = {
      id: user.id,
      email: user.email,
      role: user.role,
      fullName: user.full_name,
    };

    next();
  } catch (error) {
    console.error(chalk.red("[Auth] requireAuth error:"), error);
    if (isTransientDbError(error)) {
      res.status(503).json({
        error: "Database temporarily unavailable. Please try again.",
      });
      return;
    }
    res.status(500).json({ error: "Authentication failed" });
  }
}

/**
 * Optional auth - attaches user if token present, but doesn't require it
 */
export async function optionalAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const token = extractToken(req.headers.authorization);

    if (token) {
      const payload = verifyToken(token);
      if (payload) {
        const user = await findAuthUserWithRetry(payload.userId);

        if (user) {
          req.user = {
            id: user.id,
            email: user.email,
            role: user.role,
            fullName: user.full_name,
          };
        }
      }
    }
  } catch (error) {
    console.error(chalk.red("[Auth] optionalAuth error:"), error);
  }

  next();
}
