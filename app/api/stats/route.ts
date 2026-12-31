import { NextResponse } from "next/server";
import { getPanelSupabase } from "@/lib/panel";
import { handleRouteError, jsonError } from "@/lib/http";
import type { DiplomaStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

const ESTADOS: DiplomaStatus[] = ["generado", "verificado", "anulado"];

export async function GET() {
  try {
    const supabase = getPanelSupabase();

    const results = await Promise.all(
      ESTADOS.map((estado) =>
        supabase
          .from("diplomas")
          .select("*", { count: "exact", head: true })
          .eq("estado", estado)
      )
    );

    if (results.some((result) => result.error)) {
      return jsonError(500, "No se pudieron cargar las estadísticas.");
    }

    const stats: Record<DiplomaStatus, number> = {
      generado: results[0].count ?? 0,
      verificado: results[1].count ?? 0,
      anulado: results[2].count ?? 0
    };

    return NextResponse.json({
      total: stats.generado + stats.verificado + stats.anulado,
      generado: stats.generado,
      verificado: stats.verificado,
      anulado: stats.anulado
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
