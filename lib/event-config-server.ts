import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { DEFAULT_EVENT_CONFIG, eventConfigFromRow, type EventConfig } from "@/lib/event-config";
import { getPanelSupabase } from "@/lib/panel";

export async function getEventConfig(supabase?: SupabaseClient): Promise<EventConfig> {
  try {
    const client = supabase ?? getPanelSupabase();
    const { data, error } = await client
      .from("configuracion_evento")
      .select(
        "institucion, facultad, programa, evento, fecha_evento, fecha_emision, ciudad, firmante_nombre, firmante_cargo, firmante_organizacion, fecha_firma, tipo_documento"
      )
      .eq("id", 1)
      .maybeSingle();
    if (error || !data) {
      return { ...DEFAULT_EVENT_CONFIG };
    }
    return eventConfigFromRow(data);
  } catch {
    return { ...DEFAULT_EVENT_CONFIG };
  }
}
