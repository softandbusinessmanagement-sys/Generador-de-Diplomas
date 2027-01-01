import { NextResponse } from "next/server";
import { applyEventDefaults } from "@/lib/event-config";
import { getEventConfig } from "@/lib/event-config-server";
import { asNullable, diplomaCreateSchema, normalizeDiplomaInput } from "@/lib/validation";
import { handleRouteError, jsonError } from "@/lib/http";
import { buildDiplomaPdf } from "@/lib/pdf-diploma";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const DEFAULT_INSTITUTION = "Universidad Continental";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = diplomaCreateSchema.safeParse(normalizeDiplomaInput(body));
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const field = issue?.path?.[0];
      return jsonError(422, field ? `${String(field)}: ${issue.message}` : issue?.message ?? "Datos inválidos.");
    }

    const config = await getEventConfig();
    const payload = applyEventDefaults(parsed.data, config);
    const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/+$/, "");
    const pdfBytes = await buildDiplomaPdf({
      codigoDiploma: "VISTA-PREVIA",
      codigoVerificacion: "Se generará al registrar el diploma",
      verificationUrl: `${appUrl}/verificar`,
      nombres: payload.nombres,
      apellidoPaterno: payload.apellidoPaterno,
      apellidoMaterno: asNullable(payload.apellidoMaterno),
      facultad: asNullable(payload.facultad),
      escuelaProfesional: asNullable(payload.escuelaProfesional),
      carrera: asNullable(payload.carrera),
      modalidad: asNullable(payload.modalidad),
      tipoDiploma: payload.tipoDiploma,
      rol: asNullable(payload.rol),
      tituloLogro: payload.tituloLogro,
      tema: asNullable(payload.tema),
      fechaEvento: asNullable(payload.fechaEvento),
      fechaEmision: payload.fechaEmision,
      institucionEmisora: config.institucion || DEFAULT_INSTITUTION
    });

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'inline; filename="vista-previa-diploma.pdf"',
        "Cache-Control": "no-store"
      }
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
