import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { ApiRouteError } from "@/lib/errors";
import { createPanelSupabaseClient } from "@/lib/supabase/admin";

export function getPanelSupabase() {
  return createPanelSupabaseClient();
}

/**
 * Devuelve el UUID del administrador que se registra en `registrado_por`.
 * Puede fijarse con PANEL_ADMIN_ID; si no, se usa el primer administrador activo.
 * El panel abierto no requiere iniciar sesión, pero la tabla diplomas mantiene
 * la llave foránea hacia public.administradores.
 */
export async function resolvePanelAdminId(supabase: SupabaseClient): Promise<string> {
  const configured = process.env.PANEL_ADMIN_ID?.trim();
  if (configured) {
    return configured;
  }

  const { data, error } = await supabase
    .from("administradores")
    .select("id")
    .eq("activo", true)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error || !data?.id) {
    throw new ApiRouteError(
      500,
      "No hay un administrador activo registrado. Cree uno en public.administradores (o defina PANEL_ADMIN_ID)."
    );
  }

  return String(data.id);
}
