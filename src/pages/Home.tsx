import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Database, FileStack, HardDrive, LoaderCircle, RefreshCw, Server, XCircle } from "lucide-react";
import { DocumentList } from "../components/DocumentList";
import { useAuth } from "../context/AuthContext";
import { api, getApiError } from "../services/api";
import type { ApiSuccess, DocumentStats } from "../types/api";

type AiHealth = {
  connected: boolean;
  ready: boolean;
  chat_model: { name: string; available: boolean };
  embedding_model: { name: string; available: boolean };
};
type AiTest = { chat: boolean; embeddings: boolean; chat_model: string; embedding_model: string; embedding_dimensions: number };
type AiResult<T> = { status?: string; message?: string; data?: T };

export const Home = () => {
  const { session } = useAuth();
  const [refreshKey, setRefreshKey] = useState(0);
  const [stats, setStats] = useState<DocumentStats | null>(null);
  const [statsError, setStatsError] = useState("");
  const [reindexing, setReindexing] = useState(false);
  const [notice, setNotice] = useState("");
  const [healthLoading, setHealthLoading] = useState(false);
  const [health, setHealth] = useState<AiResult<AiHealth> | null>(null);
  const [healthError, setHealthError] = useState("");
  const [testLoading, setTestLoading] = useState(false);
  const [aiTest, setAiTest] = useState<AiResult<AiTest> | null>(null);
  const [testError, setTestError] = useState("");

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

  const checkAiHealth = async () => {
    setHealthLoading(true); setHealth(null); setHealthError("");
    try {
      const response = await api.get<AiResult<AiHealth>>("/ai/health");
      setHealth(response.data);
    } catch (reason) {
      if (apiErrorData(reason)) setHealth(apiErrorData(reason)! as AiResult<AiHealth>);
      else setHealthError(getApiError(reason, "No se pudo contactar con la API."));
    } finally { setHealthLoading(false); }
  };

  const testAi = async () => {
    setTestLoading(true); setAiTest(null); setTestError("");
    try {
      const response = await api.post<AiResult<AiTest>>("/ai/test");
      setAiTest(response.data);
    } catch (reason) {
      if (apiErrorData(reason)) setAiTest(apiErrorData(reason)! as AiResult<AiTest>);
      else setTestError(getApiError(reason, "No se pudo contactar con la API."));
    } finally { setTestLoading(false); }
  };

  function apiErrorData(reason: unknown): AiResult<AiHealth | AiTest> | null {
    if (typeof reason === "object" && reason !== null && "response" in reason) {
      const response = (reason as { response?: { status?: number; data?: AiResult<AiHealth | AiTest> } }).response;
      if (response?.status === 503 && response.data) return response.data;
    }
    return null;
  }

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
      {session?.role === "admin" && <section className="ai-tools">
        <div className="ai-tools-heading"><div><p className="eyebrow">Administración</p><h2>Servicios de inteligencia artificial</h2><p>Comprueba la conexión y ejecuta una prueba real de chat y embeddings.</p></div></div>
        <div className="ai-tools-grid">
          <article className="panel ai-card">
            <div className="ai-card-title"><span className="ai-icon"><Server size={21} /></span><div><h3>Conectividad</h3><p>Estado de Ollama y disponibilidad de modelos.</p></div></div>
            <button type="button" className="secondary-button" disabled={healthLoading} onClick={() => void checkAiHealth()}>{healthLoading ? <LoaderCircle className="spin" size={18} /> : <RefreshCw size={18} />}{healthLoading ? "Verificando…" : "Verificar conexión con IA"}</button>
            {healthError && <div className="alert alert-error">{healthError}</div>}
            {health && <div className={`ai-result ${health.data?.ready ? "available" : "unavailable"}`}>
              <strong>{health.message || (health.data?.ready ? "IA disponible." : "IA no disponible.")}</strong>
              {health.data && <div className="ai-models"><ModelStatus label="Ollama" available={health.data.connected} detail={health.data.connected ? "Conectado" : "Sin conexión"} /><ModelStatus label="Servicio listo" available={health.data.ready} detail={health.data.ready ? "Listo" : "No listo"} /><ModelStatus label="Chat" available={health.data.chat_model?.available ?? false} detail={health.data.chat_model?.name || "Modelo no informado"} /><ModelStatus label="Embeddings" available={health.data.embedding_model?.available ?? false} detail={health.data.embedding_model?.name || "Modelo no informado"} /></div>}
            </div>}
          </article>
          <article className="panel ai-card">
            <div className="ai-card-title"><span className="ai-icon"><CheckCircle2 size={21} /></span><div><h3>Prueba de inferencia</h3><p>Envía solicitudes de prueba a chat y embeddings.</p></div></div>
            <button type="button" className="secondary-button" disabled={testLoading} onClick={() => void testAi()}>{testLoading ? <LoaderCircle className="spin" size={18} /> : <RefreshCw size={18} />}{testLoading ? "Probando modelos…" : "Probar inferencia de IA"}</button>
            {testLoading && <p className="ai-hint">La prueba puede tardar un momento mientras responden ambos modelos.</p>}
            {testError && <div className="alert alert-error">{testError}</div>}
            {aiTest && <div className={`ai-result ${aiTest.data?.chat && aiTest.data?.embeddings ? "available" : "unavailable"}`}>
              <strong>{aiTest.message || "Resultado de la prueba"}</strong>
              {aiTest.data && <div className="ai-models"><ModelStatus label="Chat" available={aiTest.data.chat} detail={aiTest.data.chat_model || "Modelo no informado"} /><ModelStatus label="Embeddings" available={aiTest.data.embeddings} detail={`${aiTest.data.embedding_model || "Modelo no informado"} · ${aiTest.data.embedding_dimensions ?? "—"} dimensiones`} /></div>}
            </div>}
          </article>
        </div>
      </section>}
      <DocumentList refreshKey={refreshKey} onDocumentsChanged={refresh} />
    </div>
  );
};

const ModelStatus = ({ label, available, detail }: { label: string; available: boolean; detail: string }) => <div className="ai-model-row"><span>{available ? <CheckCircle2 size={17} /> : <XCircle size={17} />}{label}</span><small>{detail}{!available ? " · No disponible" : ""}</small></div>;
