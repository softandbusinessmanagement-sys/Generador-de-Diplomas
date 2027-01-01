"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { BulkUpload } from "@/app/dashboard/bulk-upload";
import { DiplomaPreview } from "@/app/dashboard/diploma-preview";
import { DocxViewer } from "@/app/dashboard/docx-viewer";
import { EventConfigCard } from "@/app/dashboard/event-config-card";

type DiplomaItem = {
  id: string;
  codigoDiploma: string;
  codigoVerificacion: string;
  tipoDiploma: string;
  tituloLogro: string;
  carrera: string | null;
  modalidad: string | null;
  fechaEmision: string;
  estado: "generado" | "verificado" | "anulado";
  createdAt: string;
  hasPdf: boolean;
  hasDocx: boolean;
  beneficiarioDni: string | null;
  beneficiarioNombre: string;
};

type Stats = {
  total: number;
  generado: number;
  verificado: number;
  anulado: number;
};

type FormPreviewData = {
  tipoDiploma: string;
  codigoDiploma: string;
  nombres: string;
  apellidoPaterno: string;
  apellidoMaterno: string;
  rol: string;
  tema: string;
  tituloLogro: string;
  facultad: string;
  escuelaProfesional: string;
  fechaEmision: string;
  fechaEvento: string;
};

type DocumentPreviewState = {
  title: string;
  url?: string;
  data?: FormPreviewData;
  item?: DiplomaItem;
};

const EMPTY_STATS: Stats = {
  total: 0,
  generado: 0,
  verificado: 0,
  anulado: 0
};

const INITIAL_FORM_PREVIEW: FormPreviewData = {
  tipoDiploma: "CERTIFICADO",
  codigoDiploma: "",
  nombres: "",
  apellidoPaterno: "",
  apellidoMaterno: "",
  rol: "",
  tema: "",
  tituloLogro: "",
  facultad: "",
  escuelaProfesional: "",
  fechaEmision: "",
  fechaEvento: ""
};

function readMessage(payload: unknown, fallback: string) {
  if (!payload || typeof payload !== "object") {
    return fallback;
  }
  const maybeError = (payload as { error?: string; message?: string }).error;
  if (maybeError) {
    return maybeError;
  }
  const maybeMessage = (payload as { message?: string }).message;
  return maybeMessage ?? fallback;
}

function readDiplomaPayload(formData: FormData) {
  return {
    dni: String(formData.get("dni") ?? ""),
    codigoDiploma: String(formData.get("codigoDiploma") ?? ""),
    nombres: String(formData.get("nombres") ?? ""),
    apellidoPaterno: String(formData.get("apellidoPaterno") ?? ""),
    apellidoMaterno: String(formData.get("apellidoMaterno") ?? ""),
    correo: String(formData.get("correo") ?? ""),
    telefono: String(formData.get("telefono") ?? ""),
    tipoDiploma: String(formData.get("tipoDiploma") ?? ""),
    rol: String(formData.get("rol") ?? ""),
    categoria: String(formData.get("categoria") ?? ""),
    tituloLogro: String(formData.get("tituloLogro") ?? ""),
    descripcion: String(formData.get("descripcion") ?? ""),
    facultad: String(formData.get("facultad") ?? ""),
    escuelaProfesional: String(formData.get("escuelaProfesional") ?? ""),
    carrera: String(formData.get("carrera") ?? ""),
    modalidad: String(formData.get("modalidad") ?? ""),
    tema: String(formData.get("tema") ?? ""),
    fechaEmision: String(formData.get("fechaEmision") ?? ""),
    fechaEvento: String(formData.get("fechaEvento") ?? ""),
    numeroResolucion: String(formData.get("numeroResolucion") ?? ""),
    observaciones: String(formData.get("observaciones") ?? "")
  };
}

