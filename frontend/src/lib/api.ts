import { createBrowserClient } from "@supabase/ssr";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

type ApiEnvelope<T> = { data: T };

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

/**
 * Calls the Express API and automatically attaches the current Supabase
 * access token when a member session exists.
 */
export async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const headers = new Headers(init.headers);

  if (supabaseUrl && supabaseKey) {
    const supabase = createBrowserClient(supabaseUrl, supabaseKey);
    const { data } = await supabase.auth.getSession();
    if (data.session?.access_token) {
      headers.set("Authorization", `Bearer ${data.session.access_token}`);
    }
  }

  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(`${API_URL}/api/v1${path}`, {
      ...init,
      headers,
      cache: "no-store",
    });
  } catch {
    throw new ApiError("Impossible de joindre le serveur Éclora. Vérifie que l'API est démarrée.", 0);
  }

  if (response.status === 204) return undefined as T;

  const payload = (await response.json().catch(() => ({}))) as
    | ApiEnvelope<T>
    | { error?: string };

  if (!response.ok) {
    throw new ApiError(
      "error" in payload && payload.error
        ? payload.error
        : "La requête n'a pas pu aboutir.",
      response.status,
    );
  }

  if (!("data" in payload)) {
    throw new ApiError("La réponse du serveur est invalide.", response.status);
  }

  return payload.data;
}
