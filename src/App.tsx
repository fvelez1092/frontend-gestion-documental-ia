import { BrowserRouter, Navigate, Outlet, Route, Routes } from "react-router-dom";
import DocumentViewerPage from "./components/DocumentViewerPage";
import { Sidebar } from "./components/Sidebar";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { Home } from "./pages/Home";
import { LoginPage } from "./pages/LoginPage";
import { UploadPage } from "./pages/UploadPage";
import { WhatsAppPage } from "./pages/WhatsAppPage";

const ProtectedLayout = () => {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar />
      <main className="min-h-screen md:ml-72"><Outlet /></main>
    </div>
  );
};

const AdminRoute = () => {
  const { session } = useAuth();
  return session?.role === "admin" ? <Outlet /> : <Navigate to="/" replace />;
};

const AppRoutes = () => {
  const { isAuthenticated } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={isAuthenticated ? <Navigate to="/" replace /> : <LoginPage />} />
      <Route element={<ProtectedLayout />}>
        <Route index element={<Home />} />
        <Route path="viewer" element={<DocumentViewerPage />} />
        <Route element={<AdminRoute />}>
          <Route path="upload" element={<UploadPage />} />
          <Route path="whatsapp" element={<WhatsAppPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default function App() {
  return <BrowserRouter><AuthProvider><AppRoutes /></AuthProvider></BrowserRouter>;
}