export function DashboardClient() {
  const formRef = useRef<HTMLFormElement>(null);
  const [items, setItems] = useState<DiplomaItem[]>([]);
  const [stats, setStats] = useState<Stats>(EMPTY_STATS);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [formPreview, setFormPreview] = useState<FormPreviewData>(INITIAL_FORM_PREVIEW);
  const [documentPreview, setDocumentPreview] = useState<DocumentPreviewState | null>(null);
  const [configVersion, setConfigVersion] = useState(0);

  const refreshAll = useCallback(async () => {
    setError(null);
    const params = new URLSearchParams({ page: String(page) });
    if (search.trim()) params.set("q", search.trim());
    const [itemsRes, statsRes] = await Promise.all([
      fetch(`/api/diplomas?${params.toString()}`),
      fetch("/api/stats")
    ]);
    const itemsPayload = await itemsRes.json().catch(() => null);
    const statsPayload = await statsRes.json().catch(() => null);

    if (!itemsRes.ok) {
      setError(readMessage(itemsPayload, "No se pudo cargar la lista de diplomas."));
      return;
    }

    if (!statsRes.ok) {
      setError(readMessage(statsPayload, "No se pudo cargar estadísticas."));
      return;
    }

    setItems((itemsPayload?.items as DiplomaItem[]) ?? []);
    setTotal(Number(itemsPayload?.total ?? 0));
    setStats((statsPayload as Stats) ?? EMPTY_STATS);
  }, [page, search]);

  useEffect(() => {
    const timer = window.setTimeout(() => void refreshAll(), 250);
    return () => window.clearTimeout(timer);
  }, [refreshAll]);

  const totalPages = Math.max(1, Math.ceil(total / 25));

  function handleFormInput(event: FormEvent<HTMLFormElement>) {
    const formData = new FormData(event.currentTarget);
    setFormPreview({
      tipoDiploma: String(formData.get("tipoDiploma") ?? ""),
      codigoDiploma: String(formData.get("codigoDiploma") ?? ""),
      nombres: String(formData.get("nombres") ?? ""),
      apellidoPaterno: String(formData.get("apellidoPaterno") ?? ""),
      apellidoMaterno: String(formData.get("apellidoMaterno") ?? ""),
      rol: String(formData.get("rol") ?? ""),
      tema: String(formData.get("tema") ?? ""),
      tituloLogro: String(formData.get("tituloLogro") ?? ""),
      facultad: String(formData.get("facultad") ?? ""),
      escuelaProfesional: String(formData.get("escuelaProfesional") ?? ""),
      fechaEmision: String(formData.get("fechaEmision") ?? ""),
      fechaEvento: String(formData.get("fechaEvento") ?? "")
    });
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setLoading(true);
    setError(null);
    setFeedback(null);
    const formData = new FormData(form);
    const payload = readDiplomaPayload(formData);

    const response = await fetch("/api/diplomas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await response.json().catch(() => null);

    if (!response.ok) {
      setError(readMessage(data, "No se pudo registrar el diploma."));
      setLoading(false);
      return;
    }

    setFeedback(readMessage(data, "Diploma registrado correctamente."));
    form.reset();
    setFormPreview(INITIAL_FORM_PREVIEW);
    setLoading(false);
    await refreshAll();
  }

  function handleOpenFormPreview() {
    setDocumentPreview({
      title: "Vista previa del documento a emitir",
      data: formPreview
    });
  }

  function closeDocumentPreview() {
    setDocumentPreview(null);
  }

  function handleOpenSavedPreview(item: DiplomaItem) {
    setDocumentPreview({
      title: `Vista previa del diploma ${item.codigoDiploma}`,
      url: `/api/diplomas/${item.id}/docx`,
      item
    });
  }

  async function handleCancel(id: string) {
    const confirmed = window.confirm("¿Seguro que desea anular este diploma?");
    if (!confirmed) {
      return;
    }

    setError(null);
    const response = await fetch(`/api/diplomas/${id}`, { method: "DELETE" });
    const data = await response.json().catch(() => null);

    if (!response.ok) {
      setError(readMessage(data, "No se pudo anular el diploma."));
      return;
    }

    setFeedback(readMessage(data, "Diploma anulado correctamente."));
    await refreshAll();
  }

  function handleDownloadDocx(item: DiplomaItem) {
    window.open(`/api/diplomas/${item.id}/docx`, "_blank", "noopener,noreferrer");
  }

  function handleDownloadPdf(item: DiplomaItem) {
    window.open(`/api/diplomas/${item.id}/pdf`, "_blank", "noopener,noreferrer");
  }

  return (
    <section className="grid" style={{ gap: "1rem" }}>
      <div className="row" style={{ justifyContent: "space-between", alignItems: "center" }}>
        <div className="row">
          <button className="button secondary" onClick={() => void refreshAll()} type="button">
            Actualizar datos
          </button>
        </div>
        <a className="button secondary" href="/manual">
          Manual de uso
        </a>
      </div>

      <section className="card grid grid-2">
        <div>
          <p className="muted">Total diplomas</p>
          <h2>{stats.total}</h2>
        </div>
        <div>
          <p className="muted">Estados</p>
          <div className="row">
            <span className="badge ok">Generados: {stats.generado}</span>
            <span className="badge warn">Verificados: {stats.verificado}</span>
            <span className="badge danger">Anulados: {stats.anulado}</span>
          </div>
        </div>
      </section>

      <EventConfigCard onSaved={() => setConfigVersion((value) => value + 1)} />

      <section className="card">
        <h2>Registrar diploma individual</h2>
        <p className="muted" style={{ marginTop: "0.3rem" }}>
          Complete los datos y revise la vista previa en tiempo real antes de emitir el documento.
        </p>
        <div className="form-preview-layout" style={{ marginTop: "0.9rem" }}>
          <form
            ref={formRef}
            className="grid"
            onSubmit={handleCreate}
            onInput={handleFormInput}
            aria-label="Formulario de registro individual"
          >
            <div className="grid grid-2">
              <div>
                <label htmlFor="dni">DNI *</label>
                <input id="dni" name="dni" required maxLength={8} inputMode="numeric" pattern="[0-9]{8}" />
              </div>
              <div>
                <label htmlFor="tipoDiploma">Tipo de documento *</label>
                <input
                  id="tipoDiploma"
                  name="tipoDiploma"
                  required
                  defaultValue={INITIAL_FORM_PREVIEW.tipoDiploma}
                  list="tipos-documento"
                />
                <datalist id="tipos-documento">
                  <option value="CERTIFICADO" />
                  <option value="DIPLOMA" />
                  <option value="RECONOCIMIENTO" />
                  <option value="CONSTANCIA" />
                  <option value="TITULO" />
                  <option value="TITULACION" />
                </datalist>
              </div>
              <div>
                <label htmlFor="codigoDiploma">Código de diploma (opcional)</label>
                <input id="codigoDiploma" name="codigoDiploma" placeholder="Se genera automáticamente si se deja vacío" maxLength={50} />
              </div>
              <div>
                <label htmlFor="rol">Rol o participación</label>
                <input id="rol" name="rol" placeholder="Ponente, participante, organizador…" />
              </div>
              <div>
                <label htmlFor="nombres">Nombres *</label>
                <input id="nombres" name="nombres" required />
              </div>
              <div>
                <label htmlFor="apellidoPaterno">Apellido paterno *</label>
                <input id="apellidoPaterno" name="apellidoPaterno" required />
              </div>
              <div>
                <label htmlFor="apellidoMaterno">Apellido materno</label>
                <input id="apellidoMaterno" name="apellidoMaterno" />
              </div>
              <div>
                <label htmlFor="fechaEmision">Fecha de emisión *</label>
                <input id="fechaEmision" name="fechaEmision" type="date" required />
              </div>
              <div>
                <label htmlFor="fechaEvento">Fecha de evento</label>
                <input id="fechaEvento" name="fechaEvento" type="date" />
              </div>
              <div>
                <label htmlFor="facultad">Facultad</label>
                <input id="facultad" name="facultad" />
              </div>
              <div>
                <label htmlFor="escuelaProfesional">Escuela profesional</label>
                <input id="escuelaProfesional" name="escuelaProfesional" />
              </div>
              <div>
                <label htmlFor="carrera">Carrera</label>
                <input id="carrera" name="carrera" />
              </div>
              <div>
                <label htmlFor="modalidad">Modalidad</label>
                <input id="modalidad" name="modalidad" placeholder="Presencial, Virtual…" />
              </div>
              <div>
                <label htmlFor="categoria">Categoría</label>
                <input id="categoria" name="categoria" />
              </div>
              <div>
                <label htmlFor="numeroResolucion">Número resolución</label>
                <input id="numeroResolucion" name="numeroResolucion" />
              </div>
              <div>
                <label htmlFor="correo">Correo</label>
                <input id="correo" name="correo" type="email" />
              </div>
              <div>
                <label htmlFor="telefono">Teléfono</label>
                <input id="telefono" name="telefono" />
              </div>
            </div>
            <div>
              <label htmlFor="tema">Tema / evento</label>
              <input id="tema" name="tema" placeholder="Tema que aparecerá en el diploma" />
            </div>
            <div>
              <label htmlFor="tituloLogro">Título o logro *</label>
              <input id="tituloLogro" name="tituloLogro" required />
            </div>
            <div>
              <label htmlFor="descripcion">Descripción</label>
              <textarea id="descripcion" name="descripcion" />
            </div>
            <div>
              <label htmlFor="observaciones">Observaciones</label>
              <textarea id="observaciones" name="observaciones" />
            </div>
            <div className="row">
              <button className="button primary" disabled={loading} type="submit">
                {loading ? "Registrando..." : "Registrar diploma"}
              </button>
              <button
                className="button secondary"
                disabled={loading}
                onClick={handleOpenFormPreview}
                type="button"
              >
                Ampliar vista previa
              </button>
            </div>
          </form>
          <aside className="preview-panel" aria-label="Vista previa en vivo">
            <DiplomaPreview data={formPreview} refreshKey={configVersion} />
          </aside>
        </div>
      </section>

      <BulkUpload onProcessed={refreshAll} />

      <section className="card">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <h2>Listado de diplomas</h2>
          <input
            aria-label="Buscar diplomas"
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Buscar por DNI, código o nombre"
            style={{ maxWidth: 340 }}
            value={search}
          />
        </div>
        <div className="table-scroll" style={{ marginTop: "0.7rem" }}>
          <table className="table">
            <thead>
              <tr>
                <th>Beneficiario</th>
                <th>Código</th>
                <th>Tipo</th>
                <th>Fecha</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="muted">
                    Sin registros.
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.beneficiarioNombre}</strong>
                      <div className="muted">{item.beneficiarioDni || "Sin DNI"}</div>
                    </td>
                    <td>
                      <div>{item.codigoDiploma}</div>
                      <div className="muted">{item.codigoVerificacion}</div>
                    </td>
                    <td>
                      <div>{item.tipoDiploma}</div>
                      <div className="muted">{item.carrera ?? "—"}</div>
                    </td>
                    <td>{item.fechaEmision}</td>
                    <td>
                      <span
                        className={`badge ${
                          item.estado === "anulado" ? "danger" : item.estado === "verificado" ? "warn" : "ok"
                        }`}
                      >
                        {item.estado}
                      </span>
                    </td>
                    <td>
                      <div className="row">
                        <button
                          className="button secondary"
                          disabled={!item.hasPdf}
                          onClick={() => handleOpenSavedPreview(item)}
                          type="button"
                        >
                          Vista previa
                        </button>
                        <button
                          className="button secondary"
                          disabled={!item.hasDocx}
                          onClick={() => handleDownloadDocx(item)}
                          type="button"
                        >
                          DOCX
                        </button>
                        <button
                          className="button secondary"
                          disabled={!item.hasPdf}
                          onClick={() => handleDownloadPdf(item)}
                          type="button"
                        >
                          PDF
                        </button>
                        <button className="button danger" onClick={() => void handleCancel(item.id)} type="button">
                          Anular
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="row" style={{ justifyContent: "space-between", marginTop: "0.8rem" }}>
          <span className="muted">{total} resultados · Página {page} de {totalPages}</span>
          <div className="row">
            <button className="button secondary" disabled={page <= 1} onClick={() => setPage((value) => value - 1)} type="button">Anterior</button>
            <button className="button secondary" disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)} type="button">Siguiente</button>
          </div>
        </div>
      </section>

      {feedback ? <p className="success-text">{feedback}</p> : null}
      {error ? <p className="error-text">{error}</p> : null}

      {documentPreview ? (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={documentPreview.title}
          onClick={closeDocumentPreview}
        >
          <div className="modal-card modal-card-wide" onClick={(event) => event.stopPropagation()}>
            <div className="modal-header">
              <div>
                <p className="eyebrow">Vista previa · plantilla institucional</p>
                <h2>{documentPreview.title}</h2>
              </div>
              <button className="button secondary" onClick={closeDocumentPreview} type="button">
                Cerrar
              </button>
            </div>
            {documentPreview.url ? (
              <DocxViewer url={documentPreview.url} className="docx-viewer-modal" />
            ) : (
              <DocxViewer
                data={documentPreview.data as Record<string, unknown> | undefined}
                debounceMs={0}
                className="docx-viewer-modal"
              />
            )}
            <div className="row" style={{ justifyContent: "flex-end", marginTop: "0.75rem" }}>
              {documentPreview.item ? (
                <>
                  <button
                    className="button secondary"
                    onClick={() => handleDownloadDocx(documentPreview.item as DiplomaItem)}
                    type="button"
                  >
                    Descargar DOCX
                  </button>
                  <button
                    className="button primary"
                    onClick={() => handleDownloadPdf(documentPreview.item as DiplomaItem)}
                    type="button"
                  >
                    Descargar PDF
                  </button>
                </>
              ) : (
                <p className="muted" style={{ fontSize: "0.84rem" }}>
                  Los campos vacíos muestran valores de ejemplo; al registrar se asignan los códigos definitivos y el QR de
                  verificación.
                </p>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
