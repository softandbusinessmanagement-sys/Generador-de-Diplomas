import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { ApiRouteError } from "@/lib/errors";

/**
 * Cliente de Supabase para el panel administrativo abierto (sin login).
 * Usa SUPABASE_SERVICE_ROLE_KEY únicamente en el servidor para poder operar
 * sobre tablas y Storage protegidos por RLS. Nunca exponer esta clave en NEXT_PUBLIC_*.
 */
export function getPanelSupabaseUrl(): string {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) {
    throw new ApiRouteError(500, "Falta configurar NEXT_PUBLIC_SUPABASE_URL.");
  }
  return url;
}

export function createPanelSupabaseClient(): SupabaseClient {
  const url = getPanelSupabaseUrl();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey) {
    throw new ApiRouteError(
      500,
      "Falta configurar SUPABASE_SERVICE_ROLE_KEY en el servidor para el panel sin login."
    );
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
}
