import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Download, LoaderCircle, Minus, Plus } from "lucide-react";
import { Document, Page, pdfjs } from "react-pdf";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";
import { Link, useSearchParams } from "react-router-dom";
import { api, getApiError } from "../services/api";

pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();

export default function DocumentViewerPage() {
  const [params] = useSearchParams();
  const name = params.get("name") || "";
  const [pdf, setPdf] = useState<Uint8Array | null>(null);
  const [error, setError] = useState("");
  const [numPages, setNumPages] = useState(0);
  const [page, setPage] = useState(Math.max(1, Number(params.get("page")) || 1));
  const [scale, setScale] = useState(1.05);

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      if (!name) { setError("No se indicó el documento que se debe abrir."); return; }
      setPdf(null);
      setError("");
      try {
        const requestId = globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`;
        const response = await api.get<ArrayBuffer>("/document/view", {
          params: { name, request_id: requestId },
          responseType: "arraybuffer",
          signal: controller.signal,
          headers: { "Cache-Control": "no-cache" },
        });
        const bytes = new Uint8Array(response.data);
        const signature = new TextDecoder().decode(bytes.slice(0, 5));
        if (!signature.startsWith("%PDF-")) {
          throw new Error("La respuesta del servidor no contiene un PDF válido.");
        }
        setPdf(bytes);
      } catch (reason) {
        if (!controller.signal.aborted) setError(getApiError(reason, "No se pudo abrir el documento."));
      }
    };
    void load();
    return () => controller.abort();
  }, [name]);

  const pdfSource = useMemo(() => pdf ? { data: pdf } : null, [pdf]);

  const download = () => {
    if (!pdf) return;
    const url = URL.createObjectURL(new Blob([pdf.slice().buffer], { type: "application/pdf" }));
    const link = window.document.createElement("a");
    link.href = url; link.download = name; link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="viewer-shell">
      <header className="viewer-toolbar">
        <div><Link to="/">← Volver</Link><strong>{name || "Documento"}</strong></div>
        <div className="viewer-controls">
          <button onClick={() => setScale((value) => Math.max(.5, value - .1))} title="Alejar"><Minus size={17} /></button><span>{Math.round(scale * 100)}%</span><button onClick={() => setScale((value) => Math.min(2, value + .1))} title="Acercar"><Plus size={17} /></button>
          <i />
          <button disabled={page <= 1} onClick={() => setPage((value) => value - 1)}><ChevronLeft size={17} /></button><span>{page} / {numPages || "—"}</span><button disabled={!numPages || page >= numPages} onClick={() => setPage((value) => value + 1)}><ChevronRight size={17} /></button>
          <button disabled={!pdf} onClick={download} title="Descargar"><Download size={18} /></button>
        </div>
      </header>
      {error ? <div className="viewer-message alert alert-error">{error}</div> : !pdfSource ? <div className="viewer-message"><LoaderCircle className="spin" /><p>Cargando PDF protegido…</p></div> : <div className="pdf-canvas"><Document file={pdfSource} onLoadSuccess={({ numPages: count }) => { setNumPages(count); setPage((value) => Math.min(value, count)); }} onLoadError={() => setError("El archivo no pudo ser interpretado como PDF.")}><Page pageNumber={page} scale={scale} renderTextLayer renderAnnotationLayer /></Document></div>}
    </div>
  );
}
