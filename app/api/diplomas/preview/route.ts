import { NextResponse } from "next/server";
import { getPanelSupabase } from "@/lib/panel";
import { asNullable, diplomaCreateSchema, normalizeDiplomaInput } from "@/lib/validation";
import { handleRouteError, jsonError } from "@/lib/http";
import { buildDiplomaPdf } from "@/lib/pdf-diploma";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const DEFAULT_INSTITUTION = "Universidad Continental";

export async function POST(request: Request) {
  try {
    // Fuerza la validación temprana de configuración del servidor, sin tocar la BD.
    getPanelSupabase();

    const body = await request.json();
    const parsed = diplomaCreateSchema.safeParse(normalizeDiplomaInput(body));
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const field = issue?.path?.[0];
      return jsonError(422, field ? `${String(field)}: ${issue.message}` : issue?.message ?? "Datos inválidos.");
    }

    const payload = parsed.data;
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
      institucionEmisora: DEFAULT_INSTITUTION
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
