import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { CheckCircle2, FileText, LoaderCircle, UploadCloud, X } from "lucide-react";
import { api, getApiError } from "../services/api";

const MAX_FILE_SIZE = 20 * 1024 * 1024;

export const UploadButton = ({ onUploadSuccess }: { onUploadSuccess: () => void }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const selectFile = (candidate?: File) => {
    setMessage(null);
    if (!candidate) return;
    if (candidate.type !== "application/pdf" && !candidate.name.toLowerCase().endsWith(".pdf")) {
      setMessage({ type: "error", text: "Solo se aceptan archivos PDF." });
      return;
    }
    if (candidate.size > MAX_FILE_SIZE) {
      setMessage({ type: "error", text: "El archivo supera el límite de 20 MB configurado en el servidor." });
      return;
    }
    setFile(candidate);
  };

  const change = (event: ChangeEvent<HTMLInputElement>) => selectFile(event.target.files?.[0]);
  const drop = (event: DragEvent) => {
    event.preventDefault();
    setDragging(false);
    selectFile(event.dataTransfer.files?.[0]);
  };

  const upload = async () => {
    if (!file) return;
    const body = new FormData();
    body.append("file", file);
    setUploading(true);
    setProgress(0);
    setMessage(null);
    try {
      await api.post("/document/", body, {
        onUploadProgress: (event) => event.total && setProgress(Math.round((event.loaded * 100) / event.total)),
      });
      setMessage({ type: "success", text: "Documento cargado e indexado correctamente." });
      setFile(null);
      if (inputRef.current) inputRef.current.value = "";
      onUploadSuccess();
    } catch (reason) {
      setMessage({ type: "error", text: getApiError(reason, "No se pudo cargar el documento.") });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="upload-card">
      <input ref={inputRef} type="file" accept="application/pdf,.pdf" hidden onChange={change} />
      <button type="button" className={`drop-zone ${dragging ? "dragging" : ""}`} onClick={() => inputRef.current?.click()} onDragOver={(event) => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={drop}>
        <span className="upload-icon"><UploadCloud size={30} /></span><strong>Selecciona o arrastra un archivo PDF</strong><small>Tamaño máximo: 20 MB</small>
      </button>
      {file && <div className="selected-file"><FileText size={23} /><div><strong>{file.name}</strong><small>{(file.size / 1024 / 1024).toFixed(2)} MB</small></div><button onClick={() => setFile(null)} aria-label="Quitar archivo"><X size={19} /></button></div>}
      {uploading && <div className="progress-block"><div><span style={{ width: `${progress}%` }} /></div><small>{progress}% enviado</small></div>}
      {message && <div className={`alert alert-${message.type}`}>{message.type === "success" && <CheckCircle2 size={18} />}{message.text}</div>}
      <button className="primary-button upload-submit" disabled={!file || uploading} onClick={() => void upload()}>{uploading ? <LoaderCircle className="spin" size={18} /> : <UploadCloud size={18} />}{uploading ? "Procesando e indexando…" : "Subir e indexar documento"}</button>
    </div>
  );
};
