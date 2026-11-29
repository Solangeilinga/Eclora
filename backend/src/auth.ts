import type { NextFunction, Request, Response } from "express";
import { createRemoteJWKSet, jwtVerify } from "jose";

type AuthClaims = {
  sub: string;
  app_metadata?: { role?: string };
};

let remoteJwks: ReturnType<typeof createRemoteJWKSet> | undefined;

function getKeySource() {
  const supabaseUrl = process.env.SUPABASE_URL;
  if (supabaseUrl) {
    remoteJwks ??= createRemoteJWKSet(
      new URL("/auth/v1/.well-known/jwks.json", supabaseUrl),
    );
    return remoteJwks;
  }

  const secret = process.env.SUPABASE_JWT_SECRET;
  if (secret) return new TextEncoder().encode(secret);

  throw new Error("Configure SUPABASE_URL ou SUPABASE_JWT_SECRET.");
}

declare global {
  namespace Express {
    interface Request {
      authUser?: { id: string; role: string };
    }
  }
}

export async function requireAuth(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  const authorization = request.headers.authorization;
  const token = authorization?.startsWith("Bearer ")
    ? authorization.slice(7)
    : null;

  if (!token) {
    response.status(401).json({ error: "Authentification requise." });
    return;
  }

  try {
    const issuer = process.env.SUPABASE_URL
      ? `${process.env.SUPABASE_URL}/auth/v1`
      : undefined;
    const { payload } = await jwtVerify(token, getKeySource(), {
      ...(issuer ? { issuer } : {}),
      audience: "authenticated",
    });

    if (typeof payload.sub !== "string") {
      response.status(401).json({ error: "Jeton invalide." });
      return;
    }

    const claims = payload as typeof payload & AuthClaims;
    request.authUser = {
      id: claims.sub,
      role: claims.app_metadata?.role ?? "authenticated",
    };
    next();
  } catch {
    response.status(401).json({ error: "Session invalide ou expirée." });
  }
}

export function requireAdmin(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  if (request.authUser?.role !== "admin") {
    response.status(403).json({ error: "Accès réservé à l'administration." });
    return;
  }
  next();
}
