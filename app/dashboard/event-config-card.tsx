"use client";

import { FormEvent, useEffect, useState } from "react";

type EventConfig = {
  institucion: string;
  facultad: string;
  programa: string;
  evento: string;
  fechaEvento: string;
  fechaEmision: string;
  ciudad: string;
  firmanteNombre: string;
  firmanteCargo: string;
  firmanteOrganizacion: string;
  fechaFirma: string;
  tipoDocumento: string;
};

const DEFAULT_FORM: EventConfig = {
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

function readError(payload: unknown, fallback: string) {
  if (payload && typeof payload === "object" && "error" in payload) {
    const error = (payload as { error?: unknown }).error;
    if (typeof error === "string" && error.trim()) return error;
  }
  return fallback;
}

export function EventConfigCard({ onSaved }: { onSaved?: (config: EventConfig) => void }) {
  const [config, setConfig] = useState<EventConfig>(DEFAULT_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/configuracion")
      .then(async (response) => {
        const payload = await response.json().catch(() => null);
        if (!response.ok) throw new Error(readError(payload, "No se pudo cargar la configuración."));
        return payload as Partial<EventConfig>;
      })
      .then((payload) => {
        if (active) setConfig({ ...DEFAULT_FORM, ...payload });
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "No se pudo cargar la configuración.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function update<K extends keyof EventConfig>(key: K, value: EventConfig[K]) {
    setConfig((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      const response = await fetch("/api/configuracion", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config)
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        setError(readError(payload, "No se pudo guardar la configuración del evento."));
        return;
      }
      setConfig({ ...DEFAULT_FORM, ...(payload as Partial<EventConfig>) });
      setMessage("Configuración del evento guardada. La vista previa y las nuevas emisiones ya la usan.");
      onSaved?.(payload as EventConfig);
    } catch {
      setError("No se pudo conectar con el servidor para guardar la configuración.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="card" id="configuracion-evento">
      <div className="section-heading-row">
        <div>
          <h2>Configuración del evento e institución</h2>
          <p className="muted" style={{ marginTop: "0.3rem" }}>
            Datos que se repiten en todos los diplomas de un evento. Se usan por defecto en la vista previa y en
            las emisiones cuando el formulario o el Excel no traen esos campos.
          </p>
        </div>
      </div>

      <form className="grid" onSubmit={handleSubmit} style={{ marginTop: "0.8rem" }}>
        <div className="grid grid-2">
          <div>
            <label htmlFor="cfg-evento">Evento</label>
            <input
              id="cfg-evento"
              value={config.evento}
              onChange={(e) => update("evento", e.target.value)}
              placeholder="FESTIHACK | DEVFEST - HUANCAYO 2025"
              maxLength={255}
            />
          </div>
          <div>
            <label htmlFor="cfg-tipo">Tipo de documento por defecto</label>
            <input
              id="cfg-tipo"
              value={config.tipoDocumento}
              onChange={(e) => update("tipoDocumento", e.target.value)}
              list="cfg-tipos-documento"
              required
            />
            <datalist id="cfg-tipos-documento">
              <option value="CERTIFICADO" />
              <option value="DIPLOMA" />
              <option value="RECONOCIMIENTO" />
              <option value="CONSTANCIA" />
            </datalist>
          </div>
          <div>
            <label htmlFor="cfg-fecha-evento">Fecha del evento</label>
            <input
              id="cfg-fecha-evento"
              type="date"
              value={config.fechaEvento}
              onChange={(e) => update("fechaEvento", e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="cfg-fecha-emision">Fecha del diploma / emisión</label>
            <input
              id="cfg-fecha-emision"
              type="date"
              value={config.fechaEmision}
              onChange={(e) => update("fechaEmision", e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="cfg-institucion">Institución</label>
            <input
              id="cfg-institucion"
              value={config.institucion}
              onChange={(e) => update("institucion", e.target.value)}
              required
            />
          </div>
          <div>
            <label htmlFor="cfg-ciudad">Ciudad</label>
            <input
              id="cfg-ciudad"
              value={config.ciudad}
              onChange={(e) => update("ciudad", e.target.value)}
              required
            />
          </div>
          <div>
            <label htmlFor="cfg-facultad">Facultad</label>
            <input
              id="cfg-facultad"
              value={config.facultad}
              onChange={(e) => update("facultad", e.target.value)}
              required
            />
          </div>
          <div>
            <label htmlFor="cfg-programa">Programa académico / Escuela profesional</label>
            <input
              id="cfg-programa"
              value={config.programa}
              onChange={(e) => update("programa", e.target.value)}
              required
            />
          </div>
          <div>
            <label htmlFor="cfg-firmante">Firmante (nombre)</label>
            <input
              id="cfg-firmante"
              value={config.firmanteNombre}
              onChange={(e) => update("firmanteNombre", e.target.value)}
              placeholder="FELIPE NESTOR GUTARRA MEZA"
            />
          </div>
          <div>
            <label htmlFor="cfg-cargo-firmante">Cargo del firmante</label>
            <input
              id="cfg-cargo-firmante"
              value={config.firmanteCargo}
              onChange={(e) => update("firmanteCargo", e.target.value)}
              placeholder="DECANO FACULTAD DE INGENIERIA"
            />
          </div>
          <div>
            <label htmlFor="cfg-firmante-org">Organización del firmante</label>
            <input
              id="cfg-firmante-org"
              value={config.firmanteOrganizacion}
              onChange={(e) => update("firmanteOrganizacion", e.target.value)}
              placeholder="UNIVERSIDAD CONTINENTAL SOCIEDAD ANONIMA CERRADA"
            />
          </div>
          <div>
            <label htmlFor="cfg-fecha-firma">Fecha de firma digital</label>
            <input
              id="cfg-fecha-firma"
              type="date"
              value={config.fechaFirma}
              onChange={(e) => update("fechaFirma", e.target.value)}
            />
          </div>
        </div>
        <div className="row" style={{ alignItems: "center" }}>
          <button className="button primary" disabled={loading || saving} type="submit">
            {saving ? "Guardando..." : "Guardar configuración"}
          </button>
          {loading ? <span className="muted">Cargando configuración...</span> : null}
          {message ? <span className="success-text">{message}</span> : null}
          {error ? <span className="error-text">{error}</span> : null}
        </div>
      </form>
    </section>
  );
}
