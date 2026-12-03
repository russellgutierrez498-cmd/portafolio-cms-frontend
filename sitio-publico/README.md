# Frontend Público — Portafolio y Blog (`Russgg`)

Aplicación web estática conectada dinámicamente a [`data/contenido.json`](./data/contenido.json) sin dependencias externas de compilación.

## Vistas incluidas

- [`index.html`](./index.html): Landing principal del portafolio conectada mediante [`js/landing-loader.js`](./js/landing-loader.js) con degradación elegante al HTML estático.
- [`blog.html`](./blog.html): Listado dinámico de artículos publicados con buscador en tiempo real y filtrado por etiquetas.
- [`post.html`](./post.html): Lectura individual de artículos (`?slug=...`) con renderizado seguro de Markdown, cálculo de tiempo de lectura y navegación entre entradas.
- [`style.css`](./style.css): Sistema visual unificado (`Slate 900/800` + acento `Sky 400`) responsivo.

## Ejecución local

```powershell
py -3 -m http.server 8080 --directory .
```

Abre `http://127.0.0.1:8080/index.html` o `http://127.0.0.1:8080/blog.html`.
