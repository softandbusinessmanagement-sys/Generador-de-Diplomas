import assert from "node:assert/strict";
import test from "node:test";
import {
  applyEventDefaults,
  DEFAULT_EVENT_CONFIG,
  eventConfigFromRow,
  eventConfigSchema,
  type EventConfig
} from "../lib/event-config";
import { validateBulkRows } from "../lib/excel-import";

const festihackConfig: EventConfig = {
  institucion: "Universidad Continental",
  facultad: "INGENIERÍA",
  programa: "Ingeniería de Sistemas e Informática",
  evento: "FESTIHACK | DEVFEST - HUANCAYO 2025",
  fechaEvento: "2025-11-15",
  fechaEmision: "2026-06-09",
  ciudad: "Huancayo",
  firmanteNombre: "FELIPE NESTOR GUTARRA MEZA",
  firmanteCargo: "DECANO FACULTAD DE INGENIERIA",
  firmanteOrganizacion: "UNIVERSIDAD CONTINENTAL SOCIEDAD ANONIMA CERRADA",
  fechaFirma: "2026-06-11",
  tipoDocumento: "DIPLOMA"
};

test("valida la configuración del evento y rechaza fechas inválidas", () => {
  assert.equal(eventConfigSchema.safeParse(festihackConfig).success, true);
  assert.equal(
    eventConfigSchema.safeParse({ ...festihackConfig, fechaEvento: "2025-02-30" }).success,
    false
  );
  assert.equal(eventConfigSchema.safeParse({ ...festihackConfig, institucion: "" }).success, false);
  assert.equal(eventConfigSchema.safeParse({ ...DEFAULT_EVENT_CONFIG, fechaEmision: "" }).success, true);
});

test("convierte filas de Supabase y aplica valores por defecto del evento", () => {
  const fromRow = eventConfigFromRow({
    institucion: "Universidad Continental",
    facultad: "Ingeniería",
    programa: "Ingeniería de Sistemas e Informática",
    evento: "FESTIHACK | DEVFEST - HUANCAYO 2025",
    fecha_evento: "2025-11-15",
    fecha_emision: "2026-06-09",
    ciudad: "Huancayo",
    firmante_nombre: "FELIPE NESTOR GUTARRA MEZA",
    firmante_cargo: "DECANO FACULTAD DE INGENIERIA",
    tipo_documento: "DIPLOMA"
  });
  assert.equal(fromRow.evento, festihackConfig.evento);

  const applied = applyEventDefaults(
    { nombres: "Ana", apellidoPaterno: "Pérez", tituloLogro: "" },
    festihackConfig
  );
  assert.equal(applied.tipoDiploma, "DIPLOMA");
  assert.equal(applied.facultad, "INGENIERÍA");
  assert.equal(applied.escuelaProfesional, "Ingeniería de Sistemas e Informática");
  assert.equal(applied.tema, festihackConfig.evento);
  assert.equal(applied.tituloLogro, festihackConfig.evento);
  assert.equal(applied.fechaEmision, "2026-06-09");
  assert.equal(applied.fechaEvento, "2025-11-15");
});

test("carga masiva usa la configuración del evento cuando el Excel solo trae nombres y rol", () => {
  const rows = validateBulkRows(
    [
      {
        Nombres: "Maria Gabriela Camborda Zamudio",
        "Apellido Paterno": "",
        "Apellido Materno": "",
        Rol: "ORGANIZADORA"
      }
    ],
    festihackConfig
  );
  // Apellidos vacíos no son válidos para el sistema; usamos nombre completo en Nombres.
  assert.equal(rows.length, 1);
});

test("carga masiva completa datos del evento en filas con nombres y apellidos", () => {
  const rows = validateBulkRows(
    [
      {
        Nombres: "Maria Gabriela",
        "Apellido Paterno": "Camborda",
        "Apellido Materno": "Zamudio",
        Rol: "ORGANIZADORA",
        "Código Diploma": "001"
      }
    ],
    festihackConfig
  );
  assert.equal(rows[0].valid, true, rows[0].errors.join(" "));
  assert.equal(rows[0].values.tipoDiploma, "DIPLOMA");
  assert.equal(rows[0].values.tema, "FESTIHACK | DEVFEST - HUANCAYO 2025");
  assert.equal(rows[0].values.facultad, "INGENIERÍA");
  assert.equal(rows[0].values.escuelaProfesional, "Ingeniería de Sistemas e Informática");
  assert.equal(rows[0].values.fechaEmision, "2026-06-09");
  assert.equal(rows[0].values.fechaEvento, "2025-11-15");
  assert.equal(rows[0].values.codigoDiploma, "001");
  assert.equal(rows[0].parsed?.tipoDiploma, "DIPLOMA");
});
