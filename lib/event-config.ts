import { z } from "zod";

function isRealIsoDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

const optionalDate = z
  .string()
  .trim()
  .refine((value) => value === "" || isRealIsoDate(value), "La fecha debe usar formato AAAA-MM-DD y ser válida.");

export const eventConfigSchema = z.object({
  institucion: z.string().trim().min(1).max(255),
  facultad: z.string().trim().min(1).max(150),
  programa: z.string().trim().min(1).max(150),
  evento: z.string().trim().max(255),
  fechaEvento: optionalDate,
  fechaEmision: optionalDate,
  ciudad: z.string().trim().min(1).max(100),
  firmanteNombre: z.string().trim().max(150),
  firmanteCargo: z.string().trim().max(150),
  firmanteOrganizacion: z.string().trim().max(255).optional().default(""),
  fechaFirma: optionalDate.optional().default(""),
  tipoDocumento: z.string().trim().min(1).max(50)
});

export type EventConfig = z.infer<typeof eventConfigSchema>;

export const DEFAULT_EVENT_CONFIG: EventConfig = {
  institucion: "Universidad Continental",
  facultad: "Ingeniería",
  programa: "Ingeniería de Sistemas e Informática",
  evento: "",
  fechaEvento: "",
  fechaEmision: "",
  ciudad: "Huancayo",
  firmanteNombre: "",
  firmanteCargo: "",
  firmanteOrganizacion: "",
  fechaFirma: "",
  tipoDocumento: "CERTIFICADO"
};

export type EventConfigRow = {
  institucion: string | null;
  facultad: string | null;
  programa: string | null;
  evento: string | null;
  fecha_evento: string | null;
  fecha_emision: string | null;
  ciudad: string | null;
  firmante_nombre: string | null;
  firmante_cargo: string | null;
  firmante_organizacion: string | null;
  fecha_firma: string | null;
  tipo_documento: string | null;
};

export function eventConfigFromRow(row: Partial<EventConfigRow> | null | undefined): EventConfig {
  return {
    institucion: row?.institucion?.trim() || DEFAULT_EVENT_CONFIG.institucion,
    facultad: row?.facultad?.trim() || DEFAULT_EVENT_CONFIG.facultad,
    programa: row?.programa?.trim() || DEFAULT_EVENT_CONFIG.programa,
    evento: row?.evento?.trim() ?? DEFAULT_EVENT_CONFIG.evento,
    fechaEvento: row?.fecha_evento?.trim() ?? DEFAULT_EVENT_CONFIG.fechaEvento,
    fechaEmision: row?.fecha_emision?.trim() ?? DEFAULT_EVENT_CONFIG.fechaEmision,
    ciudad: row?.ciudad?.trim() || DEFAULT_EVENT_CONFIG.ciudad,
    firmanteNombre: row?.firmante_nombre?.trim() ?? DEFAULT_EVENT_CONFIG.firmanteNombre,
    firmanteCargo: row?.firmante_cargo?.trim() ?? DEFAULT_EVENT_CONFIG.firmanteCargo,
    firmanteOrganizacion: row?.firmante_organizacion?.trim() ?? DEFAULT_EVENT_CONFIG.firmanteOrganizacion,
    fechaFirma: row?.fecha_firma?.trim() ?? DEFAULT_EVENT_CONFIG.fechaFirma,
    tipoDocumento: row?.tipo_documento?.trim() || DEFAULT_EVENT_CONFIG.tipoDocumento
  };
}

export function eventConfigToRow(config: EventConfig) {
  return {
    id: 1,
    institucion: config.institucion,
    facultad: config.facultad,
    programa: config.programa,
    evento: config.evento || null,
    fecha_evento: config.fechaEvento || null,
    fecha_emision: config.fechaEmision || null,
    ciudad: config.ciudad,
    firmante_nombre: config.firmanteNombre || null,
    firmante_cargo: config.firmanteCargo || null,
    firmante_organizacion: config.firmanteOrganizacion || null,
    fecha_firma: config.fechaFirma || null,
    tipo_documento: config.tipoDocumento
  };
}

type DiplomaDefaultsInput = {
  tipoDiploma?: string;
  facultad?: string;
  escuelaProfesional?: string;
  tema?: string;
  tituloLogro?: string;
  fechaEmision?: string;
  fechaEvento?: string;
};

export function applyEventDefaults<T extends DiplomaDefaultsInput>(
  payload: T,
  config: EventConfig
): T & Required<DiplomaDefaultsInput> {
  const tema = payload.tema?.trim() || config.evento || payload.tituloLogro?.trim() || "";
  return {
    ...payload,
    tipoDiploma: payload.tipoDiploma?.trim() || config.tipoDocumento,
    facultad: payload.facultad?.trim() || config.facultad || "",
    escuelaProfesional: payload.escuelaProfesional?.trim() || config.programa || "",
    tema,
    tituloLogro: payload.tituloLogro?.trim() || tema,
    fechaEmision: payload.fechaEmision?.trim() || config.fechaEmision || "",
    fechaEvento: payload.fechaEvento?.trim() || config.fechaEvento || ""
  };
}
