# Russgg — Portafolio, Blog y Panel CMS (`portafolio-cms-frontend`)

Frontend estático desacoplado y panel administrativo de tres paneles conectados al backend en FastAPI:
- **Repositorio de la API (Backend + Documentación):** [russellgutierrez498-cmd/portafolio-cms-api](https://github.com/russellgutierrez498-cmd/portafolio-cms-api)

## Estructura del Repositorio

- [`sitio-publico/`](./sitio-publico): Sitio público (`index.html`, `blog.html`, `post.html`, `style.css`, `js/config.js`, `js/cms-publico.js`, `js/landing-loader.js` y `data/contenido.json`).
- [`admin-panel/`](./admin-panel): Panel CMS interno (`admin.html`, `admin.css`, `admin.js`) con inicio de sesión, explorador con métricas KPI, estudio de redacción en 3 paneles y modo claro/oscuro.
- [`docs/`](./docs): Reporte de diseño de interfaz UI/UX (`.docx` y `.pdf`) y mockups vectoriales `.svg` para Figma.
- [`vercel.json`](./vercel.json) y [`netlify.toml`](./netlify.toml): Reglas de ruteo para desplegar tanto el sitio público (`/`, `/blog`) como el panel administrativo (`/cms`, `/admin`) en el mismo dominio.

## Ejecución en local

Desde la raíz de este repositorio:

```powershell
py -3 -m http.server 8080
```

- **Landing pública:** `http://127.0.0.1:8080/sitio-publico/index.html`
- **Listado del Blog:** `http://127.0.0.1:8080/sitio-publico/blog.html`
- **Panel CMS interno:** `http://127.0.0.1:8080/admin-panel/admin.html`

## Despliegue en Producción (Vercel o Netlify + Render/Railway)

1. **Despliega primero la API (`portafolio-cms-api`)** en Render o Railway para obtener su URL pública HTTPS (ej. `https://portafolio-cms-api.onrender.com`).
2. **Conecta la URL de la API** en [`sitio-publico/js/config.js`](./sitio-publico/js/config.js):
   ```js
   window.CMS_CONFIG = {
     apiBaseUrl: "https://portafolio-cms-api.onrender.com",
   };
   ```
   *(Si `apiBaseUrl` está vacío o la API está temporalmente inactiva, el sitio público hace fallback automático a `sitio-publico/data/contenido.json`).*
3. **Importa `portafolio-cms-frontend` en Vercel o Netlify** dejando **Root Directory** en la raíz (`.`):
   - `/` redirige a la Landing (`/sitio-publico/index.html`)
   - `/blog` redirige al Blog (`/sitio-publico/blog.html`)
   - `/cms` (o `/admin`) abre el Panel CMS (`/admin-panel/admin.html`)
