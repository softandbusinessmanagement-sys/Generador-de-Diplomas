import { NextResponse } from "next/server";
import { buildDocxFromTemplate, buildTemplateData } from "@/lib/docx-template";
import { normalizeDiplomaInput } from "@/lib/validation";
import { applyEventDefaults } from "@/lib/event-config";
import { getEventConfig } from "@/lib/event-config-server";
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
    const config = await getEventConfig();
    const data = applyEventDefaults(normalizeDiplomaInput(body), config);

    const docxBytes = await buildDocxFromTemplate(
      buildTemplateData({
        nombres: data.nombres || "Nombres y apellidos",
        apellidoPaterno: data.apellidoPaterno || "",
        apellidoMaterno: data.apellidoMaterno || "",
        facultad: data.facultad || "Facultad",
        escuelaProfesional: data.escuelaProfesional || "Escuela profesional",
        tituloLogro: data.tituloLogro || "Título o logro",
        tema: data.tema || data.tituloLogro || "Tema del evento",
        fechaEvento: data.fechaEvento || data.fechaEmision || "Fecha del evento",
        fechaEmision: data.fechaEmision || "Fecha de emisión",
        tipoDiploma: data.tipoDiploma || "CERTIFICADO",
        rol: data.rol || "Participante",
        codigoDiploma: data.codigoDiploma || "VISTA-PREVIA",
        evento: data.tema || config.evento || data.tituloLogro || "Evento",
        institucion: config.institucion,
        ciudad: config.ciudad,
        firmante: config.firmanteNombre,
        cargoFirmante: config.firmanteCargo,
        programa: data.escuelaProfesional || config.programa,
        firmanteOrganizacion: config.firmanteOrganizacion,
        fechaFirma: config.fechaFirma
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
