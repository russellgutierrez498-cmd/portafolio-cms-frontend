/**
 * Configuración global de conexión con la API del CMS en producción.
 *
 * - En desarrollo local déjalo vacío (""): el sitio público leerá ./data/contenido.json
 *   y el panel CMS apuntará por defecto a http://127.0.0.1:8000.
 * - Al desplegar la API en Render o Railway, coloca aquí su URL pública HTTPS
 *   (por ejemplo: "https://portafolio-cms-api.onrender.com") para que tanto la
 *   Landing/Blog como el Panel CMS consuman la API en vivo automáticamente.
 */
window.CMS_CONFIG = {
  apiBaseUrl: "",
};
