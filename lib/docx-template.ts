import "server-only";

import fs from "node:fs/promises";
import Docxtemplater from "docxtemplater";
import PizZip from "pizzip";

function formatDateNumeric(dateIso?: string | null) {
  if (!dateIso) return "";
  const match = dateIso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return dateIso;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

function formatDateForDiploma(dateIso?: string | null) {
  if (!dateIso) {
    return "";
  }

  const parsed = new Date(`${dateIso}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return dateIso;
  }

  return parsed.toLocaleDateString("es-PE", {
    day: "numeric",
    month: "long",
    year: "numeric"
  });
}

export function buildTemplateData(payload: {
  nombres: string;
  apellidoPaterno: string;
  apellidoMaterno?: string | null;
  facultad?: string | null;
  escuelaProfesional?: string | null;
  tituloLogro: string;
  tema?: string | null;
  fechaEvento?: string | null;
  fechaEmision: string;
  tipoDiploma: string;
  rol?: string | null;
  codigoDiploma: string;
  evento?: string | null;
  institucion?: string | null;
  ciudad?: string | null;
  firmante?: string | null;
  cargoFirmante?: string | null;
  programa?: string | null;
  firmanteOrganizacion?: string | null;
  fechaFirma?: string | null;
}) {
  const rol = payload.rol?.trim() ?? "";
  const rolVisible = rol && rol.toUpperCase() !== "PARTICIPANTE" ? rol : "";
  return {
    Tipo_Doc: payload.tipoDiploma,
    Rol: payload.rol ?? "",
    "Codigo Diploma": payload.codigoDiploma,
    Nombres: payload.nombres,
    "Apellido paterno": payload.apellidoPaterno,
    "Apellido Materno": payload.apellidoMaterno ?? "",
    Facultad: payload.facultad ?? "",
    "Escuela profesional": payload.escuelaProfesional ?? "",
    Tema: payload.tema ?? payload.tituloLogro,
    "Fecha de evento": formatDateForDiploma(payload.fechaEvento ?? payload.fechaEmision),
    "Fecha de emisión": formatDateForDiploma(payload.fechaEmision),
    Evento: payload.evento ?? payload.tema ?? payload.tituloLogro,
    Institucion: payload.institucion ?? "Universidad Continental",
    Ciudad: payload.ciudad ?? "Huancayo",
    Firmante: payload.firmante ?? "",
    NombreFirmante: payload.firmante ?? "",
    CargoFirmante: payload.cargoFirmante ?? "",
    Programa: payload.programa ?? payload.escuelaProfesional ?? "",
    ConectorRol: rolVisible ? " como " : "",
    RolVisible: rolVisible,
    FirmanteOrg: payload.firmanteOrganizacion || "UNIVERSIDAD CONTINENTAL SOCIEDAD ANONIMA CERRADA",
    FechaFirma: formatDateNumeric(payload.fechaFirma || payload.fechaEmision)
  };
}

export async function buildDocxFromTemplate(templateData: Record<string, string>) {
  const fileBuffer = await fs.readFile(
    `${process.cwd()}/templates/diploma-template.docx`
  );
  const zip = new PizZip(fileBuffer);
  const doc = new Docxtemplater(zip, {
    delimiters: {
      start: "[",
      end: "]"
    },
    parser(tag) {
      return {
        get(scope) {
          if (Object.prototype.hasOwnProperty.call(scope, tag)) {
            return scope[tag];
          }
          return "";
        }
      };
    }
  });

  doc.render(templateData);
  return doc.getZip().generate({
    type: "uint8array",
    compression: "DEFLATE"
  });
}
