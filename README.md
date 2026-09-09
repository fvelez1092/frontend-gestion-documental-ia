# Frontend de gestión documental IA — UTM

Interfaz web en React y TypeScript para administrar los documentos utilizados por la API RAG de la UTM.

## Funciones

- Inicio y cierre de sesión mediante JWT.
- Rutas privadas y cierre automático cuando el token caduca o es revocado.
- Permisos diferenciados para usuarios y administradores.
- Listado paginado, búsqueda y visualización autenticada de documentos PDF.
- Descarga de documentos desde el visor.
- Panel de estadísticas del índice documental.
- Carga, eliminación y reindexación disponibles únicamente para administradores.
- Conexión del bot de WhatsApp mediante QR, consulta de estado y mensaje de prueba.
- Mensajes de error proporcionados por el backend.

## Requisitos

- Node.js 20 o superior.
- Backend `api_ia_utm` en ejecución.
- Servicio `chatboot-ia-utm` en ejecución para utilizar el módulo de WhatsApp.
- Un usuario creado en el backend mediante `flask create-admin` o las rutas de administración.

## Configuración

Copie el archivo de ejemplo y establezca la dirección del backend:

```bash
cp .env.example .env
```

```env
VITE_API_URL=http://localhost:5001
VITE_WHATSAPP_API_URL=http://localhost:5005
```

El origen donde se ejecuta el frontend también debe estar incluido en `CORS_ORIGINS` del backend. Para Vite local, el backend ya contempla de forma predeterminada `http://localhost:5173`.

El mismo origen debe estar configurado en `FRONTEND_ORIGINS` dentro del `.env`
de `chatboot-ia-utm`. El módulo de WhatsApp solo aparece para administradores y
reutiliza el JWT del inicio de sesión.

## Ejecución

```bash
npm ci
npm run dev
```

## Verificación

```bash
npm run lint
npm run build
```

## Acceso por rol

| Función | Usuario | Administrador |
|---|---:|---:|
| Iniciar/cerrar sesión | Sí | Sí |
| Listar y visualizar PDF | Sí | Sí |
| Consultar estadísticas | Sí | Sí |
| Subir documentos | No | Sí |
| Eliminar documentos | No | Sí |
| Reindexar documentos | No | Sí |
| Administrar el bot de WhatsApp | No | Sí |
