import { NextResponse } from "next/server";
import { getPanelSupabase } from "@/lib/panel";
import { handleRouteError, jsonError } from "@/lib/http";
import { getDiplomaBucket } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const supabase = getPanelSupabase();

    const { data: diploma, error } = await supabase
      .from("diplomas")
      .select("id, codigo_diploma, archivo_pdf_url")
      .eq("id", id)
      .single();

    if (error || !diploma) {
      return jsonError(404, "Diploma no encontrado.");
    }

    if (!diploma.archivo_pdf_url) {
      return jsonError(404, "Este diploma no tiene PDF generado.");
    }

    const bucket = getDiplomaBucket();
    const { data: file, error: downloadError } = await supabase.storage
      .from(bucket)
      .download(diploma.archivo_pdf_url);

    if (downloadError || !file) {
      return jsonError(500, "No se pudo descargar el PDF.");
    }

    const bytes = await file.arrayBuffer();
    const inline = new URL(request.url).searchParams.get("inline") === "1";
    return new NextResponse(bytes, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${diploma.codigo_diploma}.pdf"`,
        "Cache-Control": "no-store"
      }
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
