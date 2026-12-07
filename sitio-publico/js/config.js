/**
 * Configuración global de conexión con la API del CMS en producción (Render).
 *
 * - En producción (Vercel / Netlify), tanto el sitio público como el Panel CMS
 *   se conectan automáticamente a apiBaseUrl.
 * - Si el servicio gratuito de Render está despertando (cold start), el sitio
 *   público responde de inmediato con ./data/contenido.json mientras despierta
 *   la API en segundo plano.
 */
window.CMS_CONFIG = {
  apiBaseUrl: "https://portafolio-cms-api.onrender.com",
};
