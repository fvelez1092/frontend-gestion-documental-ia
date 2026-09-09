import { useState, type FormEvent } from "react";
import { FileStack, LoaderCircle, LockKeyhole, UserRound } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export const LoginPage = () => {
  const { login } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      await login(username.trim(), password);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "No se pudo iniciar sesión.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="login-shell">
      <section className="login-card">
        <div className="brand-mark"><FileStack size={30} /></div>
        <p className="eyebrow">Universidad Técnica de Manabí</p>
        <h1>Gestión documental</h1>
        <p className="login-copy">Ingresa para consultar y administrar la base documental de IA.</p>
        <form onSubmit={submit} className="login-form">
          <label>Usuario
            <span className="input-wrap"><UserRound size={18} /><input autoFocus autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} required placeholder="Nombre de usuario" /></span>
          </label>
          <label>Contraseña
            <span className="input-wrap"><LockKeyhole size={18} /><input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required placeholder="••••••••" /></span>
          </label>
          {error && <div className="alert alert-error" role="alert">{error}</div>}
          <button className="primary-button login-button" disabled={loading}>
            {loading && <LoaderCircle size={18} className="spin" />}{loading ? "Ingresando…" : "Iniciar sesión"}
          </button>
        </form>
      </section>
    </main>
  );
};
