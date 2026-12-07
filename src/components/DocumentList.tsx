import { useEffect, useMemo, useState } from "react";
import { Eye, FileText, LoaderCircle, RefreshCw, Search, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api, getApiError } from "../services/api";
import type { ApiSuccess, DocumentItem, DocumentListData } from "../types/api";

type Props = { refreshKey: number; onDocumentsChanged: () => void };

export const DocumentList = ({ refreshKey, onDocumentsChanged }: Props) => {
  const { session } = useAuth();
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState<string | null>(null);
  const perPage = 10;

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const response = await api.get<ApiSuccess<DocumentListData>>("/document/", { params: { page, per_page: perPage } });
        if (!active) return;
        setDocuments([...(response.data.data.documents || [])].sort((a, b) => {
          const dateA = getModifiedTime(a.modified_at);
          const dateB = getModifiedTime(b.modified_at);
          if (dateA == null && dateB == null) return a.filename.localeCompare(b.filename, "es");
          if (dateA == null) return 1;
          if (dateB == null) return -1;
          return dateB - dateA || a.filename.localeCompare(b.filename, "es");
        }));
        setTotal(response.data.data.total);
      } catch (reason) {
        if (active) setError(getApiError(reason, "No se pudieron cargar los documentos."));
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => { active = false; };
  }, [page, refreshKey]);

  const filtered = useMemo(
    () => documents.filter((document) => document.filename.toLowerCase().includes(query.toLowerCase())),
    [documents, query],
  );
  const totalPages = Math.max(1, Math.ceil(total / perPage));

  const remove = async (filename: string) => {
    if (!window.confirm(`¿Eliminar definitivamente “${filename}” y sus vectores indexados?`)) return;
    setDeleting(filename);
    setError("");
    try {
      await api.delete(`/document/${encodeURIComponent(filename)}`);
      if (documents.length === 1 && page > 1) setPage((current) => current - 1);
      else onDocumentsChanged();
    } catch (reason) {
      setError(getApiError(reason, "No se pudo eliminar el documento."));
    } finally {
      setDeleting(null);
    }
  };

  const formatDate = (value?: number | string) => {
    const timestamp = getModifiedTime(value);
    if (timestamp == null) return "Sin fecha";
    const date = new Date(timestamp);
    return Number.isNaN(date.getTime()) ? "Sin fecha" : new Intl.DateTimeFormat("es-EC", { dateStyle: "medium", timeStyle: "short" }).format(date);
  };

  return (
    <section className="panel">
      <div className="panel-toolbar">
        <div className="search-box"><Search size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar en esta página…" /></div>
        <button className="icon-button" onClick={onDocumentsChanged} title="Actualizar"><RefreshCw size={18} /></button>
      </div>
      {error && <div className="alert alert-error">{error}</div>}
      {loading ? (
        <div className="empty-state"><LoaderCircle className="spin" /><p>Cargando documentos…</p></div>
      ) : filtered.length === 0 ? (
        <div className="empty-state"><FileText size={35} /><h3>{query ? "No hay coincidencias" : "No hay documentos"}</h3><p>{query ? "Prueba con otro nombre." : "Los documentos cargados aparecerán aquí."}</p></div>
      ) : (
        <div className="document-table-wrap">
          <table className="document-table">
            <thead><tr><th>Documento</th><th>Última modificación</th><th className="actions-heading">Acciones</th></tr></thead>
            <tbody>{filtered.map((document) => (
              <tr key={document.filename}>
                <td><div className="file-cell"><span className="file-icon"><FileText size={20} /></span><span>{document.filename}</span></div></td>
                <td>{formatDate(document.modified_at)}</td>
                <td><div className="row-actions">
                  <Link className="secondary-button compact" to={`/viewer?name=${encodeURIComponent(document.filename)}`}><Eye size={17} /> Ver</Link>
                  {session?.role === "admin" && <button className="danger-button compact" disabled={deleting === document.filename} onClick={() => void remove(document.filename)}>{deleting === document.filename ? <LoaderCircle size={17} className="spin" /> : <Trash2 size={17} />} Eliminar</button>}
                </div></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
      <footer className="pagination">
        <span>{total} documento{total === 1 ? "" : "s"}</span>
        <div><button className="secondary-button compact" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>Anterior</button><span>Página {page} de {totalPages}</span><button className="secondary-button compact" disabled={page >= totalPages} onClick={() => setPage((current) => current + 1)}>Siguiente</button></div>
      </footer>
    </section>
  );
};

const getModifiedTime = (value?: number | string): number | null => {
  if (value == null || value === "") return null;
  const numeric = Number(value);
  const timestamp = Number.isFinite(numeric) ? (numeric < 1e12 ? numeric * 1000 : numeric) : new Date(value).getTime();
  return Number.isFinite(timestamp) ? timestamp : null;
};
