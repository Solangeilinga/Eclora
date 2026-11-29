import { createRemoteJWKSet, decodeProtectedHeader, jwtVerify } from "jose";
import type { NextFunction, Request, Response } from "express";

type AuthClaims = {
  sub: string;
  app_metadata?: { role?: string };
  user_metadata?: { display_name?: string };
};

let remoteJwks: ReturnType<typeof createRemoteJWKSet> | undefined;

function getRemoteJwks() {
  const supabaseUrl = process.env.SUPABASE_URL;
  if (!supabaseUrl) throw new Error("SUPABASE_URL n'est pas configurée.");
  remoteJwks ??= createRemoteJWKSet(
    new URL("/auth/v1/.well-known/jwks.json", supabaseUrl),
  );
  return remoteJwks;
}

declare global {
  namespace Express {
    interface Request {
      authUser?: { id: string; role: string; displayName?: string };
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
    const supabaseUrl = process.env.SUPABASE_URL;
    if (!supabaseUrl) throw new Error("SUPABASE_URL n'est pas configurée.");

    const algorithm = decodeProtectedHeader(token).alg;
    const legacySecret = process.env.SUPABASE_JWT_SECRET;
    const key =
      algorithm === "HS256" && legacySecret
        ? new TextEncoder().encode(legacySecret)
        : getRemoteJwks();

    const { payload } = await jwtVerify(token, key, {
      issuer: `${supabaseUrl}/auth/v1`,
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
      displayName: typeof claims.user_metadata?.display_name === "string"
        ? claims.user_metadata.display_name.slice(0, 40)
        : undefined,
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
