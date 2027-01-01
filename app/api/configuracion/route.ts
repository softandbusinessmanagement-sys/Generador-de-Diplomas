import { NextResponse } from "next/server";
import { eventConfigSchema, eventConfigToRow } from "@/lib/event-config";
import { getEventConfig } from "@/lib/event-config-server";
import { handleRouteError, jsonError } from "@/lib/http";
import { getPanelSupabase } from "@/lib/panel";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const config = await getEventConfig();
    return NextResponse.json(config);
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = eventConfigSchema.safeParse(body);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const field = issue?.path?.[0];
      return jsonError(422, field ? `${String(field)}: ${issue.message}` : issue?.message ?? "Datos inválidos.");
    }

    const supabase = getPanelSupabase();
    const row = eventConfigToRow(parsed.data);
    const { error } = await supabase.from("configuracion_evento").upsert(row, { onConflict: "id" });
    if (error) {
      return jsonError(500, "No se pudo guardar la configuración del evento.");
    }

    return NextResponse.json(parsed.data);
  } catch (error) {
    return handleRouteError(error);
  }
}
