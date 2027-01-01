import { NextResponse } from "next/server";
import { buildDocxFromTemplate, buildTemplateData } from "@/lib/docx-template";
import { normalizeDiplomaInput } from "@/lib/validation";
import { handleRouteError } from "@/lib/http";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Genera una vista previa DOCX usando la plantilla institucional cargada en
 * `templates/diploma-template.docx`. No requiere todos los campos: los vacíos
 * se completan con valores de ejemplo para que el usuario vea el formato.
 * No guarda nada en Supabase.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const data = normalizeDiplomaInput(body);

    const docxBytes = await buildDocxFromTemplate(
      buildTemplateData({
        nombres: data.nombres || "Nombres del beneficiario",
        apellidoPaterno: data.apellidoPaterno || "Apellido paterno",
        apellidoMaterno: data.apellidoMaterno || "Apellido materno",
        facultad: data.facultad || "Facultad",
        escuelaProfesional: data.escuelaProfesional || "Escuela profesional",
        tituloLogro: data.tituloLogro || "Título o logro",
        tema: data.tema || data.tituloLogro || "Tema del evento",
        fechaEvento: data.fechaEvento || data.fechaEmision || "Fecha del evento",
        fechaEmision: data.fechaEmision || "Fecha de emisión",
        tipoDiploma: data.tipoDiploma || "CERTIFICADO",
        rol: data.rol || "Participante",
        codigoDiploma: data.codigoDiploma || "VISTA-PREVIA"
      })
    );

    return new NextResponse(Buffer.from(docxBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": 'inline; filename="vista-previa.docx"',
        "Cache-Control": "no-store"
      }
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
