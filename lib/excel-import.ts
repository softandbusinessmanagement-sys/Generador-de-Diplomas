import * as XLSX from "xlsx";
import type { z } from "zod";
import { diplomaBulkSchema } from "./validation";
import { applyEventDefaults, type EventConfig } from "./event-config";

export const MAX_BULK_FILE_SIZE = 10 * 1024 * 1024;
export const DEFAULT_BULK_MAX_ROWS = 300;

type BulkRow = Record<string, unknown>;
type ParsedBulkDiploma = z.infer<typeof diplomaBulkSchema>;

/**
 * Convierte encabezados como "DNI (*)", "Título o Logro (*)" o "Fecha de Emisión"
 * a una clave canónica: "dni", "titulo_o_logro", "fecha_de_emision".
 */
export function canonicalHeader(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function normalizeKeys(row: BulkRow) {
  const normalized: BulkRow = {};
  for (const [key, value] of Object.entries(row)) {
    normalized[canonicalHeader(key)] = value;
  }
  return normalized;
}

const ALIASES: Record<string, string[]> = {
  dni: ["dni", "documento", "numero_documento", "nro_documento"],
  codigoDiploma: [
    "codigo_diploma",
    "codigo",
    "codigo_de_diploma",
    "codigo_documento",
    "codigo_doc",
    "nro_codigo",
    "diploma_n",
    "diploma_nro",
    "numero_diploma",
    "nro_diploma",
    "numero_de_diploma"
  ],
  nombres: ["nombres", "nombre"],
  apellidoPaterno: ["apellido_paterno", "apellidos", "apellido_paterno_s"],
  apellidoMaterno: ["apellido_materno"],
  correo: ["correo", "correo_electronico", "email", "e_mail"],
  telefono: ["telefono", "celular"],
  tipoDiploma: [
    "tipo_diploma",
    "tipo_de_diploma",
    "tipo_doc",
    "tipo_documento",
    "tipo_de_documento",
    "tipo"
  ],
  rol: ["rol", "rol_participacion", "participacion", "tipo_participacion", "funcion"],
  categoria: ["categoria"],
  tituloLogro: ["titulo_o_logro", "titulo_de_logro", "titulo_logro", "titulo", "logro"],
  descripcion: ["descripcion"],
  facultad: ["facultad"],
  escuelaProfesional: ["escuela_profesional", "escuela"],
  carrera: ["carrera", "carrera_profesional", "programa"],
  modalidad: ["modalidad"],
  tema: ["tema", "tema_evento", "tema_del_evento", "evento"],
  fechaEmision: [
    "fecha_emision",
    "fecha_de_emision",
    "fecha_certificado",
    "fecha_del_certificado",
    "fecha"
  ],
  fechaEvento: ["fecha_evento", "fecha_de_evento", "fecha_del_evento"],
  numeroResolucion: [
    "numero_resolucion",
    "numero_de_resolucion",
    "resolucion",
    "nro_resolucion"
  ],
  observaciones: ["observaciones"]
};

function getRawCell(row: BulkRow, aliases: string[]) {
  for (const alias of aliases) {
    const value = row[alias];
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      return value;
    }
  }
  return "";
}

function getCell(row: BulkRow, aliases: string[]) {
  const value = getRawCell(row, aliases);
  return String(value ?? "").trim();
}

function isValidIsoDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function formatDateParts(year: number, month: number, day: number) {
  const iso = `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  return isValidIsoDate(iso) ? iso : "";
}

export function normalizeBulkDate(value: unknown) {
  if (value === undefined || value === null || value === "") {
    return "";
  }

  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return formatDateParts(value.getFullYear(), value.getMonth() + 1, value.getDate());
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    const parsed = XLSX.SSF.parse_date_code(value);
    if (parsed) {
      return formatDateParts(parsed.y, parsed.m, parsed.d);
    }
    return "";
  }

  const str = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    return isValidIsoDate(str) ? str : str;
  }

  const latamMatch = str.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (latamMatch) {
    const [, day, month, year] = latamMatch;
    return formatDateParts(Number(year), Number(month), Number(day)) || str;
  }

  return str;
}

function normalizeDni(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) {
    // Excel puede perder ceros iniciales al guardar el DNI como número.
    return String(Math.trunc(value)).padStart(8, "0");
  }
  return String(value ?? "").trim().replace(/\.0$/, "");
}

export function normalizeBulkRow(row: BulkRow) {
  const normalized = normalizeKeys(row);
  const tema = getCell(normalized, ALIASES.tema);
  const tituloLogro = getCell(normalized, ALIASES.tituloLogro) || tema;

  return {
    dni: normalizeDni(getRawCell(normalized, ALIASES.dni)),
    codigoDiploma: getCell(normalized, ALIASES.codigoDiploma),
    nombres: getCell(normalized, ALIASES.nombres),
    apellidoPaterno: getCell(normalized, ALIASES.apellidoPaterno),
    apellidoMaterno: getCell(normalized, ALIASES.apellidoMaterno),
    correo: getCell(normalized, ALIASES.correo),
    telefono: getCell(normalized, ALIASES.telefono),
    tipoDiploma: getCell(normalized, ALIASES.tipoDiploma),
    rol: getCell(normalized, ALIASES.rol),
    categoria: getCell(normalized, ALIASES.categoria),
    tituloLogro,
    descripcion: getCell(normalized, ALIASES.descripcion),
    facultad: getCell(normalized, ALIASES.facultad),
    escuelaProfesional: getCell(normalized, ALIASES.escuelaProfesional),
    carrera: getCell(normalized, ALIASES.carrera),
    modalidad: getCell(normalized, ALIASES.modalidad),
    tema,
    fechaEmision: normalizeBulkDate(getRawCell(normalized, ALIASES.fechaEmision)),
    fechaEvento: normalizeBulkDate(getRawCell(normalized, ALIASES.fechaEvento)),
    numeroResolucion: getCell(normalized, ALIASES.numeroResolucion),
    observaciones: getCell(normalized, ALIASES.observaciones)
  };
}

function isHeaderRow(cells: string[]) {
  const headers = new Set(cells.map(canonicalHeader).filter(Boolean));
  const hasDni = ALIASES.dni.some((alias) => headers.has(alias));
  const hasNombres = ALIASES.nombres.some((alias) => headers.has(alias));
  const hasTipo = ALIASES.tipoDiploma.some((alias) => headers.has(alias));
  const hasCodigo = ALIASES.codigoDiploma.some((alias) => headers.has(alias));
  return hasDni || (hasNombres && (hasTipo || hasCodigo));
}

export function readBulkWorkbook(bytes: ArrayBuffer) {
  const workbook = XLSX.read(Buffer.from(bytes), { type: "buffer" });

  // La plantilla descargable incluye hojas de instrucciones y de campos.
  // También existen archivos donde la fila 1 contiene letras de columna (A, B, C...)
  // y los encabezados reales están en la siguiente fila. Buscamos la primera fila
  // que tenga una firma válida de encabezados en cada hoja.
  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) continue;

    const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      defval: "",
      blankrows: true
    });
    if (matrix.length === 0) continue;

    const range = sheet["!ref"] ? XLSX.utils.decode_range(sheet["!ref"]) : null;
    const startRow = range ? range.s.r : 0;

    let headerIndex = -1;
    let headers: string[] = [];
    for (let r = 0; r < Math.min(matrix.length, 10); r += 1) {
      const cells = (matrix[r] ?? []).map((cell) => String(cell ?? "").trim());
      if (cells.some(Boolean) && isHeaderRow(cells)) {
        headerIndex = r;
        headers = cells;
        break;
      }
    }
    if (headerIndex < 0) continue;

    const rows: BulkRow[] = [];
    for (let r = headerIndex + 1; r < matrix.length; r += 1) {
      const cells = matrix[r] ?? [];
      if (!cells.some((cell) => String(cell ?? "").trim() !== "")) continue;
      const row: BulkRow = { __rowNumber: startRow + r + 1 };
      headers.forEach((header, index) => {
        if (header) {
          row[header] = cells[index] ?? "";
        }
      });
      rows.push(row);
    }
    return rows;
  }

  return null;
}

export function getBulkMaxRows() {
  const configured = Number.parseInt(process.env.BULK_MAX_ROWS ?? "", 10);
  return Number.isFinite(configured) && configured > 0 ? Math.min(configured, 2000) : DEFAULT_BULK_MAX_ROWS;
}

export type BulkPreviewValues = {
  dni: string;
  codigoDiploma: string;
  nombres: string;
  apellidoPaterno: string;
  apellidoMaterno: string;
  tipoDiploma: string;
  rol: string;
  tituloLogro: string;
  tema: string;
  facultad: string;
  escuelaProfesional: string;
  fechaEmision: string;
  fechaEvento: string;
};

export type BulkValidatedRow = {
  rowNumber: number;
  valid: boolean;
  values: BulkPreviewValues;
  errors: string[];
  warnings: string[];
  parsed: ParsedBulkDiploma | null;
};

export function validateBulkRows(rawRows: BulkRow[], config?: EventConfig): BulkValidatedRow[] {
  const seen = new Map<string, number>();
  const results: BulkValidatedRow[] = [];

  for (let i = 0; i < rawRows.length; i += 1) {
    const rawRow = rawRows[i];
    const rowNumber =
      typeof rawRow.__rowNumber === "number" && Number.isFinite(rawRow.__rowNumber)
        ? rawRow.__rowNumber
        : i + 2;

    const baseRow = normalizeBulkRow(rawRow);
    const normalized = config
      ? applyEventDefaults(baseRow, config)
      : { ...baseRow, tipoDiploma: baseRow.tipoDiploma || "CERTIFICADO" };
    const parsed = diplomaBulkSchema.safeParse(normalized);
    const errors = parsed.success
      ? []
      : parsed.error.issues.map((issue) => {
          const field = issue.path.join(".");
          return field ? `${field}: ${issue.message}` : issue.message;
        });
    const warnings: string[] = [];

    const values: BulkPreviewValues = {
      dni: normalized.dni,
      codigoDiploma: normalized.codigoDiploma,
      nombres: normalized.nombres,
      apellidoPaterno: normalized.apellidoPaterno,
      apellidoMaterno: normalized.apellidoMaterno,
      tipoDiploma: normalized.tipoDiploma,
      rol: normalized.rol,
      tituloLogro: normalized.tituloLogro,
      tema: normalized.tema,
      facultad: normalized.facultad,
      escuelaProfesional: normalized.escuelaProfesional,
      fechaEmision: normalized.fechaEmision,
      fechaEvento: normalized.fechaEvento
    };

    if (
      isValidIsoDate(values.fechaEmision) &&
      isValidIsoDate(values.fechaEvento) &&
      values.fechaEvento > values.fechaEmision
    ) {
      warnings.push("La fecha del evento es posterior a la fecha de emisión.");
    }

    let validParsed = parsed.success ? parsed.data : null;
    if (validParsed) {
      const key = values.codigoDiploma
        ? `codigo:${values.codigoDiploma.toLowerCase()}`
        : `datos:${[
            values.dni,
            values.tipoDiploma.toUpperCase(),
            values.tituloLogro.toLowerCase(),
            values.fechaEmision,
            values.tema.toLowerCase(),
            values.fechaEvento
          ].join("|")}`;
      const duplicateOf = seen.get(key);
      if (duplicateOf) {
        errors.push(`Registro duplicado en el archivo (coincide con la fila ${duplicateOf}).`);
        validParsed = null;
      } else {
        seen.set(key, rowNumber);
      }
    }

    results.push({
      rowNumber,
      valid: validParsed !== null,
      values,
      errors,
      warnings,
      parsed: validParsed
    });
  }

  return results;
}
