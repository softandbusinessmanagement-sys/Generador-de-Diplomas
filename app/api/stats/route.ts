import { NextResponse } from "next/server";
import { requireAdminRoute } from "@/lib/auth";
import { handleRouteError, jsonError } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { supabase } = await requireAdminRoute();

    // Usar GROUP BY para obtener todos los estados en UNA sola query
    const { data, error } = await supabase
      .from("diplomas")
      .select("estado, count(*)")
      .group("estado");

    if (error) {
      return jsonError(500, "No se pudieron cargar las estadísticas.");
    }

    // Procesar resultados
    const stats: Record<string, number> = {};
    data?.forEach((row: any) => {
      stats[row.estado] = Number(row.count);
    });

    return NextResponse.json({
      total: (stats.generado ?? 0) + (stats.verificado ?? 0) + (stats.anulado ?? 0),
      generado: stats.generado ?? 0,
      verificado: stats.verificado ?? 0,
      anulado: stats.anulado ?? 0
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
