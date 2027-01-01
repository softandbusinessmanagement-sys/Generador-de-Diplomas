import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { buildUniqueDiplomaCode, buildUniqueVerificationCode } from "@/lib/diploma-code";
import { getPanelSupabase, resolvePanelAdminId } from "@/lib/panel";
import { asNullable } from "@/lib/validation";
import { handleRouteError, jsonError } from "@/lib/http";
import { buildDocxFromTemplate, buildTemplateData } from "@/lib/docx-template";
import { buildDiplomaPdf } from "@/lib/pdf-diploma";
import { buildDiplomaDocxPath, buildDiplomaPdfPath, getDiplomaBucket } from "@/lib/storage";
import {
  MAX_BULK_FILE_SIZE,
  getBulkMaxRows,
  readBulkWorkbook,
  validateBulkRows
} from "@/lib/excel-import";
import { getEventConfig } from "@/lib/event-config-server";
import type { EventConfig } from "@/lib/event-config";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const DEFAULT_INSTITUTION = "Universidad Continental";

function fullName(nombres: string, apellidoPaterno: string, apellidoMaterno?: string) {
  return [nombres, apellidoPaterno, apellidoMaterno].filter(Boolean).join(" ").replace(/\s+/g, " ").trim();
}

async function emitDiploma(options: {
  supabase: SupabaseClient;
  adminId: string;
  payload: {
    dni?: string;
    codigoDiploma?: string;
    nombres: string;
    apellidoPaterno: string;
    apellidoMaterno?: string;
    correo?: string;
    telefono?: string;
    tipoDiploma: string;
    rol?: string;
    categoria?: string;
    tituloLogro: string;
    descripcion?: string;
    facultad?: string;
    escuelaProfesional?: string;
    carrera?: string;
    modalidad?: string;
    tema?: string;
    fechaEmision: string;
    fechaEvento?: string;
    numeroResolucion?: string;
    observaciones?: string;
  };
  appUrl: string;
  bucket: string;
  config: EventConfig;
}): Promise<{ ok: true; codigoDiploma: string } | { ok: false; error: string }> {
  const { supabase, adminId, payload, appUrl, bucket, config } = options;

  try {
    const personaPayload = {
      dni: asNullable(payload.dni),
      nombres: payload.nombres,
      apellido_paterno: payload.apellidoPaterno,
      apellido_materno: asNullable(payload.apellidoMaterno),
      nombre_completo: fullName(payload.nombres, payload.apellidoPaterno, payload.apellidoMaterno),
      correo: asNullable(payload.correo),
      telefono: asNullable(payload.telefono)
    };

    const personaQuery = payload.dni
      ? supabase.from("personas").upsert(personaPayload, { onConflict: "dni" })
      : supabase.from("personas").insert(personaPayload);
    const { data: persona, error: personaError } = await personaQuery.select("id").single();

    if (personaError || !persona) {
      return { ok: false, error: "no se pudo registrar la persona." };
    }

    let diplomaCode: string;
    if (payload.codigoDiploma) {
      const { count: codeCount, error: codeError } = await supabase
        .from("diplomas")
        .select("*", { count: "exact", head: true })
        .eq("codigo_diploma", payload.codigoDiploma);
      if (codeError) {
        return { ok: false, error: "no se pudo verificar el código de diploma." };
      }
      if ((codeCount ?? 0) > 0) {
        return { ok: false, error: `el código de diploma "${payload.codigoDiploma}" ya existe.` };
      }
      diplomaCode = payload.codigoDiploma;
    } else {
      diplomaCode = await buildUniqueDiplomaCode(supabase);
    }
    const verificationCode = await buildUniqueVerificationCode(supabase);
    const qrUrl = `${appUrl}/verificar?token=${verificationCode}`;
    const pdfPath = buildDiplomaPdfPath(diplomaCode, payload.dni ?? "sindni");
    const docxPath = buildDiplomaDocxPath(diplomaCode, payload.dni ?? "sindni");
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
        codigoDiploma: diplomaCode,
        evento: payload.tema || config.evento || payload.tituloLogro,
        institucion: config.institucion,
        ciudad: config.ciudad,
        firmante: config.firmanteNombre,
        cargoFirmante: config.firmanteCargo,
        programa: payload.escuelaProfesional || config.programa,
        firmanteOrganizacion: config.firmanteOrganizacion,
        fechaFirma: config.fechaFirma
      })
    );

    const { error: uploadDocxError } = await supabase.storage.from(bucket).upload(docxPath, docxBytes, {
      contentType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      upsert: false
    });

    if (uploadDocxError) {
      return { ok: false, error: "no se pudo generar DOCX desde la plantilla." };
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

    const { error: uploadPdfError } = await supabase.storage.from(bucket).upload(pdfPath, pdfBytes, {
      contentType: "application/pdf",
      upsert: false
    });

    if (uploadPdfError) {
      await supabase.storage.from(bucket).remove([docxPath]);
      return { ok: false, error: "no se pudo generar/subir PDF." };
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
      institucion_emisora: config.institucion || DEFAULT_INSTITUTION,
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
      return { ok: false, error: "no se pudo registrar el diploma." };
    }

    return { ok: true, codigoDiploma: diplomaCode };
  } catch {
    return { ok: false, error: "error inesperado procesando el registro." };
  }
}

