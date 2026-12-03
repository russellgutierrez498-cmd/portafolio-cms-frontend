# Russgg — Portafolio, Blog y Panel CMS (Frontend)

Frontend estático desacoplado y panel administrativo interno conectados al repositorio de la API en FastAPI:
- **Repositorio de la API (Backend + Documentación):** [russellgutierrez498-cmd/portafolio-cms-api](https://github.com/russellgutierrez498-cmd/portafolio-cms-api)

## Estructura del Repositorio

- [`sitio-publico/`](./sitio-publico): Aplicación web pública (`index.html`, `blog.html`, `post.html`, `style.css`, `js/cms-publico.js`, `js/landing-loader.js` y `data/contenido.json`).
- [`admin-panel/`](./admin-panel): Panel CMS interno de 3 columnas (`admin.html`, `admin.css`, `admin.js`) con navegación por secciones, editor Markdown enriquecido, vista previa en tiempo real y modo claro/oscuro.
- [`docs/mockups-figma/`](./docs/mockups-figma): Mockups vectoriales `.svg` (`1440px`) de las 4 vistas principales, listos para importar directamente en Figma.

## Ejecución en local

Desde la raíz de este repositorio:

```powershell
py -3 -m http.server 8080
```

- **Landing pública:** `http://127.0.0.1:8080/sitio-publico/index.html`
- **Listado del Blog:** `http://127.0.0.1:8080/sitio-publico/blog.html`
- **Panel CMS interno:** `http://127.0.0.1:8080/admin-panel/admin.html`

> Para desplegar únicamente el sitio público en Vercel o Netlify, configura **Root Directory** como `sitio-publico`.
