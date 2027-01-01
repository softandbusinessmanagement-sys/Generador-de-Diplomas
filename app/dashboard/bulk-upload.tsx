"use client";

import { ChangeEvent, FormEvent, useState } from "react";

type BulkPreviewRow = {
  rowNumber: number;
  valid: boolean;
  errors: string[];
  warnings: string[];
  values: {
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
};

type BulkPreviewResponse = {
  mode: "preview";
  fileName: string;
  totalRows: number;
  validRows: number;
  invalidRows: number;
  duplicateRows: number;
  warnings: string[];
  maxRows: number;
  rows: BulkPreviewRow[];
};

type BulkProcessResponse = {
  mode: "process";
  totalRows: number;
  created: number;
  failed: number;
  warnings: string[];
  results: Array<{
    rowNumber: number;
    status: "created" | "failed";
    beneficiario: string;
    codigoDiploma?: string;
    error?: string;
  }>;
};

function readError(payload: unknown, fallback: string) {
  if (payload && typeof payload === "object" && "error" in payload) {
    const error = (payload as { error?: unknown }).error;
    if (typeof error === "string" && error.trim()) return error;
  }
  return fallback;
}

function fullName(row: BulkPreviewRow["values"]) {
  return [row.nombres, row.apellidoPaterno, row.apellidoMaterno].filter(Boolean).join(" ").trim();
}

function csvCell(value: string) {
  return `"${value.replace(/"/g, '""')}"`;
}

function downloadErrorReport(preview: BulkPreviewResponse) {
  const rows = preview.rows.filter((row) => !row.valid);
  const header = [
    "Fila",
    "DNI",
    "Código",
    "Beneficiario",
    "Tipo",
    "Título o logro",
    "Fecha de emisión",
    "Errores",
    "Advertencias"
  ];
  const lines = [
    header.map(csvCell).join(","),
    ...rows.map((row) =>
      [
        String(row.rowNumber),
        row.values.dni,
        row.values.codigoDiploma,
        fullName(row.values),
        row.values.tipoDiploma,
        row.values.tituloLogro,
        row.values.fechaEmision,
        row.errors.join(" | "),
        (row.warnings ?? []).join(" | ")
      ]
        .map(csvCell)
        .join(",")
    )
  ];
  const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "reporte-errores-carga-masiva.csv";
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function BulkUpload({ onProcessed }: { onProcessed: () => Promise<void> }) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<BulkPreviewResponse | null>(null);
  const [processResult, setProcessResult] = useState<BulkProcessResponse | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [processLoading, setProcessLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  function resetResults() {
    setPreview(null);
    setProcessResult(null);
    setError(null);
    setMessage(null);
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0] ?? null;
    setFile(selected);
    resetResults();
  }

  async function handleAnalyze(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file) {
      setError("Seleccione un archivo Excel (.xlsx o .xls).");
      return;
    }
    setPreviewLoading(true);
    setPreview(null);
    setProcessResult(null);
    setError(null);
    setMessage(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch("/api/diplomas/masivo?mode=preview", {
        method: "POST",
        body: formData
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        setError(readError(payload, "No se pudo analizar el archivo."));
        return;
      }
      setPreview(payload as BulkPreviewResponse);
    } catch {
      setError("No se pudo conectar con el servidor para analizar el archivo.");
    } finally {
      setPreviewLoading(false);
    }
  }

  async function handleProcess() {
    if (!file || !preview || preview.validRows === 0) return;
    setProcessLoading(true);
    setProcessResult(null);
    setError(null);
    setMessage(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch("/api/diplomas/masivo?mode=process", {
        method: "POST",
        body: formData
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        setError(readError(payload, "No se pudo procesar la carga masiva."));
        return;
      }
      const result = payload as BulkProcessResponse;
      setProcessResult(result);
      setMessage(
        `Carga completada: ${result.created}/${result.totalRows} diplomas generados. Fallidos: ${result.failed}.`
      );
      await onProcessed();
    } catch {
      setError("No se pudo conectar con el servidor para procesar el archivo.");
    } finally {
      setProcessLoading(false);
    }
  }

  const previewLimit = 60;
  const visibleRows = preview?.rows.slice(0, previewLimit) ?? [];
  const resultLimit = 60;
  const visibleResults = processResult?.results.slice(0, resultLimit) ?? [];

  return (
    <section className="card" id="carga-masiva">
      <div className="section-heading-row">
        <div>
          <h2>Carga masiva desde Excel</h2>
          <p className="muted" style={{ marginTop: "0.3rem" }}>
            Primero analizamos el archivo sin emitir nada; revise la vista previa y luego confirme la
            generación de los diplomas.
          </p>
        </div>
        <a className="button secondary" href="/templates/plantilla-diplomas.xlsx" download>
          Descargar plantilla Excel
        </a>
      </div>

      <div className="bulk-steps" aria-label="Pasos de la carga masiva">
        <span className={file ? "bulk-step done" : "bulk-step active"}>1. Descargar y completar plantilla</span>
        <span className={preview ? "bulk-step done" : "bulk-step"}>2. Analizar archivo</span>
        <span className={processResult ? "bulk-step done" : "bulk-step"}>3. Confirmar y generar</span>
      </div>

      <form className="row" style={{ marginTop: "0.8rem", alignItems: "center" }} onSubmit={handleAnalyze}>
        <input
          type="file"
          name="file"
          accept=".xlsx,.xls"
          onChange={handleFileChange}
          aria-label="Archivo Excel de carga masiva"
        />
        <button className="button primary" disabled={previewLoading || processLoading || !file} type="submit">
          {previewLoading ? "Analizando..." : "Analizar archivo"}
        </button>
        <a className="button secondary" href="/manual#carga-masiva">
          Guía de carga masiva
        </a>
      </form>

      <p className="muted" style={{ marginTop: "0.5rem", fontSize: "0.85rem" }}>
        Columnas obligatorias: DNI, nombres, apellido paterno, tipo de diploma, título o logro y fecha de
        emisión. La plantilla oficial ya incluye los encabezados correctos. Máximo 10 MB por archivo.
      </p>

      {error ? <p className="error-text" role="alert" style={{ marginTop: "0.6rem" }}>{error}</p> : null}
      {message ? <p className="success-text" role="status" style={{ marginTop: "0.6rem" }}>{message}</p> : null}

      {preview ? (
        <div className="bulk-preview" aria-label="Vista previa de carga masiva">
          <div className="summary-grid">
            <div className="summary-box">
              <span>Total de filas</span>
              <strong>{preview.totalRows}</strong>
            </div>
            <div className="summary-box ok">
              <span>Válidas para emitir</span>
              <strong>{preview.validRows}</strong>
            </div>
            <div className="summary-box danger">
              <span>Con errores</span>
              <strong>{preview.invalidRows}</strong>
            </div>
            <div className="summary-box warn">
              <span>Duplicadas</span>
              <strong>{preview.duplicateRows}</strong>
            </div>
          </div>

          <div className="row" style={{ marginTop: "0.8rem", alignItems: "center", justifyContent: "space-between" }}>
            <p className="muted" style={{ fontSize: "0.86rem" }}>
              Archivo: <strong>{preview.fileName}</strong>. Límite de filas por lote: {preview.maxRows}.
              {preview.invalidRows > 0
                ? " Las filas con errores no se emitirán; corrígelas o descargue el reporte."
                : " Todas las filas son válidas."}
            </p>
            <div className="row">
              {preview.invalidRows > 0 ? (
                <button
                  className="button secondary"
                  onClick={() => downloadErrorReport(preview)}
                  type="button"
                >
                  Descargar reporte de errores (CSV)
                </button>
              ) : null}
              <button
                className="button primary"
                disabled={preview.validRows === 0 || processLoading}
                onClick={() => void handleProcess()}
                type="button"
              >
                {processLoading
                  ? "Generando diplomas..."
                  : `Confirmar y generar ${preview.validRows} diploma${preview.validRows === 1 ? "" : "s"}`}
              </button>
            </div>
          </div>

          <div className="table-scroll" style={{ marginTop: "0.7rem" }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Fila</th>
                  <th>DNI</th>
                  <th>Código</th>
                  <th>Beneficiario</th>
                  <th>Tipo</th>
                  <th>Título o logro / Tema</th>
                  <th>Fecha emisión</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {visibleRows.map((row) => (
                  <tr key={row.rowNumber} className={row.valid ? "" : "row-invalid"}>
                    <td>{row.rowNumber}</td>
                    <td>{row.values.dni || "—"}</td>
                    <td>{row.values.codigoDiploma || "—"}</td>
                    <td>{fullName(row.values) || "—"}</td>
                    <td>{row.values.tipoDiploma || "—"}</td>
                    <td>
                      <div>{row.values.tituloLogro || "—"}</div>
                      {row.values.tema ? <div className="muted">{row.values.tema}</div> : null}
                    </td>
                    <td>{row.values.fechaEmision || "—"}</td>
                    <td>
                      {row.valid ? (
                        <div>
                          {row.warnings?.length ? (
                            <span className="badge warn">Válida con aviso</span>
                          ) : (
                            <span className="badge ok">Válida</span>
                          )}
                          {row.warnings?.length ? (
                            <ul className="row-warnings">
                              {row.warnings.map((rowWarning) => (
                                <li key={rowWarning}>{rowWarning}</li>
                              ))}
                            </ul>
                          ) : null}
                        </div>
                      ) : (
                        <div>
                          <span className="badge danger">Con error</span>
                          <ul className="row-errors">
                            {row.errors.map((rowError) => (
                              <li key={rowError}>{rowError}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {preview.rows.length > previewLimit ? (
            <p className="muted" style={{ marginTop: "0.4rem", fontSize: "0.82rem" }}>
              Mostrando las primeras {previewLimit} filas de {preview.rows.length}.
            </p>
          ) : null}
        </div>
      ) : null}

      {processResult ? (
        <div className="bulk-results" aria-label="Resultado de carga masiva">
          <h3 style={{ marginTop: "1rem" }}>Resultado de la generación</h3>
          <div className="table-scroll" style={{ marginTop: "0.5rem" }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Fila</th>
                  <th>Beneficiario</th>
                  <th>Resultado</th>
                  <th>Detalle</th>
                </tr>
              </thead>
              <tbody>
                {visibleResults.map((result) => (
                  <tr key={`${result.rowNumber}-${result.status}`}>
                    <td>{result.rowNumber}</td>
                    <td>{result.beneficiario || "—"}</td>
                    <td>
                      {result.status === "created" ? (
                        <span className="badge ok">Generado</span>
                      ) : (
                        <span className="badge danger">No generado</span>
                      )}
                    </td>
                    <td>{result.codigoDiploma ?? result.error ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {processResult.results.length > resultLimit ? (
            <p className="muted" style={{ marginTop: "0.4rem", fontSize: "0.82rem" }}>
              Mostrando los primeros {resultLimit} resultados de {processResult.results.length}.
            </p>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
