import { useCallback, useEffect, useState } from "react";
import { Database, FileStack, HardDrive, LoaderCircle, RefreshCw } from "lucide-react";
import { DocumentList } from "../components/DocumentList";
import { useAuth } from "../context/AuthContext";
import { api, getApiError } from "../services/api";
import type { ApiSuccess, DocumentStats } from "../types/api";

export const Home = () => {
  const { session } = useAuth();
  const [refreshKey, setRefreshKey] = useState(0);
  const [stats, setStats] = useState<DocumentStats | null>(null);
  const [statsError, setStatsError] = useState("");
  const [reindexing, setReindexing] = useState(false);
  const [notice, setNotice] = useState("");

  const refresh = useCallback(() => setRefreshKey((value) => value + 1), []);

  useEffect(() => {
    let active = true;
    api.get<ApiSuccess<DocumentStats>>("/document/stats")
      .then((response) => { if (active) { setStats(response.data.data); setStatsError(""); } })
      .catch((reason) => { if (active) setStatsError(getApiError(reason, "No se pudieron consultar las estadísticas.")); });
    return () => { active = false; };
  }, [refreshKey]);

  const reindex = async () => {
    if (!window.confirm("¿Reconstruir el índice vectorial de todos los documentos?")) return;
    setReindexing(true);
    setNotice("");
    try {
      await api.post("/document/reindex");
      setNotice("Índice documental actualizado correctamente.");
      refresh();
    } catch (reason) {
      setStatsError(getApiError(reason, "No se pudo reindexar la documentación."));
    } finally {
      setReindexing(false);
    }
  };

  const size = stats ? `${(stats.total_size_bytes / 1024 / 1024).toFixed(2)} MB` : "—";
  return (
    <div className="page-shell">
      <header className="page-header">
        <div><p className="eyebrow">Panel documental</p><h1>Documentos indexados</h1><p>Consulta los PDF disponibles para el asistente inteligente.</p></div>
        {session?.role === "admin" && <button className="secondary-button" disabled={reindexing} onClick={() => void reindex()}>{reindexing ? <LoaderCircle className="spin" size={18} /> : <RefreshCw size={18} />} {reindexing ? "Reindexando…" : "Reindexar"}</button>}
      </header>
      {notice && <div className="alert alert-success">{notice}</div>}
      {statsError && <div className="alert alert-error">{statsError}</div>}
      <section className="stats-grid">
        <article><span><FileStack /></span><div><small>Documentos</small><strong>{stats?.documents ?? "—"}</strong></div></article>
        <article><span><Database /></span><div><small>Fragmentos indexados</small><strong>{stats?.indexed_chunks ?? "—"}</strong></div></article>
        <article><span><HardDrive /></span><div><small>Espacio utilizado</small><strong>{size}</strong></div></article>
      </section>
      <DocumentList refreshKey={refreshKey} onDocumentsChanged={refresh} />
    </div>
  );
};
