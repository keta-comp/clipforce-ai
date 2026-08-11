import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { getRepository } from "../data/index.js";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      userId?: string;
    }
  }
}

const repo = getRepository();

/** Sign a JWT for a user (mock auth; production uses Supabase Auth). */
export function signToken(userId: string): string {
  return jwt.sign({ sub: userId }, env.JWT_SECRET, { expiresIn: "7d" });
}

/** Verify a JWT and attach userId to the request. */
export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }
  const token = header.slice(7);
  try {
    const payload = jwt.verify(token, env.JWT_SECRET) as { sub?: string };
    if (!payload.sub) throw new Error("Invalid token");
    const profile = await repo.getProfileById(payload.sub);
    if (!profile) {
      res.status(401).json({ error: "Account not found." });
      return;
    }
    req.userId = profile.id;
    next();
  } catch {
    res.status(401).json({ error: "Invalid or expired session." });
  }
}
