"use client";

import { DocxViewer } from "@/app/dashboard/docx-viewer";

type DiplomaPreviewData = {
  tipoDiploma?: string | null;
  codigoDiploma?: string | null;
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
};

export function DiplomaPreview({ data, refreshKey }: { data: DiplomaPreviewData; refreshKey?: string | number }) {
  return (
    <div className="diploma-preview-wrap">
      <p className="preview-caption">Vista previa · plantilla institucional</p>
      <DocxViewer data={data as Record<string, unknown>} debounceMs={400} fitWidth className="docx-viewer-live" refreshKey={refreshKey} />
      <p className="preview-note">
        Se renderiza la plantilla DOCX oficial con los datos del formulario. Los campos vacíos muestran
        valores de ejemplo; el código definitivo y el QR se asignan al registrar el diploma.
      </p>
    </div>
  );
}
