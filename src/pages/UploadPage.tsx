import { useState } from "react";
import { Link } from "react-router-dom";
import { UploadButton } from "../components/UploadButton";

export const UploadPage = () => {
  const [uploaded, setUploaded] = useState(false);
  return (
    <div className="page-shell narrow-page">
      <header className="page-header"><div><p className="eyebrow">Administración</p><h1>Subir documento</h1><p>El PDF se guardará y se incorporará automáticamente al índice vectorial.</p></div></header>
      <UploadButton onUploadSuccess={() => setUploaded(true)} />
      {uploaded && <Link className="back-link" to="/">← Volver al listado de documentos</Link>}
    </div>
  );
};
