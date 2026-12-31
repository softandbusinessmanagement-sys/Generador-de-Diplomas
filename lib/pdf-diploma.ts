import "server-only";

import QRCode from "qrcode";
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage, type RGB } from "pdf-lib";

type DiplomaPdfPayload = {
  codigoDiploma: string;
  codigoVerificacion: string;
  verificationUrl: string;
  nombres: string;
  apellidoPaterno: string;
  apellidoMaterno?: string | null;
  facultad?: string | null;
  escuelaProfesional?: string | null;
  carrera?: string | null;
  modalidad?: string | null;
  tipoDiploma?: string | null;
  rol?: string | null;
  tituloLogro: string;
  tema?: string | null;
  fechaEvento?: string | null;
  fechaEmision: string;
  institucionEmisora: string;
};

function formatEsDate(dateIso?: string | null) {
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

function name(payload: DiplomaPdfPayload) {
  return [payload.nombres, payload.apellidoPaterno, payload.apellidoMaterno].filter(Boolean).join(" ");
}

function documentTitle(payload: DiplomaPdfPayload) {
  const raw = (payload.tipoDiploma ?? "CERTIFICADO").trim().replace(/_/g, " ").toUpperCase();
  return raw || "CERTIFICADO";
}

function fitFontSize(text: string, font: PDFFont, maxSize: number, maxWidth: number) {
  let size = maxSize;
  while (size > 12 && font.widthOfTextAtSize(text, size) > maxWidth) {
    size -= 1;
  }
  return size;
}

function wrapLines(text: string, font: PDFFont, size: number, maxWidth: number, maxLines: number) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  return lines;
}

function drawLines(
  page: PDFPage,
  lines: string[],
  options: { x: number; y: number; font: PDFFont; size: number; color: RGB; lineHeight: number }
) {
  let y = options.y;
  for (const line of lines) {
    page.drawText(line, { x: options.x, y, size: options.size, font: options.font, color: options.color });
    y -= options.lineHeight;
  }
  return y;
}

export async function buildDiplomaPdf(payload: DiplomaPdfPayload) {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([842, 595]);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

  const primary = rgb(0.09, 0.14, 0.25);
  const secondary = rgb(0.2, 0.24, 0.32);
  const accent = rgb(0.45, 0.13, 0.55);

  page.drawRectangle({
    x: 24,
    y: 24,
    width: 794,
    height: 547,
    borderColor: primary,
    borderWidth: 2
  });
  page.drawRectangle({
    x: 32,
    y: 32,
    width: 778,
    height: 531,
    borderColor: accent,
    borderWidth: 0.8
  });

  page.drawText(payload.institucionEmisora, { x: 48, y: 542, size: 14, font: bold, color: primary });

  const title = documentTitle(payload);
  const titleSize = fitFontSize(title, bold, 34, 720);
  page.drawText(title, { x: 48, y: 500, size: titleSize, font: bold, color: primary });

  page.drawText("Otorgado a:", { x: 48, y: 466, size: 14, font, color: secondary });

  const beneficiary = name(payload).trim();
  const nameSize = fitFontSize(beneficiary, bold, 26, 740);
  page.drawText(beneficiary, { x: 48, y: 432, size: nameSize, font: bold, color: primary });

  const rol = payload.rol?.trim();
  page.drawText(rol ? `Por su participación como ${rol} en:` : "Por haber participado en:", {
    x: 48,
    y: 398,
    size: 13,
    font,
    color: secondary
  });

  const detail = (payload.tema?.trim() || payload.tituloLogro).trim();
  const detailLines = wrapLines(`“${detail}”`, bold, 13, 720, 2);
  let y = drawLines(page, detailLines, {
    x: 48,
    y: 376,
    font: bold,
    size: 13,
    color: primary,
    lineHeight: 18
  });

  y -= 10;
  const infoLines = [
    `Facultad: ${payload.facultad?.trim() || "—"}`,
    `Escuela profesional: ${payload.escuelaProfesional?.trim() || "—"}`,
    ...(payload.carrera?.trim() ? [`Carrera: ${payload.carrera.trim()}`] : []),
    ...(payload.modalidad?.trim() ? [`Modalidad: ${payload.modalidad.trim()}`] : []),
    `Fecha de evento: ${formatEsDate(payload.fechaEvento ?? payload.fechaEmision)}`,
    `Fecha de emisión: ${formatEsDate(payload.fechaEmision)}`
  ];
  for (const line of infoLines.slice(0, 7)) {
    page.drawText(line.slice(0, 120), { x: 48, y, size: 11.5, font, color: secondary });
    y -= 18;
  }

  page.drawText(`Código diploma: ${payload.codigoDiploma}`, {
    x: 48,
    y: 92,
    size: 11,
    font: bold,
    color: primary
  });
  page.drawText(`Código verificación: ${payload.codigoVerificacion}`, {
    x: 48,
    y: 76,
    size: 10,
    font,
    color: secondary
  });

  const qrDataUrl = await QRCode.toDataURL(payload.verificationUrl, { margin: 1, width: 160 });
  const qrBytes = Buffer.from(qrDataUrl.split(",")[1] ?? "", "base64");
  const qrImage = await pdf.embedPng(qrBytes);
  page.drawImage(qrImage, { x: 640, y: 120, width: 150, height: 150 });
  page.drawText("Escanear para verificar", { x: 653, y: 100, size: 10, font, color: secondary });

  return await pdf.save();
}
