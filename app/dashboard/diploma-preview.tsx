type DiplomaPreviewData = {
  tipoDiploma?: string | null;
  nombres?: string | null;
  apellidoPaterno?: string | null;
  apellidoMaterno?: string | null;
  rol?: string | null;
  tema?: string | null;
  tituloLogro?: string | null;
  facultad?: string | null;
  escuelaProfesional?: string | null;
  fechaEmision?: string | null;
  fechaEvento?: string | null;
  codigoDiploma?: string | null;
};

const MESES = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre"
];

const DOCUMENT_TITLES: Record<string, string> = {
  CERTIFICADO: "Certificado",
  DIPLOMA: "Diploma",
  RECONOCIMIENTO: "Reconocimiento",
  CONSTANCIA: "Constancia",
  TITULO: "Título",
  TITULACION: "Titulación"
};

export function formatLongDate(value?: string | null) {
  if (!value) return "";
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return value;
  const [, year, month, day] = match;
  const monthIndex = Number(month) - 1;
  if (monthIndex < 0 || monthIndex > 11) return value;
  return `${Number(day)} de ${MESES[monthIndex]} de ${year}`;
}

function documentTitle(value?: string | null) {
  const raw = (value ?? "CERTIFICADO").trim();
  const known = DOCUMENT_TITLES[raw.toUpperCase()];
  if (known) return known;
  return raw
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/(^|\s)\p{L}/gu, (letter) => letter.toUpperCase());
}

function display(value?: string | null, fallback = "—") {
  const trimmed = value?.trim();
  return trimmed ? trimmed : fallback;
}

export function DiplomaPreview({ data }: { data: DiplomaPreviewData }) {
  const fullName = [data.nombres, data.apellidoPaterno, data.apellidoMaterno]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(" ");
  const title = documentTitle(data.tipoDiploma);
  const role = data.rol?.trim();
  const topic = data.tema?.trim() || data.tituloLogro?.trim();
  const emissionDate = formatLongDate(data.fechaEmision) || "[Fecha de emisión]";
  const eventDate = formatLongDate(data.fechaEvento) || emissionDate;

  return (
    <div className="diploma-preview-wrap">
      <p className="preview-caption">Vista previa referencial del documento</p>
      <article className="diploma-preview" aria-label="Vista previa del diploma">
        <div className="diploma-preview-border">
          <header className="diploma-preview-header">
            <span className="diploma-preview-seal" aria-hidden="true">UC</span>
            <div>
              <p className="diploma-preview-institution">Universidad Continental</p>
              <p className="diploma-preview-subtitle">Documento académico digital</p>
            </div>
          </header>

          <h3 className="diploma-preview-title">{title}</h3>
          <p className="diploma-preview-label">Otorgado a:</p>
          <p className="diploma-preview-name">{fullName || "Nombres y apellidos del beneficiario"}</p>

          <p className="diploma-preview-body">
            {role
              ? `Por su participación como ${role} en`
              : "Por haber participado en"}{" "}
            <strong>{topic ? `“${topic}”` : "“Tema del evento o reconocimiento”"}</strong>, organizado por la
            Escuela Profesional de <strong>{display(data.escuelaProfesional, "[Escuela profesional]")}</strong>{" "}
            de la Facultad de <strong>{display(data.facultad, "[Facultad]")}</strong> de la Universidad
            Continental.
          </p>

          <dl className="diploma-preview-meta">
            <div>
              <dt>Fecha de emisión</dt>
              <dd>{emissionDate}</dd>
            </div>
            <div>
              <dt>Fecha del evento</dt>
              <dd>{eventDate}</dd>
            </div>
            <div>
              <dt>Código de diploma</dt>
              <dd>{data.codigoDiploma?.trim() || "Se asignará al registrar"}</dd>
            </div>
          </dl>

          <footer className="diploma-preview-footer">
            <div className="diploma-preview-signature">
              <span>Firma autorizada</span>
              <small>Universidad Continental</small>
            </div>
            <div className="diploma-preview-qr" aria-hidden="true">
              <span>QR</span>
              <small>Verificación</small>
            </div>
          </footer>
        </div>
      </article>
      <p className="preview-note">
        El archivo DOCX/PDF final se genera con la plantilla institucional; esta vista previa sirve para
        revisar los datos antes de emitir.
      </p>
    </div>
  );
}
