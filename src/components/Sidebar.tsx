import { useState } from "react";
import { FileStack, Files, LogOut, Menu, MessageCircle, Upload, X } from "lucide-react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export const Sidebar = () => {
    const [isOpen, setIsOpen] = useState(false);
    const { session, logout } = useAuth();

    return (
        <>
            <button className="mobile-menu" onClick={() => setIsOpen(true)} aria-label="Abrir menú"><Menu size={23} /></button>
            {isOpen && <button className="sidebar-overlay" onClick={() => setIsOpen(false)} aria-label="Cerrar menú" />}
            <aside className={`sidebar ${isOpen ? "sidebar-open" : ""}`}>
                <div className="sidebar-brand">
                    <span className="sidebar-logo"><FileStack size={25} /></span>
                    <div><strong>Gestión IA</strong><small>UTM Documental</small></div>
                    <button className="sidebar-close" onClick={() => setIsOpen(false)} aria-label="Cerrar menú"><X /></button>
                </div>
                <nav className="sidebar-nav">
                    <NavLink to="/" end onClick={() => setIsOpen(false)}><Files size={20} /> Documentos</NavLink>
                    {session?.role === "admin" && <NavLink to="/upload" onClick={() => setIsOpen(false)}><Upload size={20} /> Subir documento</NavLink>}
                    {session?.role === "admin" && <NavLink to="/whatsapp" onClick={() => setIsOpen(false)}><MessageCircle size={20} /> Bot de WhatsApp</NavLink>}
                </nav>
                <div className="sidebar-user">
                    <span className="avatar">{session?.username.slice(0, 1).toUpperCase()}</span>
                    <div><strong>{session?.username}</strong><small>{session?.role === "admin" ? "Administrador" : "Usuario"}</small></div>
                    <button onClick={() => void logout()} title="Cerrar sesión" aria-label="Cerrar sesión"><LogOut size={19} /></button>
                </div>
            </aside>
        </>
    );
};
