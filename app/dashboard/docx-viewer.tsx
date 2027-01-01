"use client";

import { useEffect, useRef, useState } from "react";

type DocxViewerProps = {
  data?: Record<string, unknown>;
  url?: string;
  debounceMs?: number;
  fitWidth?: boolean;
  className?: string;
  refreshKey?: string | number;
};

/**
 * Renderiza un DOCX real en el navegador con docx-preview.
 * - Si recibe `data`, pide la vista previa a /api/diplomas/preview/docx.
 * - Si recibe `url`, descarga y muestra ese DOCX (por ejemplo uno ya emitido).
 */
export function DocxViewer({ data, url, debounceMs = 350, fitWidth = false, className, refreshKey }: DocxViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState<string | null>(null);
  const payloadKey = data ? JSON.stringify(data) : "";

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    const run = async () => {
      try {
        setStatus("loading");
        setError(null);

        const response = url
          ? await fetch(url, { signal: controller.signal, cache: "no-store" })
          : await fetch("/api/diplomas/preview/docx", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: payloadKey,
              signal: controller.signal
            });

        if (!response.ok) {
          const payload = await response.json().catch(() => null);
          const serverError = (payload as { error?: string } | null)?.error;
          throw new Error(serverError || "No se pudo cargar la vista previa del documento.");
        }

        const buffer = await response.arrayBuffer();
        if (cancelled) return;

        const container = containerRef.current;
        if (!container) return;

        const docx = await import("docx-preview");
        container.replaceChildren();
        await docx.renderAsync(buffer, container, undefined, {
          className: "docx-preview",
          inWrapper: true,
          ignoreWidth: false,
          ignoreHeight: false,
          breakPages: true,
          renderHeaders: true,
          renderFooters: true,
          renderFootnotes: true,
          renderEndnotes: true
        });

        if (fitWidth && !cancelled) {
          const wrapper = container.querySelector<HTMLElement>(".docx-preview-wrapper");
          const firstPage = wrapper?.querySelector<HTMLElement>("section.docx-preview");
          if (wrapper && firstPage) {
            const pageWidth = Math.max(firstPage.scrollWidth, firstPage.offsetWidth);
            const availableWidth = container.clientWidth;
            if (pageWidth > 0 && availableWidth > 0 && pageWidth > availableWidth) {
              wrapper.style.zoom = String(availableWidth / pageWidth);
            }
          }
        }

        if (!cancelled) setStatus("ready");
      } catch (err) {
        if (cancelled || (err instanceof Error && err.name === "AbortError")) return;
        setError(err instanceof Error ? err.message : "No se pudo renderizar la vista previa.");
        setStatus("error");
      }
    };

    const timer = window.setTimeout(() => void run(), url ? 0 : debounceMs);
    return () => {
      cancelled = true;
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [payloadKey, url, debounceMs, fitWidth, refreshKey]);

  return (
    <div className={`docx-viewer ${className ?? ""}`} aria-busy={status === "loading"}>
      {status === "loading" ? <p className="docx-viewer-status">Cargando vista previa…</p> : null}
      {status === "error" ? <p className="error-text">{error}</p> : null}
      <div ref={containerRef} className="docx-viewer-content" />
    </div>
  );
}
