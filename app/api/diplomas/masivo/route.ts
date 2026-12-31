import { NextResponse } from "next/server";
import { buildUniqueDiplomaCode, buildUniqueVerificationCode } from "@/lib/diploma-code";
import { getPanelSupabase, resolvePanelAdminId } from "@/lib/panel";
import { asNullable, diplomaCreateSchema } from "@/lib/validation";
import { handleRouteError, jsonError } from "@/lib/http";
import { buildDocxFromTemplate, buildTemplateData } from "@/lib/docx-template";
import { buildDiplomaPdf } from "@/lib/pdf-diploma";
import { buildDiplomaDocxPath, buildDiplomaPdfPath, getDiplomaBucket } from "@/lib/storage";
import { MAX_BULK_FILE_SIZE, normalizeBulkRow, readBulkWorkbook } from "@/lib/excel-import";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const DEFAULT_INSTITUTION = "Universidad Continental";

function fullName(nombres: string, apellidoPaterno: string, apellidoMaterno?: string) {
  return [nombres, apellidoPaterno, apellidoMaterno].filter(Boolean).join(" ").replace(/\s+/g, " ").trim();
}

export async function POST(request: Request) {
  try {
    const supabase = getPanelSupabase();
    const adminId = await resolvePanelAdminId(supabase);
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return jsonError(400, "Debe enviar un archivo Excel.");
    }

    if (!file.name.match(/\.(xlsx|xls)$/i)) {
      return jsonError(400, "Formato inválido. Use .xlsx o .xls.");
    }

    if (file.size > MAX_BULK_FILE_SIZE) {
      return jsonError(400, "El archivo supera el límite de 10 MB.");
    }

    const bytes = await file.arrayBuffer();
    const rows = readBulkWorkbook(bytes);

    if (!rows) {
      return jsonError(400, "El archivo no contiene hojas válidas.");
    }

    if (rows.length === 0) {
      return jsonError(400, "El archivo no contiene filas para procesar.");
    }

    let created = 0;
    let failed = 0;
    const warnings: string[] = [];
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
    const bucket = getDiplomaBucket();

    for (let i = 0; i < rows.length; i += 1) {
      try {
        const normalized = normalizeBulkRow(rows[i]);
        const parsed = diplomaCreateSchema.safeParse(normalized);

        if (!parsed.success) {
          failed += 1;
          warnings.push(`Fila ${i + 2}: ${parsed.error.issues[0]?.message ?? "datos inválidos"}`);
          continue;
        }

        const payload = parsed.data;
        const personaPayload = {
          dni: payload.dni,
          nombres: payload.nombres,
          apellido_paterno: payload.apellidoPaterno,
          apellido_materno: asNullable(payload.apellidoMaterno),
          nombre_completo: fullName(payload.nombres, payload.apellidoPaterno, payload.apellidoMaterno),
          correo: asNullable(payload.correo),
          telefono: asNullable(payload.telefono)
        };

        const { data: persona, error: personaError } = await supabase
          .from("personas")
          .upsert(personaPayload, { onConflict: "dni" })
          .select("id")
          .single();

        if (personaError || !persona) {
          failed += 1;
          warnings.push(`Fila ${i + 2}: no se pudo registrar la persona.`);
          continue;
        }

        const diplomaCode = await buildUniqueDiplomaCode(supabase);
        const verificationCode = await buildUniqueVerificationCode(supabase);
        const qrUrl = `${appUrl}/verificar?token=${verificationCode}`;
        const pdfPath = buildDiplomaPdfPath(diplomaCode, payload.dni);
        const docxPath = buildDiplomaDocxPath(diplomaCode, payload.dni);
        const docxBytes = await buildDocxFromTemplate(
          buildTemplateData({
            nombres: payload.nombres,
            apellidoPaterno: payload.apellidoPaterno,
            apellidoMaterno: asNullable(payload.apellidoMaterno),
            facultad: asNullable(payload.facultad),
            escuelaProfesional: asNullable(payload.escuelaProfesional),
            tituloLogro: payload.tituloLogro,
            tema: asNullable(payload.tema),
            fechaEvento: asNullable(payload.fechaEvento),
            fechaEmision: payload.fechaEmision,
            tipoDiploma: payload.tipoDiploma,
            rol: asNullable(payload.rol),
            codigoDiploma: diplomaCode
          })
        );

        const { error: uploadDocxError } = await supabase.storage.from(bucket).upload(docxPath, docxBytes, {
          contentType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          upsert: false
        });

        if (uploadDocxError) {
          failed += 1;
          warnings.push(`Fila ${i + 2}: no se pudo generar DOCX desde la plantilla.`);
          continue;
        }

        const pdfBytes = await buildDiplomaPdf({
          codigoDiploma: diplomaCode,
          codigoVerificacion: verificationCode,
          verificationUrl: qrUrl,
          nombres: payload.nombres,
          apellidoPaterno: payload.apellidoPaterno,
          apellidoMaterno: asNullable(payload.apellidoMaterno),
          facultad: asNullable(payload.facultad),
          escuelaProfesional: asNullable(payload.escuelaProfesional),
          tituloLogro: payload.tituloLogro,
          fechaEvento: asNullable(payload.fechaEvento),
          fechaEmision: payload.fechaEmision,
          institucionEmisora: DEFAULT_INSTITUTION
        });

        const { error: uploadPdfError } = await supabase.storage.from(bucket).upload(pdfPath, pdfBytes, {
          contentType: "application/pdf",
          upsert: false
        });

        if (uploadPdfError) {
          await supabase.storage.from(bucket).remove([docxPath]);
          failed += 1;
          warnings.push(`Fila ${i + 2}: no se pudo generar/subir PDF.`);
          continue;
        }

        const { error: diplomaError } = await supabase.from("diplomas").insert({
          persona_id: persona.id,
          registrado_por: adminId,
          codigo_diploma: diplomaCode,
          codigo_verificacion: verificationCode,
          tipo_diploma: payload.tipoDiploma,
          rol: asNullable(payload.rol),
          categoria: asNullable(payload.categoria),
          titulo_o_logro: payload.tituloLogro,
          descripcion: asNullable(payload.descripcion),
          institucion_emisora: DEFAULT_INSTITUTION,
          facultad: asNullable(payload.facultad),
          escuela_profesional: asNullable(payload.escuelaProfesional),
          carrera: asNullable(payload.carrera),
          modalidad: asNullable(payload.modalidad),
          tema: asNullable(payload.tema),
          fecha_emision: payload.fechaEmision,
          fecha_evento: asNullable(payload.fechaEvento),
          numero_resolucion: asNullable(payload.numeroResolucion),
          qr_url: qrUrl,
          archivo_docx_url: docxPath,
          archivo_pdf_url: pdfPath,
          estado: "generado",
          observaciones: asNullable(payload.observaciones)
        });

        if (diplomaError) {
          await supabase.storage.from(bucket).remove([pdfPath, docxPath]);
          failed += 1;
          warnings.push(`Fila ${i + 2}: no se pudo registrar el diploma.`);
          continue;
        }

        created += 1;
      } catch {
        failed += 1;
        warnings.push(`Fila ${i + 2}: error inesperado procesando el registro.`);
      }
    }

    return NextResponse.json({
      totalRows: rows.length,
      created,
      failed,
      warnings
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
