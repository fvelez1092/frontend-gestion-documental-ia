import { useCallback, useEffect, useState, type FormEvent } from "react";
import { AlertCircle, CheckCircle2, LoaderCircle, MessageCircle, Power, RefreshCw, Send } from "lucide-react";
import { getWhatsAppError, whatsappApi } from "../services/whatsappApi";

type WhatsAppStatus = {
  status: "idle" | "initializing" | "waiting_qr" | "connected" | "reconnecting" | "disconnected" | "error";
  rawState: string | null;
  qrAvailable: boolean;
  lastError: string | null;
  updatedAt: string;
};

type ApiResponse<T> = { ok: boolean; data: T; error?: string };

const statusLabels: Record<WhatsAppStatus["status"], string> = {
  idle: "Sin iniciar",
  initializing: "Iniciando",
  waiting_qr: "Esperando código QR",
  connected: "Conectado",
  reconnecting: "Reconectando",
  disconnected: "Desconectado",
  error: "Error",
};

export const WhatsAppPage = () => {
  const [status, setStatus] = useState<WhatsAppStatus | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [action, setAction] = useState<"connect" | "disconnect" | "send" | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");

  const refresh = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const response = await whatsappApi.get<ApiResponse<WhatsAppStatus>>("/api/whatsapp/status");
      const nextStatus = response.data.data;
      setStatus(nextStatus);
      setError("");

      if (nextStatus.qrAvailable) {
        const qrResponse = await whatsappApi.get<ApiResponse<{ qr: string }>>("/api/whatsapp/qr");
        setQr(qrResponse.data.data.qr);
      } else {
        setQr(null);
      }
    } catch (requestError) {
      setError(getWhatsAppError(requestError, "No se pudo consultar el estado de WhatsApp."));
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const timer = window.setInterval(() => void refresh(true), 2500);
    return () => window.clearInterval(timer);
  }, [refresh]);

  const connect = async () => {
    setAction("connect");
    setError("");
    setSuccess("");
    try {
      await whatsappApi.post("/api/whatsapp/connect");
      setSuccess("Conexión iniciada. El código QR aparecerá en unos segundos.");
      await refresh(true);
    } catch (requestError) {
      setError(getWhatsAppError(requestError, "No se pudo iniciar WhatsApp."));
    } finally {
      setAction(null);
    }
  };

  const disconnect = async () => {
    setAction("disconnect");
    setError("");
    setSuccess("");
    try {
      await whatsappApi.post("/api/whatsapp/disconnect");
      setSuccess("La sesión de WhatsApp fue cerrada.");
      await refresh(true);
    } catch (requestError) {
      setError(getWhatsAppError(requestError, "No se pudo desconectar WhatsApp."));
    } finally {
      setAction(null);
    }
  };

  const sendTest = async (event: FormEvent) => {
    event.preventDefault();
    setAction("send");
    setError("");
    setSuccess("");
    try {
      await whatsappApi.post("/api/send-text", { to: phone, body: message });
      setSuccess("Mensaje de prueba enviado correctamente.");
      setMessage("");
    } catch (requestError) {
      setError(getWhatsAppError(requestError, "No se pudo enviar el mensaje."));
    } finally {
      setAction(null);
    }
  };

  const connected = status?.status === "connected";
  const busy = status?.status === "initializing" || status?.status === "reconnecting";

  return (
    <section className="page-shell whatsapp-page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Canal de atención</p>
          <h1>Bot de WhatsApp</h1>
          <p>Conecta el número que responderá consultas usando los documentos del RAG.</p>
        </div>
        <button className="secondary-button" onClick={() => void refresh()} disabled={loading}>
          <RefreshCw size={18} className={loading ? "spin" : ""} /> Actualizar
        </button>
      </header>

      {error && <div className="alert alert-error"><AlertCircle size={18} />{error}</div>}
      {success && <div className="alert alert-success"><CheckCircle2 size={18} />{success}</div>}

      <div className="whatsapp-grid">
        <article className="panel whatsapp-status-card">
          <div className={`wa-status-icon ${connected ? "connected" : ""}`}>
            {busy ? <LoaderCircle className="spin" /> : <MessageCircle />}
          </div>
          <div>
            <small>Estado del servicio</small>
            <h2>{loading && !status ? "Consultando…" : status ? statusLabels[status.status] : "No disponible"}</h2>
            <p>{connected ? "El bot está listo para recibir y responder mensajes." : "Inicia la conexión y escanea el QR con el teléfono."}</p>
            {status?.lastError && <span className="wa-error-detail">{status.lastError}</span>}
          </div>
          <div className="wa-actions">
            {!connected ? (
              <button className="primary-button" onClick={() => void connect()} disabled={action !== null || busy}>
                {action === "connect" ? <LoaderCircle size={18} className="spin" /> : <Power size={18} />} Conectar WhatsApp
              </button>
            ) : (
              <button className="danger-button" onClick={() => void disconnect()} disabled={action !== null}>
                {action === "disconnect" ? <LoaderCircle size={18} className="spin" /> : <Power size={18} />} Desconectar
              </button>
            )}
          </div>
        </article>

        <article className="panel qr-card">
          <div>
            <small>Vinculación del dispositivo</small>
            <h2>Código QR</h2>
          </div>
          {qr ? (
            <>
              <img src={qr} alt="Código QR para vincular WhatsApp" />
              <p>En WhatsApp abre <strong>Dispositivos vinculados</strong>, toca <strong>Vincular dispositivo</strong> y escanea este código.</p>
            </>
          ) : (
            <div className="qr-placeholder">
              {connected ? <CheckCircle2 size={42} /> : <MessageCircle size={42} />}
              <p>{connected ? "El dispositivo ya está vinculado." : "El QR aparecerá cuando inicies la conexión."}</p>
            </div>
          )}
        </article>
      </div>

      <article className="panel test-message-card">
        <div>
          <small>Comprobación</small>
          <h2>Enviar mensaje de prueba</h2>
          <p>Usa el número completo con código de país, por ejemplo: 593999999999.</p>
        </div>
        <form onSubmit={sendTest}>
          <label>Número<input value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="593999999999" required disabled={!connected} /></label>
          <label>Mensaje<input value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Hola, esta es una prueba" required disabled={!connected} maxLength={4096} /></label>
          <button className="primary-button" disabled={!connected || action !== null}>
            {action === "send" ? <LoaderCircle size={18} className="spin" /> : <Send size={18} />} Enviar
          </button>
        </form>
      </article>
    </section>
  );
};