export async function POST(request: Request) {
  try {
    const mode = new URL(request.url).searchParams.get("mode") === "preview" ? "preview" : "process";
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
    const rawRows = readBulkWorkbook(bytes);

    if (!rawRows) {
      return jsonError(400, "El archivo no contiene una hoja con columna DNI válida.");
    }

    if (rawRows.length === 0) {
      return jsonError(400, "El archivo no contiene filas para procesar.");
    }

    const maxRows = getBulkMaxRows();
    if (rawRows.length > maxRows) {
      return jsonError(
        400,
        `El archivo contiene ${rawRows.length} filas y el máximo permitido es ${maxRows}. Divídalo en lotes más pequeños.`
      );
    }

    const config = await getEventConfig();
    const validatedRows = validateBulkRows(rawRows, config);
    const validRows = validatedRows.filter((row) => row.valid);
    const invalidRows = validatedRows.length - validRows.length;
    const duplicateRows = validatedRows.filter(
      (row) => !row.valid && row.errors.some((error) => error.startsWith("Registro duplicado"))
    ).length;
    const warnings = validatedRows.flatMap((row) => [
      ...row.errors.map((error) => `Fila ${row.rowNumber}: ${error}`),
      ...row.warnings.map((warning) => `Fila ${row.rowNumber}: ${warning}`)
    ]);

    if (mode === "preview") {
      return NextResponse.json({
        mode: "preview",
        fileName: file.name,
        totalRows: validatedRows.length,
        validRows: validRows.length,
        invalidRows,
        duplicateRows,
        warnings,
        maxRows,
        rows: validatedRows.map((row) => ({
          rowNumber: row.rowNumber,
          valid: row.valid,
          errors: row.errors,
          warnings: row.warnings,
          values: row.values
        }))
      });
    }

    const supabase = getPanelSupabase();
    const adminId = await resolvePanelAdminId(supabase);
    const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/+$/, "");
    const bucket = getDiplomaBucket();
    const results: Array<{
      rowNumber: number;
      status: "created" | "failed";
      beneficiario: string;
      codigoDiploma?: string;
      error?: string;
    }> = [];
    const processWarnings = [...warnings];
    let created = 0;
    let failed = 0;

    for (const row of validatedRows) {
      const beneficiario = fullName(
        row.values.nombres,
        row.values.apellidoPaterno,
        row.values.apellidoMaterno
      );

      if (!row.valid || !row.parsed) {
        failed += 1;
        results.push({
          rowNumber: row.rowNumber,
          status: "failed",
          beneficiario,
          error: row.errors.join(" ") || "datos inválidos."
        });
        continue;
      }

      const emitted = await emitDiploma({
        supabase,
        adminId,
        payload: row.parsed,
        appUrl,
        bucket,
        config
      });

      if (!emitted.ok) {
        failed += 1;
        processWarnings.push(`Fila ${row.rowNumber}: ${emitted.error}`);
        results.push({ rowNumber: row.rowNumber, status: "failed", beneficiario, error: emitted.error });
        continue;
      }

      created += 1;
      results.push({
        rowNumber: row.rowNumber,
        status: "created",
        beneficiario,
        codigoDiploma: emitted.codigoDiploma
      });
    }

    return NextResponse.json({
      mode: "process",
      totalRows: validatedRows.length,
      created,
      failed,
      warnings: processWarnings,
      results
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
