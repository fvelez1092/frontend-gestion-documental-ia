import { useEffect, useState } from "react";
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
  const [pdf, setPdf] = useState<Blob | null>(null);
  const [error, setError] = useState("");
  const [numPages, setNumPages] = useState(0);
  const [page, setPage] = useState(Math.max(1, Number(params.get("page")) || 1));
  const [scale, setScale] = useState(1.05);

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!name) { setError("No se indicó el documento que se debe abrir."); return; }
      try {
        const response = await api.get<Blob>("/document/view", { params: { name }, responseType: "blob" });
        if (active) setPdf(response.data);
      } catch (reason) {
        if (active) setError(getApiError(reason, "No se pudo abrir el documento."));
      }
    };
    void load();
    return () => { active = false; };
  }, [name]);

  const download = () => {
    if (!pdf) return;
    const url = URL.createObjectURL(pdf);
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
      {error ? <div className="viewer-message alert alert-error">{error}</div> : !pdf ? <div className="viewer-message"><LoaderCircle className="spin" /><p>Cargando PDF protegido…</p></div> : <div className="pdf-canvas"><Document file={pdf} onLoadSuccess={({ numPages: count }) => { setNumPages(count); setPage((value) => Math.min(value, count)); }} onLoadError={() => setError("El archivo no pudo ser interpretado como PDF.")}><Page pageNumber={page} scale={scale} renderTextLayer renderAnnotationLayer /></Document></div>}
    </div>
  );
}
