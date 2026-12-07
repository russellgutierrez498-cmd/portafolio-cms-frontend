(function () {
  "use strict";

  const STORAGE_URL = "cms_admin_api_url";
  const STORAGE_TOKEN = "cms_admin_api_token";
  const STORAGE_USER = "cms_admin_username";
  const STORAGE_PREFS = "cms_admin_prefs_v4";
  const STORAGE_AUTOSAVE = "cms_admin_autosave_v2";
  const STORAGE_META = "cms_admin_meta_v1";

  const ACENTOS = {
    sky: { dark: ["#38bdf8", "#0ea5e9", "rgba(56, 189, 248, 0.13)"], light: ["#0284c7", "#0369a1", "rgba(2, 132, 199, 0.1)"] },
    emerald: { dark: ["#34d399", "#10b981", "rgba(52, 211, 153, 0.13)"], light: ["#059669", "#047857", "rgba(5, 150, 105, 0.1)"] },
    violet: { dark: ["#a78bfa", "#8b5cf6", "rgba(167, 139, 250, 0.15)"], light: ["#7c3aed", "#6d28d9", "rgba(124, 58, 237, 0.1)"] },
    amber: { dark: ["#fbbf24", "#f59e0b", "rgba(251, 191, 36, 0.13)"], light: ["#d97706", "#b45309", "rgba(217, 119, 6, 0.1)"] },
    rose: { dark: ["#f472b6", "#ec4899", "rgba(244, 114, 182, 0.14)"], light: ["#db2777", "#be185d", "rgba(219, 39, 119, 0.1)"] },
  };

  const TIPOGRAFIAS = {
    sans: "'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, sans-serif",
    serif: "Georgia, 'Times New Roman', Cambria, serif",
    mono: "'Cascadia Code', 'Fira Code', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
  };

  const PREFS_DEFECTO = {
    tema: "dark",
    acento: "sky",
    font: "sans",
    fontSize: 15,
    densidad: "comoda",
    mostrarAjustes: true,
    mostrarPreview: true,
    previewMode: "articulo",
    previewBg: "dark",
    previewDevice: "desktop",
  };

  const PLANTILLAS = {
    BLOG: [
      "## Contexto del problema",
      "",
      "Describe qué motivó este artículo y el enfoque técnico utilizado.",
      "",
      "## Implementación",
      "",
      "- **Componente principal**: responsabilidad y diseño.",
      "- **Validación**: criterios para garantizar consistencia.",
      "",
      "```python",
      "def procesar_datos(entrada: list[str]) -> int:",
      "    return len(entrada)",
      "```",
      "",
      "> Conclusión técnica o aprendizaje clave.",
    ].join("\n"),
    PROYECTO: "Aplicación desarrollada para resolver [problema]. Integra [tecnología principal] y funcionalidades de [módulos clave].",
    EVENTO: "Participación en [nombre del evento], desarrollando [solución o ponencia] enfocada en [área tecnológica].",
    CERTIFICACION: "Entidad emisora — Fecha de obtención: DD/MM/AAAA",
    PERFIL: "Soy estudiante de Ingeniería en Software en [universidad]. Desarrollo plataformas web, bases de datos y software enfocado en eficiencia y claridad.",
  };

  const TITULOS_NAV = {
    resumen: ["Resumen operativo", "Panel general"],
    BLOG: ["Publicaciones", "Artículos del Blog"],
    LANDING: ["Sitio principal", "Landing completa"],
    "LANDING:PERFIL": ["Landing", "Perfil principal"],
    "LANDING:PROYECTO": ["Landing", "Proyectos"],
    "LANDING:EVENTO": ["Landing", "Eventos"],
    "LANDING:CERTIFICACION": ["Landing", "Certificaciones"],
    "STATUS:BORRADOR": ["Filtro por estado", "Borradores"],
    "STATUS:PUBLICADO": ["Filtro por estado", "Publicados"],
    "STATUS:ARCHIVADO": ["Filtro por estado", "Archivados"],
  };

  const ETIQUETAS_PREVIEW = {
    NINGUNA: "Blog · Artículo",
    PERFIL: "Landing · Perfil",
    PROYECTO: "Landing · Proyecto",
    EVENTO: "Landing · Evento",
    CERTIFICACION: "Landing · Certificación",
  };

  const estado = {
    token: "",
    username: "",
    items: [],
    catalogo: [],
    total: 0,
    limit: 50,
    offset: 0,
    navClave: "resumen",
    vistaActiva: "explorador",
    editando: null,
    soloLectura: false,
    cambiosSinGuardar: false,
    slugEditadoManualmente: false,
    idempotencyActual: null,
    ultimaHuellaPost: null,
    resolverConfirmacion: null,
    timerAutosave: null,
    framePreview: 0,
    prefs: { ...PREFS_DEFECTO },
  };

  const $ = (id) => document.getElementById(id);

  const els = {
    pantallaLogin: $("pantalla-login"),
    formLogin: $("form-login"),
    loginUsername: $("login-username"),
    loginPassword: $("login-password"),
    btnTogglePass: $("btn-toggle-pass"),
    btnSubmitLogin: $("btn-submit-login"),
    loginError: $("login-error"),
    apiUrl: $("api-url"),
    apiTokenDirecto: $("api-token-directo"),
    btnUsarToken: $("btn-usar-token"),
    btnTemaLogin: $("btn-tema-login"),

    cmsShell: $("cms-shell"),
    navSidebar: $("nav-sidebar"),
    btnNuevoSidebar: $("btn-nuevo-sidebar"),
    btnTema: $("btn-tema"),
    textoTema: $("texto-tema"),
    btnPersonalizar: $("btn-personalizar"),
    usuarioActivo: $("usuario-activo"),
    estadoConexion: $("estado-conexion"),
    btnCerrarSesion: $("btn-cerrar-sesion"),

    vistaExplorador: $("vista-explorador"),
    exploradorEyebrow: $("explorador-eyebrow"),
    exploradorTitulo: $("explorador-titulo"),
    btnSincronizar: $("btn-sincronizar"),
    btnRecargar: $("btn-recargar"),
    btnNuevoHeader: $("btn-nuevo-header"),
    bloqueResumenKpis: $("bloque-resumen-kpis"),
    bloqueAtajos: $("bloque-atajos"),
    kpiTotal: $("kpi-total"),
    kpiPublicados: $("kpi-publicados"),
    kpiBorradores: $("kpi-borradores"),
    kpiArchivados: $("kpi-archivados"),
    filtroBuscar: $("filtro-buscar"),
    filtroStatus: $("filtro-status"),
    filtroOrden: $("filtro-orden"),
    filtroLimit: $("filtro-limit"),
    btnLimpiarFiltros: $("btn-limpiar-filtros"),
    tablaItems: $("tabla-items"),
    resumenTotal: $("resumen-total"),
    btnPrev: $("btn-prev-pagina"),
    btnNext: $("btn-next-pagina"),
    infoPagina: $("info-pagina"),

    vistaEstudio: $("vista-estudio"),
    btnVolverListado: $("btn-volver-listado"),
    tituloFormulario: $("titulo-formulario"),
    badgeModo: $("badge-modo"),
    estadoAutosave: $("estado-autosave"),
    btnRestaurarAutosave: $("btn-restaurar-autosave"),
    btnToggleAjustes: $("btn-toggle-ajustes"),
    btnTogglePreview: $("btn-toggle-preview"),
    btnGuardar: $("btn-guardar"),
    btnGuardarPublicar: $("btn-guardar-publicar"),
    btnDuplicarEditor: $("btn-duplicar-editor"),
    btnArchivarEditor: $("btn-archivar-editor"),
    btnEliminarEditor: $("btn-eliminar-editor"),

    editItemId: $("edit-item-id"),
    destino: $("campo-destino"),
    seccion: $("campo-seccion"),
    slug: $("campo-slug"),
    notaSlug: $("nota-slug"),
    btnRegenerarSlug: $("btn-regenerar-slug"),
    selectPlantilla: $("select-plantilla"),
    tags: $("campo-tags"),
    contadorTags: $("contador-tags"),
    previewTags: $("preview-tags"),
    tagsSugeridas: $("tags-sugeridas"),
    excerpt: $("campo-excerpt"),
    contadorExcerpt: $("contador-excerpt"),
    coverUrl: $("campo-cover-url"),
    coverPreviewBox: $("cover-preview-box"),
    coverPreviewImg: $("cover-preview-img"),
    coverPreviewEstado: $("cover-preview-estado"),
    featured: $("campo-featured"),
    priority: $("campo-priority"),
    scheduledAt: $("campo-scheduled-at"),

    bannerSoloLectura: $("banner-solo-lectura"),
    title: $("campo-title"),
    contadorTitulo: $("contador-titulo"),
    editorToolbar: $("editor-toolbar"),
    selectLangCodigo: $("select-lang-codigo"),
    btnToggleImagen: $("btn-toggle-imagen"),
    panelImagen: $("panel-imagen"),
    imgUrl: $("img-url"),
    imgAlt: $("img-alt"),
    btnInsertarImagen: $("btn-insertar-imagen"),
    btnCancelarImagen: $("btn-cancelar-imagen"),
    btnCopiarMd: $("btn-copiar-md"),
    btnResetForm: $("btn-reset-form"),
    content: $("campo-content"),
    metricasTexto: $("metricas-texto"),
    notaContent: $("nota-content"),

    previewEtiqueta: $("preview-etiqueta"),
    grupoModoPreviewBlog: $("grupo-modo-preview-blog"),
    previewSitio: $("preview-sitio"),

    drawer: $("drawer-personalizacion"),
    btnCerrarDrawer: $("btn-cerrar-drawer"),
    btnListoDrawer: $("btn-listo-drawer"),
    btnResetPrefs: $("btn-reset-prefs"),
    rangoFontSize: $("rango-font-size"),
    valorFontSize: $("valor-font-size"),

    modalConfirmar: $("modal-confirmar"),
    modalConfirmarTitulo: $("modal-confirmar-titulo"),
    modalConfirmarTexto: $("modal-confirmar-texto"),
    btnCerrarConfirmar: $("btn-cerrar-confirmar"),
    btnCancelarConfirmar: $("btn-cancelar-confirmar"),
    btnAceptarConfirmar: $("btn-aceptar-confirmar"),
    toastContainer: $("toast-container"),
  };

  /* --- UTILIDADES --- */
  function escaparHtml(texto) {
    return String(texto ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function generarUuid() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
    });
  }

  function normalizarSlug(texto) {
    return String(texto ?? "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 160);
  }

  function parsearTags(cadena) {
    const vistos = new Set();
    const resultado = [];
    for (const parte of String(cadena ?? "").split(",")) {
      const limpia = parte.trim();
      if (!limpia) continue;
      const clave = limpia.toLowerCase();
      if (vistos.has(clave)) continue;
      vistos.add(clave);
      resultado.push(limpia);
    }
    return resultado;
  }

  function formatearFecha(iso, conHora = true) {
    if (!iso) return "—";
    const fecha = new Date(iso);
    if (Number.isNaN(fecha.getTime())) return iso;
    const opciones = { day: "2-digit", month: "short", year: "numeric" };
    if (conHora) {
      opciones.hour = "2-digit";
      opciones.minute = "2-digit";
    }
    return new Intl.DateTimeFormat("es-MX", opciones).format(fecha);
  }

  function calcularLectura(texto) {
    const limpio = String(texto ?? "").trim();
    if (!limpio) return { palabras: 0, minutos: 1 };
    const palabras = limpio.split(/\s+/).length;
    return { palabras, minutos: Math.max(1, Math.ceil(palabras / 200)) };
  }

  function extraerResumenPlano(markdown, max = 155) {
    const plano = String(markdown ?? "")
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/`([^`]+)`/g, "$1")
      .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
      .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
      .replace(/^\|.*\|$/gm, " ")
      .replace(/^#{1,6}\s+/gm, "")
      .replace(/^>\s?/gm, "")
      .replace(/^[-*+]\s+/gm, "")
      .replace(/^\d+\.\s+/gm, "")
      .replace(/[*_~]/g, "")
      .replace(/\s+/g, " ")
      .trim();
    if (plano.length <= max) return plano;
    return plano.slice(0, max).trimEnd() + "...";
  }

  function esUrlSegura(url) {
    return /^(https?:\/\/|\/|#)/i.test(String(url ?? "").trim());
  }

  function mostrarToast(mensaje, tipo = "info") {
    const toast = document.createElement("div");
    toast.className = `toast ${tipo === "ok" ? "toast-ok" : tipo === "error" ? "toast-error" : ""}`;
    toast.textContent = mensaje;
    els.toastContainer.appendChild(toast);
    window.setTimeout(() => toast.remove(), 4200);
  }

  function leerMapaLocal(clave) {
    try {
      const datos = JSON.parse(localStorage.getItem(clave) || "{}");
      return datos && typeof datos === "object" ? datos : {};
    } catch {
      return {};
    }
  }

  /* --- MARKDOWN --- */
  function formatearInline(textoEscapado) {
    const tokens = [];
    let salida = textoEscapado.replace(/`([^`]+)`/g, (_, codigo) => {
      tokens.push(`<code>${codigo}</code>`);
      return `\u0000TOK${tokens.length - 1}\u0000`;
    });

    salida = salida.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_, alt, url) => {
      const u = url.replace(/&amp;/g, "&").trim();
      if (!esUrlSegura(u)) return alt;
      tokens.push(`<img src="${escaparHtml(u)}" alt="${alt}" loading="lazy">`);
      return `\u0000TOK${tokens.length - 1}\u0000`;
    });

    salida = salida.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, etiqueta, url) => {
      const u = url.replace(/&amp;/g, "&").trim();
      if (!esUrlSegura(u)) return etiqueta;
      const attrs = /^https?:\/\//i.test(u) ? ' target="_blank" rel="noopener noreferrer"' : "";
      return `<a href="${escaparHtml(u)}"${attrs}>${etiqueta}</a>`;
    });

    salida = salida
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[^*])\*([^*]+)\*(?!\*)/g, "$1<em>$2</em>");

    return salida.replace(/\u0000TOK(\d+)\u0000/g, (_, idx) => tokens[Number(idx)]);
  }

  function filaTabla(linea) {
    return linea.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
  }

  function esSeparadorTabla(linea) {
    const celdas = filaTabla(linea);
    return celdas.length > 0 && celdas.every((c) => /^:?-{3,}:?$/.test(c));
  }

  function renderizarMarkdown(markdown) {
    const normalizado = String(markdown ?? "").replace(/\r\n/g, "\n").trim();
    if (!normalizado) return '<p class="sim-vacio">Empieza a redactar en el panel central para previsualizar el resultado.</p>';

    const bloques = [];
    const lineas = normalizado.split("\n");
    let i = 0;

    while (i < lineas.length) {
      const linea = lineas[i];
      if (!linea.trim()) {
        i += 1;
        continue;
      }

      if (linea.trim().startsWith("```")) {
        const lang = linea.trim().slice(3).trim();
        const codigo = [];
        i += 1;
        while (i < lineas.length && !lineas[i].trim().startsWith("```")) {
          codigo.push(escaparHtml(lineas[i]));
          i += 1;
        }
        i += 1;
        const attr = lang ? ` data-lang="${escaparHtml(lang)}"` : "";
        bloques.push(`<pre${attr}><code>${codigo.join("\n")}</code></pre>`);
        continue;
      }

      if (/^---+$/.test(linea.trim())) {
        bloques.push("<hr>");
        i += 1;
        continue;
      }

      if (linea.includes("|") && i + 1 < lineas.length && lineas[i + 1].includes("|") && esSeparadorTabla(lineas[i + 1])) {
        const cabeceras = filaTabla(linea);
        i += 2;
        const filas = [];
        while (i < lineas.length && lineas[i].includes("|") && lineas[i].trim()) {
          filas.push(filaTabla(lineas[i]));
          i += 1;
        }
        const ths = cabeceras.map((c) => `<th>${formatearInline(escaparHtml(c))}</th>`).join("");
        const trs = filas
          .map((f) => `<tr>${cabeceras.map((_, k) => `<td>${formatearInline(escaparHtml(f[k] || ""))}</td>`).join("")}</tr>`)
          .join("");
        bloques.push(`<table><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table>`);
        continue;
      }

      const titulo = linea.match(/^(#{1,4})\s+(.+)$/);
      if (titulo) {
        const nivel = Math.min(4, Math.max(2, titulo[1].length));
        bloques.push(`<h${nivel}>${formatearInline(escaparHtml(titulo[2].trim()))}</h${nivel}>`);
        i += 1;
        continue;
      }

      if (linea.trimStart().startsWith(">")) {
        const citas = [];
        while (i < lineas.length && lineas[i].trimStart().startsWith(">")) {
          citas.push(formatearInline(escaparHtml(lineas[i].replace(/^\s*>\s?/, ""))));
          i += 1;
        }
        bloques.push(`<blockquote><p>${citas.join("<br>")}</p></blockquote>`);
        continue;
      }

      if (/^\s*[-*+]\s+/.test(linea)) {
        const items = [];
        while (i < lineas.length && /^\s*[-*+]\s+/.test(lineas[i])) {
          items.push(`<li>${formatearInline(escaparHtml(lineas[i].replace(/^\s*[-*+]\s+/, "")))}</li>`);
          i += 1;
        }
        bloques.push(`<ul>${items.join("")}</ul>`);
        continue;
      }

      if (/^\s*\d+\.\s+/.test(linea)) {
        const items = [];
        while (i < lineas.length && /^\s*\d+\.\s+/.test(lineas[i])) {
          items.push(`<li>${formatearInline(escaparHtml(lineas[i].replace(/^\s*\d+\.\s+/, "")))}</li>`);
          i += 1;
        }
        bloques.push(`<ol>${items.join("")}</ol>`);
        continue;
      }

      const parrafo = [];
      while (
        i < lineas.length &&
        lineas[i].trim() &&
        !lineas[i].trim().startsWith("```") &&
        !/^(#{1,4})\s+/.test(lineas[i]) &&
        !lineas[i].trimStart().startsWith(">") &&
        !/^\s*[-*+]\s+/.test(lineas[i]) &&
        !/^\s*\d+\.\s+/.test(lineas[i]) &&
        !/^---+$/.test(lineas[i].trim())
      ) {
        parrafo.push(formatearInline(escaparHtml(lineas[i].trim())));
        i += 1;
      }
      bloques.push(`<p>${parrafo.join(" ")}</p>`);
    }

    return bloques.join("\n");
  }

  /* --- PREFERENCIAS Y TEMAS --- */
  function cargarPreferencias() {
    try {
      const g = JSON.parse(localStorage.getItem(STORAGE_PREFS) || "{}");
      if (!g || typeof g !== "object") return;
      if (g.tema === "light" || g.tema === "dark") estado.prefs.tema = g.tema;
      if (ACENTOS[g.acento]) estado.prefs.acento = g.acento;
      if (TIPOGRAFIAS[g.font]) estado.prefs.font = g.font;
      const tam = Number(g.fontSize);
      if (Number.isFinite(tam) && tam >= 13 && tam <= 20) estado.prefs.fontSize = tam;
      if (g.densidad === "comoda" || g.densidad === "compacta") estado.prefs.densidad = g.densidad;
      if (typeof g.mostrarAjustes === "boolean") estado.prefs.mostrarAjustes = g.mostrarAjustes;
      if (typeof g.mostrarPreview === "boolean") estado.prefs.mostrarPreview = g.mostrarPreview;
      if (g.previewMode === "articulo" || g.previewMode === "tarjeta") estado.prefs.previewMode = g.previewMode;
      if (g.previewBg === "dark" || g.previewBg === "light") estado.prefs.previewBg = g.previewBg;
      if (g.previewDevice === "desktop" || g.previewDevice === "mobile") estado.prefs.previewDevice = g.previewDevice;
    } catch {
      // Mantiene valores por defecto.
    }
  }

  function aplicarPreferencias() {
    const p = estado.prefs;
    const raiz = document.documentElement;

    raiz.setAttribute("data-theme", p.tema);
    els.textoTema.textContent = p.tema === "dark" ? "Modo claro" : "Modo oscuro";

    const paleta = ACENTOS[p.acento][p.tema];
    raiz.style.setProperty("--acento", paleta[0]);
    raiz.style.setProperty("--acento-hover", paleta[1]);
    raiz.style.setProperty("--acento-suave", paleta[2]);
    raiz.style.setProperty("--editor-font", TIPOGRAFIAS[p.font]);
    raiz.style.setProperty("--editor-font-size", `${p.fontSize}px`);

    els.rangoFontSize.value = String(p.fontSize);
    els.valorFontSize.textContent = `${p.fontSize}px`;
    document.body.classList.toggle("densidad-compacta", p.densidad === "compacta");

    els.vistaEstudio.classList.toggle("sin-ajustes", !p.mostrarAjustes);
    els.vistaEstudio.classList.toggle("sin-preview", !p.mostrarPreview);
    els.btnToggleAjustes.classList.toggle("activo", p.mostrarAjustes);
    els.btnTogglePreview.classList.toggle("activo", p.mostrarPreview);

    document.querySelectorAll("[data-pref-tema]").forEach((b) => b.classList.toggle("activo", b.dataset.prefTema === p.tema));
    document.querySelectorAll("[data-acento]").forEach((b) => b.classList.toggle("activo", b.dataset.acento === p.acento));
    document.querySelectorAll("[data-pref-font]").forEach((b) => b.classList.toggle("activo", b.dataset.prefFont === p.font));
    document.querySelectorAll("[data-pref-densidad]").forEach((b) => b.classList.toggle("activo", b.dataset.prefDensidad === p.densidad));
    document.querySelectorAll("[data-preview-mode]").forEach((b) => b.classList.toggle("activo", b.dataset.previewMode === p.previewMode));
    document.querySelectorAll("[data-preview-bg]").forEach((b) => b.classList.toggle("activo", b.dataset.previewBg === p.previewBg));
    document.querySelectorAll("[data-preview-device]").forEach((b) => b.classList.toggle("activo", b.dataset.previewDevice === p.previewDevice));

    localStorage.setItem(STORAGE_PREFS, JSON.stringify(p));
    programarPreview();
  }

  function abrirDrawer(abrir) {
    els.drawer.classList.toggle("oculto", !abrir);
    els.btnPersonalizar.classList.toggle("activo", abrir);
    els.btnPersonalizar.setAttribute("aria-expanded", String(abrir));
  }

  /* --- CONEXIÓN Y AUTENTICACIÓN --- */
  function obtenerBaseUrl() {
    return (els.apiUrl.value || "http://127.0.0.1:8000").trim().replace(/\/+$/, "");
  }

  function extraerMensajeError(cuerpo, status) {
    if (cuerpo && typeof cuerpo === "object") {
      if (typeof cuerpo.detail === "string") return cuerpo.detail;
      if (Array.isArray(cuerpo.detail)) {
        const mensajes = cuerpo.detail
          .map((d) => {
            const loc = Array.isArray(d.loc) ? d.loc.slice(1).join(".") : "";
            return loc ? `${loc}: ${d.msg}` : d.msg;
          })
          .filter(Boolean);
        if (mensajes.length) return mensajes.join(" | ");
      }
    }
    return `Error HTTP ${status}`;
  }

  function mostrarPantallaLogin(mensajeError = "") {
    els.cmsShell.classList.add("oculto");
    els.pantallaLogin.classList.remove("oculto");
    if (mensajeError) {
      els.loginError.textContent = mensajeError;
      els.loginError.classList.remove("oculto");
    } else {
      els.loginError.classList.add("oculto");
    }
  }

  function entrarAlShell(username) {
    estado.username = username || "admin";
    els.usuarioActivo.textContent = estado.username;
    els.estadoConexion.textContent = "Sesión activa";
    els.loginError.classList.add("oculto");
    els.pantallaLogin.classList.add("oculto");
    els.cmsShell.classList.remove("oculto");
  }

  async function apiFetch(ruta, opciones = {}) {
    if (!estado.token) {
      mostrarPantallaLogin("Inicia sesión para continuar.");
      throw new Error("Sesión no iniciada.");
    }

    const headers = { Authorization: `Bearer ${estado.token}`, ...(opciones.headers || {}) };
    if (opciones.body !== undefined && !headers["Content-Type"]) {
      headers["Content-Type"] = "application/json; charset=utf-8";
    }

    let respuesta;
    try {
      respuesta = await fetch(`${obtenerBaseUrl()}${ruta}`, { ...opciones, headers });
    } catch {
      els.estadoConexion.textContent = "Sin conexión";
      throw new Error(`No se pudo conectar con ${obtenerBaseUrl()}. Verifica que Uvicorn esté en ejecución.`);
    }

    if (respuesta.status === 401) {
      cerrarSesion("Tu sesión expiró o las credenciales cambiaron. Vuelve a iniciar sesión.");
      throw new Error("Sesión expirada (401).");
    }

    els.estadoConexion.textContent = "Sesión activa";
    if (respuesta.status === 204) return null;

    let datos = null;
    const texto = await respuesta.text();
    if (texto) {
      try {
        datos = JSON.parse(texto);
      } catch {
        datos = { detail: texto };
      }
    }
    if (!respuesta.ok) throw new Error(extraerMensajeError(datos, respuesta.status));
    return datos;
  }

  async function iniciarSesionConCredenciales(evento) {
    evento.preventDefault();
    const username = els.loginUsername.value.trim();
    const password = els.loginPassword.value;

    if (!username || !password) {
      mostrarPantallaLogin("Ingresa tu usuario y contraseña.");
      return;
    }

    els.btnSubmitLogin.disabled = true;
    localStorage.setItem(STORAGE_URL, obtenerBaseUrl());

    try {
      const res = await fetch(`${obtenerBaseUrl()}/api/v1/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify({ username, password }),
      });
      const datos = await res.json().catch(() => ({}));
      if (!res.ok) {
        mostrarPantallaLogin(extraerMensajeError(datos, res.status));
        return;
      }

      estado.token = datos.access_token;
      localStorage.setItem(STORAGE_TOKEN, datos.access_token);
      localStorage.setItem(STORAGE_USER, datos.username);
      els.loginPassword.value = "";
      entrarAlShell(datos.username);
      await refrescarTodo();
      mostrarToast(`Bienvenido, ${datos.username}.`, "ok");
    } catch {
      mostrarPantallaLogin(`No se pudo conectar con FastAPI en ${obtenerBaseUrl()}.`);
    } finally {
      els.btnSubmitLogin.disabled = false;
    }
  }

  async function autenticarConTokenDirecto() {
    const token = els.apiTokenDirecto.value.trim();
    if (!token) {
      mostrarPantallaLogin("Ingresa un token API válido en el campo avanzado.");
      return;
    }
    localStorage.setItem(STORAGE_URL, obtenerBaseUrl());
    estado.token = token;
    try {
      const me = await apiFetch("/api/v1/auth/me");
      localStorage.setItem(STORAGE_TOKEN, token);
      localStorage.setItem(STORAGE_USER, me.username);
      els.apiTokenDirecto.value = "";
      entrarAlShell(me.username);
      await refrescarTodo();
      mostrarToast("Conectado mediante token API.", "ok");
    } catch (e) {
      estado.token = "";
      mostrarPantallaLogin(e.message);
    }
  }

  function cerrarSesion(motivo = "") {
    estado.token = "";
    estado.username = "";
    estado.items = [];
    estado.catalogo = [];
    localStorage.removeItem(STORAGE_TOKEN);
    mostrarVista("explorador", true);
    mostrarPantallaLogin(motivo);
  }

  /* --- METADATOS LOCALES Y AUTOGUARDADO --- */
  function leerMetadataItem(itemId) {
    return leerMapaLocal(STORAGE_META)[itemId] || { excerpt: "", coverUrl: "", featured: false, priority: 0, scheduledAt: "" };
  }

  function guardarMetadataItem(itemId, meta) {
    const mapa = leerMapaLocal(STORAGE_META);
    mapa[itemId] = meta;
    localStorage.setItem(STORAGE_META, JSON.stringify(mapa));
  }

  function capturarMetadata() {
    return {
      excerpt: els.excerpt.value.trim(),
      coverUrl: els.coverUrl.value.trim(),
      featured: Boolean(els.featured.checked),
      priority: Number(els.priority.value) || 0,
      scheduledAt: els.scheduledAt.value || "",
    };
  }

  function aplicarMetadata(meta) {
    const m = meta || {};
    els.excerpt.value = m.excerpt || "";
    els.coverUrl.value = m.coverUrl || "";
    els.featured.checked = Boolean(m.featured);
    els.priority.value = String(Number(m.priority) || 0);
    els.scheduledAt.value = m.scheduledAt || "";
    actualizarUiSeo();
  }

  function actualizarUiSeo() {
    els.contadorExcerpt.textContent = `${els.excerpt.value.length} / 160`;
    const url = els.coverUrl.value.trim();
    if (!url || !esUrlSegura(url)) {
      els.coverPreviewBox.classList.add("oculto");
      els.coverPreviewImg.removeAttribute("src");
      return;
    }
    els.coverPreviewBox.classList.remove("oculto");
    els.coverPreviewEstado.textContent = "Cargando imagen...";
    els.coverPreviewImg.src = url;
  }

  function claveAutosave() {
    return estado.editando ? estado.editando.item_id : "__new__";
  }

  function programarAutosave() {
    if (estado.soloLectura) return;
    estado.cambiosSinGuardar = true;
    window.clearTimeout(estado.timerAutosave);
    estado.timerAutosave = window.setTimeout(() => {
      const snap = {
        title: els.title.value,
        slug: els.slug.value,
        destino: els.destino.value,
        seccion: els.seccion.value,
        tags: els.tags.value,
        content: els.content.value,
        meta: capturarMetadata(),
      };
      if (!estado.editando && !snap.title.trim() && !snap.content.trim() && !snap.tags.trim()) return;
      const mapa = leerMapaLocal(STORAGE_AUTOSAVE);
      mapa[claveAutosave()] = snap;
      localStorage.setItem(STORAGE_AUTOSAVE, JSON.stringify(mapa));
      const hora = new Intl.DateTimeFormat("es-MX", { hour: "2-digit", minute: "2-digit", second: "2-digit" }).format(new Date());
      els.estadoAutosave.textContent = `Autoguardado ${hora}`;
      els.estadoAutosave.classList.remove("inactivo");
    }, 450);
  }

  function limpiarAutosave(clave) {
    const mapa = leerMapaLocal(STORAGE_AUTOSAVE);
    delete mapa[clave];
    localStorage.setItem(STORAGE_AUTOSAVE, JSON.stringify(mapa));
    estado.cambiosSinGuardar = false;
    els.estadoAutosave.textContent = "Sin cambios locales";
    els.estadoAutosave.classList.add("inactivo");
    verificarBotonRestaurar();
  }

  function verificarBotonRestaurar() {
    const hay = Boolean(!estado.editando && leerMapaLocal(STORAGE_AUTOSAVE).__new__);
    els.btnRestaurarAutosave.classList.toggle("oculto", !hay);
  }

  function restaurarAutosave() {
    const snap = leerMapaLocal(STORAGE_AUTOSAVE).__new__;
    if (!snap) return;
    els.title.value = snap.title || "";
    els.slug.value = snap.slug || "";
    estado.slugEditadoManualmente = Boolean(snap.slug);
    els.destino.value = snap.destino || "BLOG";
    sincronizarSeccionPorDestino();
    els.seccion.value = snap.seccion || els.seccion.value;
    els.tags.value = snap.tags || "";
    els.content.value = snap.content || "";
    aplicarMetadata(snap.meta);
    refrescarCamposDerivados();
    els.btnRestaurarAutosave.classList.add("oculto");
    mostrarToast("Borrador local restaurado.", "ok");
  }

  /* --- NAVEGACIÓN ENTRE EXPLORADOR Y ESTUDIO --- */
  async function mostrarVista(vista, forzar = false) {
    if (vista === "explorador" && estado.vistaActiva === "estudio" && estado.cambiosSinGuardar && !forzar) {
      const salir = await pedirConfirmacion(
        "Salir sin guardar en el servidor",
        "Tienes cambios pendientes en el editor (respaldados localmente). ¿Deseas volver al listado?",
        "Volver al listado"
      );
      if (!salir) return false;
    }

    estado.vistaActiva = vista;
    els.vistaExplorador.classList.toggle("oculto", vista !== "explorador");
    els.vistaEstudio.classList.toggle("oculto", vista !== "estudio");
    if (vista === "explorador") estado.cambiosSinGuardar = false;
    return true;
  }

  function parametrosDesdeNav(clave) {
    if (clave === "resumen") return { destino: "", seccion: "", status: "" };
    if (clave.startsWith("STATUS:")) return { destino: "", seccion: "", status: clave.split(":")[1] };
    if (clave.includes(":")) {
      const [destino, seccion] = clave.split(":");
      return { destino, seccion, status: "" };
    }
    return { destino: clave, seccion: "", status: "" };
  }

  async function seleccionarNavegacion(clave) {
    const ok = await mostrarVista("explorador");
    if (!ok) return;

    estado.navClave = clave;
    estado.offset = 0;
    const { status } = parametrosDesdeNav(clave);
    els.filtroStatus.value = status;

    const [eyebrow, titulo] = TITULOS_NAV[clave] || ["Inventario", "Contenidos"];
    els.exploradorEyebrow.textContent = eyebrow;
    els.exploradorTitulo.textContent = titulo;

    const esResumen = clave === "resumen";
    els.bloqueResumenKpis.classList.toggle("oculto", !esResumen);
    els.bloqueAtajos.classList.toggle("oculto", !esResumen);

    els.navSidebar.querySelectorAll("[data-nav]").forEach((b) => b.classList.toggle("activo", b.dataset.nav === clave));
    await cargarItems();
  }

  /* --- CARGA DE INVENTARIO Y CONTADORES --- */
  async function cargarCatalogoYContadores() {
    try {
      const datos = await apiFetch("/api/v1/items?limit=100&offset=0");
      estado.catalogo = Array.isArray(datos.items) ? datos.items : [];
      const total = Number(datos.total || 0);
      const conteo = { all: total };

      for (const item of estado.catalogo) {
        for (const k of [item.destino, `${item.destino}:${item.seccion}`, `st:${item.status}`]) {
          conteo[k] = (conteo[k] || 0) + 1;
        }
      }

      document.querySelectorAll("[data-count]").forEach((span) => {
        span.textContent = String(conteo[span.dataset.count] || 0);
      });

      els.kpiTotal.textContent = String(total);
      els.kpiPublicados.textContent = String(conteo["st:PUBLICADO"] || 0);
      els.kpiBorradores.textContent = String(conteo["st:BORRADOR"] || 0);
      els.kpiArchivados.textContent = String(conteo["st:ARCHIVADO"] || 0);
    } catch {
      // El error visible lo muestra cargarItems().
    }
  }

  function filtrarYOrdenarItems() {
    const { seccion } = parametrosDesdeNav(estado.navClave);
    const termino = (els.filtroBuscar.value || "").trim().toLowerCase();
    const orden = els.filtroOrden.value;

    const filtrados = estado.items.filter((item) => {
      if (seccion && item.seccion !== seccion) return false;
      if (!termino) return true;
      return [item.title, item.slug, item.content, (item.tags || []).join(" ")].join(" ").toLowerCase().includes(termino);
    });

    if (orden === "antiguos") {
      filtrados.sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)));
    } else if (orden === "titulo") {
      filtrados.sort((a, b) => a.title.localeCompare(b.title, "es"));
    } else {
      filtrados.sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
    }

    return filtrados;
  }

  function renderizarTabla() {
    const total = estado.total;
    const inicio = total === 0 ? 0 : estado.offset + 1;
    const fin = Math.min(total, estado.offset + estado.items.length);
    els.resumenTotal.textContent = total === 0 ? "0 registros" : `Mostrando ${inicio}-${fin} de ${total}`;

    const pagina = Math.floor(estado.offset / estado.limit) + 1;
    const paginas = Math.max(1, Math.ceil(total / estado.limit));
    els.infoPagina.textContent = `Página ${pagina} de ${paginas}`;
    els.btnPrev.disabled = estado.offset <= 0;
    els.btnNext.disabled = estado.offset + estado.limit >= total;

    const visibles = filtrarYOrdenarItems();
    if (!visibles.length) {
      els.tablaItems.innerHTML = `<tr><td colspan="5" class="estado-vacio">${
        estado.items.length ? "Ningún registro coincide con los filtros actuales." : "No hay registros en esta sección."
      }</td></tr>`;
      return;
    }

    els.tablaItems.innerHTML = visibles
      .map((item) => {
        const borrador = item.status === "BORRADOR";
        const publicado = item.status === "PUBLICADO";
        const archivado = item.status === "ARCHIVADO";
        const meta = leerMetadataItem(item.item_id);
        const ubicacion = item.destino === "BLOG" ? "Blog" : `Landing / ${item.seccion}`;
        const tagsHtml = (item.tags || [])
          .slice(0, 4)
          .map((t) => `<span class="tag-chip">${escaparHtml(t)}</span>`)
          .join("");

        return `
          <tr data-id="${escaparHtml(item.item_id)}">
            <td>
              <div class="celda-titulo">
                <span>${escaparHtml(item.title)}</span>
                ${meta.featured ? '<span class="badge-destacado">Destacado</span>' : ""}
              </div>
              <div class="celda-slug">/${escaparHtml(item.slug)}</div>
              ${tagsHtml ? `<div class="celda-tags">${tagsHtml}</div>` : ""}
            </td>
            <td class="mono-muted">${escaparHtml(ubicacion)}</td>
            <td><span class="status-badge status-${escaparHtml(item.status)}">${escaparHtml(item.status)}</span></td>
            <td class="mono-muted">${escaparHtml(formatearFecha(item.published_at || item.created_at, false))}</td>
            <td>
              <div class="celda-acciones">
                <button type="button" class="btn-accion" data-accion="editar">${archivado ? "Inspeccionar" : "Editar"}</button>
                ${borrador ? '<button type="button" class="btn-accion btn-publicar" data-accion="publicar">Publicar</button>' : ""}
                ${!archivado ? '<button type="button" class="btn-accion btn-archivar" data-accion="archivar">Archivar</button>' : ""}
                <button type="button" class="btn-accion" data-accion="duplicar">Duplicar</button>
                <button type="button" class="btn-accion btn-eliminar" data-accion="eliminar" ${
                  borrador ? "" : 'disabled title="Solo se pueden eliminar registros en estado BORRADOR"'
                }>Eliminar</button>
                ${
                  publicado && item.destino === "BLOG"
                    ? `<a class="btn-accion" href="../sitio-publico/post.html?slug=${encodeURIComponent(item.slug)}" target="_blank" rel="noopener noreferrer">Abrir</a>`
                    : ""
                }
              </div>
            </td>
          </tr>`;
      })
      .join("");
  }

  async function cargarItems() {
    const { destino } = parametrosDesdeNav(estado.navClave);
    const params = new URLSearchParams({ limit: String(estado.limit), offset: String(estado.offset) });
    if (destino) params.set("destino", destino);
    if (els.filtroStatus.value) params.set("status", els.filtroStatus.value);

    try {
      const datos = await apiFetch(`/api/v1/items?${params.toString()}`);
      estado.items = Array.isArray(datos.items) ? datos.items : [];
      estado.total = Number(datos.total || 0);
      renderizarTabla();
      renderizarTagsSugeridas();
    } catch (e) {
      els.tablaItems.innerHTML = `<tr><td colspan="5" class="estado-vacio">${escaparHtml(e.message)}</td></tr>`;
      mostrarToast(e.message, "error");
    }
  }

  async function refrescarTodo() {
    await Promise.all([cargarItems(), cargarCatalogoYContadores()]);
  }

  async function sincronizarSitioManual() {
    els.btnSincronizar.disabled = true;
    try {
      const res = await apiFetch("/api/v1/sync", { method: "POST" });
      await refrescarTodo();
      mostrarToast(`Sitio sincronizado: ${res.exported_published} publicados en contenido.json.`, "ok");
    } catch (e) {
      mostrarToast(e.message, "error");
    } finally {
      els.btnSincronizar.disabled = false;
    }
  }

  /* --- ESTUDIO DE EDICIÓN --- */
  function sincronizarSeccionPorDestino() {
    const esBlog = els.destino.value === "BLOG";
    for (const op of els.seccion.options) {
      op.disabled = esBlog ? op.value !== "NINGUNA" : op.value === "NINGUNA";
    }
    if (esBlog) els.seccion.value = "NINGUNA";
    else if (els.seccion.value === "NINGUNA") els.seccion.value = "PROYECTO";

    els.grupoModoPreviewBlog.classList.toggle("oculto", !esBlog);
  }

  function validarDisponibilidadSlug() {
    if (els.slug.disabled) return;
    const valor = els.slug.value.trim();
    if (!valor) {
      els.notaSlug.textContent = "Automático desde el título";
      els.notaSlug.className = "mono-muted";
      return;
    }
    if (!/^[a-z0-9-]+$/.test(valor)) {
      els.notaSlug.textContent = "Solo minúsculas, números y guiones";
      els.notaSlug.className = "mono-muted slug-conflicto";
      return;
    }
    const ocupado = estado.catalogo.some(
      (it) => it.slug === valor && (!estado.editando || it.item_id !== estado.editando.item_id)
    );
    els.notaSlug.textContent = ocupado ? "Slug ocupado por otro contenido" : "Slug disponible";
    els.notaSlug.className = `mono-muted ${ocupado ? "slug-conflicto" : "slug-ok"}`;
  }

  function renderizarPreviewTags() {
    const tags = parsearTags(els.tags.value);
    els.contadorTags.textContent = `${tags.length} / 20`;
    els.previewTags.innerHTML = tags
      .map((t, i) => `<span class="tag-chip">${escaparHtml(t)}<button type="button" class="tag-chip-quitar" data-quitar-tag="${i}" aria-label="Quitar ${escaparHtml(t)}">×</button></span>`)
      .join("");
  }

  function renderizarTagsSugeridas() {
    const fuente = estado.catalogo.length ? estado.catalogo : estado.items;
    const existentes = new Map();
    for (const item of fuente) {
      for (const tag of item.tags || []) {
        if (!existentes.has(tag.toLowerCase())) existentes.set(tag.toLowerCase(), tag);
      }
    }
    const actuales = new Set(parsearTags(els.tags.value).map((t) => t.toLowerCase()));
    const disponibles = Array.from(existentes.values()).filter((t) => !actuales.has(t.toLowerCase())).slice(0, 10);
    els.tagsSugeridas.innerHTML = disponibles.length
      ? disponibles.map((t) => `<button type="button" class="tag-sugerida-btn" data-agregar-tag="${escaparHtml(t)}">+ ${escaparHtml(t)}</button>`).join("")
      : "";
  }

  function actualizarMetricas() {
    const texto = els.content.value || "";
    const { palabras, minutos } = calcularLectura(texto);
    els.metricasTexto.textContent = `${palabras} palabras · ${texto.length.toLocaleString("es-MX")} caracteres · ${minutos} min de lectura`;
    if (!estado.soloLectura) {
      els.notaContent.textContent = texto.trim()
        ? "Listo para guardar o publicar."
        : "Vacío: puedes guardar borrador, pero no publicar.";
    }
  }

  function refrescarCamposDerivados() {
    els.contadorTitulo.textContent = `${els.title.value.length} / 120`;
    validarDisponibilidadSlug();
    renderizarPreviewTags();
    renderizarTagsSugeridas();
    actualizarMetricas();
    actualizarUiSeo();
    programarPreview();
  }

  /* --- VISTA PREVIA EN VIVO --- */
  function programarPreview() {
    if (estado.framePreview) return;
    estado.framePreview = window.requestAnimationFrame(() => {
      estado.framePreview = 0;
      renderizarPreview();
    });
  }

  function parsearCertificacion(contenido, tags) {
    const texto = String(contenido || "").trim();
    const marcador = "— Fecha de obtención:";
    if (texto.includes(marcador)) {
      const [emisor, fecha] = texto.split(marcador);
      return { emisor: emisor.trim(), fecha: (fecha || "").trim() };
    }
    const fechaTag = (tags || []).find((t) => /^\d{2}\/\d{2}\/\d{4}$/.test(t));
    return { emisor: texto, fecha: fechaTag || "" };
  }

  function renderizarPreview() {
    const meta = capturarMetadata();
    const doc = {
      title: els.title.value.trim(),
      destino: els.destino.value,
      seccion: els.seccion.value,
      tags: parsearTags(els.tags.value),
      content: els.content.value,
      fecha: meta.scheduledAt || (estado.editando && (estado.editando.published_at || estado.editando.created_at)) || new Date().toISOString(),
    };
    const { palabras, minutos } = calcularLectura(doc.content);
    const titulo = doc.title || "Sin título";
    const tituloHtml = escaparHtml(titulo);
    const tagsHtml = doc.tags.map((t) => `<span class="sim-tag">${escaparHtml(t)}</span>`).join("");
    let html = "";

    els.previewEtiqueta.textContent = ETIQUETAS_PREVIEW[doc.seccion] || "Vista previa";

    if (doc.destino === "BLOG" && estado.prefs.previewMode === "tarjeta") {
      const resumen = meta.excerpt || extraerResumenPlano(doc.content, 165);
      html = `
        <div class="sim-card"><div class="sim-card-info">
          <div class="sim-meta">${escaparHtml(formatearFecha(doc.fecha, false))} · ${minutos} min · ${palabras} palabras</div>
          <h3>${tituloHtml}</h3>
          <p>${escaparHtml(resumen) || '<span class="sim-vacio">Extracto automático del artículo...</span>'}</p>
          <ul class="sim-tech">${doc.tags.map((t) => `<li>${escaparHtml(t)}</li>`).join("")}</ul>
        </div></div>`;
    } else if (doc.destino === "BLOG") {
      const portada = meta.coverUrl && esUrlSegura(meta.coverUrl)
        ? `<img class="sim-cover" src="${escaparHtml(meta.coverUrl)}" alt="${tituloHtml}">`
        : "";
      html = `
        <article>
          ${portada}
          <div class="sim-meta">${escaparHtml(formatearFecha(doc.fecha, false))} · ${minutos} min de lectura · ${palabras} palabras</div>
          <h2 class="sim-titulo">${tituloHtml}</h2>
          ${meta.excerpt ? `<p class="sim-extracto">${escaparHtml(meta.excerpt)}</p>` : ""}
          ${tagsHtml ? `<div class="sim-tags">${tagsHtml}</div>` : ""}
          <div class="sim-contenido">${renderizarMarkdown(doc.content)}</div>
        </article>`;
    } else if (doc.seccion === "PROYECTO") {
      html = `
        <h2 class="sim-seccion-titulo">Mis Proyectos</h2>
        <div class="sim-card"><div class="sim-card-info">
          <h3>${tituloHtml}</h3>
          <p>${escaparHtml(doc.content) || '<span class="sim-vacio">Descripción del proyecto...</span>'}</p>
          <ul class="sim-tech">${doc.tags.map((t) => `<li>${escaparHtml(t)}</li>`).join("")}</ul>
        </div></div>`;
    } else if (doc.seccion === "EVENTO") {
      const etiqueta = doc.tags.find((t) => !/^https?:\/\//i.test(t)) || "Evento";
      const imagen = meta.coverUrl && esUrlSegura(meta.coverUrl) ? `<img src="${escaparHtml(meta.coverUrl)}" alt="${tituloHtml}">` : "";
      html = `
        <h2 class="sim-seccion-titulo">Eventos</h2>
        <div class="sim-card">
          <div class="sim-evento-img">${imagen}</div>
          <div class="sim-card-info">
            <span class="sim-evento-tag">${escaparHtml(etiqueta)}</span>
            <h3>${tituloHtml}</h3>
            <p>${escaparHtml(doc.content) || '<span class="sim-vacio">Descripción del evento...</span>'}</p>
          </div>
        </div>`;
    } else if (doc.seccion === "CERTIFICACION") {
      const cert = parsearCertificacion(doc.content, doc.tags);
      html = `
        <h2 class="sim-seccion-titulo">Certificaciones y Cursos</h2>
        <div class="sim-cert">
          <div><h3>${tituloHtml}</h3><p>${escaparHtml(cert.emisor) || "Entidad emisora"}</p></div>
          <div class="sim-cert-fecha">${escaparHtml(cert.fecha)}</div>
        </div>`;
    } else {
      html = `
        <p class="sim-hero-sub">Hola, soy Russell</p>
        <h2 class="sim-hero-titulo">Russell<br>Build. Scale. Optimize.</h2>
        <p class="sim-hero-desc">${escaparHtml(doc.content) || '<span class="sim-vacio">Texto de presentación...</span>'}</p>`;
    }

    els.previewSitio.setAttribute("data-preview-theme", estado.prefs.previewBg);
    els.previewSitio.setAttribute("data-device", estado.prefs.previewDevice);
    els.previewSitio.innerHTML = html;
  }

  /* --- HERRAMIENTAS DE REDACCIÓN --- */
  function insertarEnTextarea(reemplazo, offsetInicio = 0, offsetFin = reemplazo.length) {
    const ta = els.content;
    if (ta.disabled) return;
    const inicio = ta.selectionStart;
    const fin = ta.selectionEnd;
    ta.value = ta.value.slice(0, inicio) + reemplazo + ta.value.slice(fin);
    ta.focus();
    ta.setSelectionRange(inicio + offsetInicio, inicio + offsetFin);
    actualizarMetricas();
    programarPreview();
    programarAutosave();
  }

  function insertarMarkdown(tipo) {
    const ta = els.content;
    if (ta.disabled) return;
    const sel = ta.value.slice(ta.selectionStart, ta.selectionEnd);

    switch (tipo) {
      case "h2": { const r = `## ${sel || "Subtítulo"}`; insertarEnTextarea(r, 3, r.length); break; }
      case "h3": { const r = `### ${sel || "Sección"}`; insertarEnTextarea(r, 4, r.length); break; }
      case "bold": { const r = `**${sel || "texto en negrita"}**`; insertarEnTextarea(r, 2, r.length - 2); break; }
      case "italic": { const r = `*${sel || "texto en cursiva"}*`; insertarEnTextarea(r, 1, r.length - 1); break; }
      case "code": { const r = `\`${sel || "codigo"}\``; insertarEnTextarea(r, 1, r.length - 1); break; }
      case "codeblock": {
        const lang = els.selectLangCodigo.value || "python";
        const r = `\n\`\`\`${lang}\n${sel || "// Código aquí"}\n\`\`\`\n`;
        insertarEnTextarea(r, 5 + lang.length, r.length - 5);
        break;
      }
      case "ul": insertarEnTextarea((sel || "Elemento 1\nElemento 2").split("\n").map((l) => `- ${l.replace(/^- /, "")}`).join("\n")); break;
      case "ol": insertarEnTextarea((sel || "Primer paso\nSegundo paso").split("\n").map((l, i) => `${i + 1}. ${l.replace(/^\d+\.\s*/, "")}`).join("\n")); break;
      case "quote": { const r = `> ${sel || "Cita destacada"}`; insertarEnTextarea(r, 2, r.length); break; }
      case "link": { const e = sel || "Texto del enlace"; insertarEnTextarea(`[${e}](https://ejemplo.com)`, 1, e.length + 1); break; }
      case "table":
        insertarEnTextarea(["", "| Columna 1 | Columna 2 | Columna 3 |", "| --- | --- | --- |", "| Dato A | Dato B | Dato C |", "| Dato D | Dato E | Dato F |", ""].join("\n"));
        break;
      case "hr": insertarEnTextarea("\n---\n", 5, 5); break;
      default: break;
    }
  }

  async function aplicarPlantilla(clave) {
    if (!clave || !PLANTILLAS[clave]) return;
    if (els.content.value.trim()) {
      const ok = await pedirConfirmacion("Reemplazar contenido", "El editor ya contiene texto. ¿Reemplazarlo con la plantilla seleccionada?", "Reemplazar");
      if (!ok) {
        els.selectPlantilla.value = "";
        return;
      }
    }
    els.destino.value = clave === "BLOG" ? "BLOG" : "LANDING";
    sincronizarSeccionPorDestino();
    if (clave !== "BLOG") els.seccion.value = clave;
    els.content.value = PLANTILLAS[clave];
    els.selectPlantilla.value = "";
    refrescarCamposDerivados();
    programarAutosave();
    mostrarToast(`Plantilla de ${clave} insertada.`, "ok");
  }

  /* --- FLUJO DE CREACIÓN, EDICIÓN Y PUBLICACIÓN --- */
  function establecerSoloLectura(valor) {
    estado.soloLectura = valor;
    const controles = [els.title, els.slug, els.destino, els.seccion, els.tags, els.content, els.excerpt, els.coverUrl, els.featured, els.priority, els.scheduledAt, els.selectPlantilla, els.btnRegenerarSlug];
    controles.forEach((el) => { el.disabled = valor; });
    els.editorToolbar.querySelectorAll("button, select").forEach((el) => { el.disabled = valor; });
    els.bannerSoloLectura.classList.toggle("oculto", !valor);
    els.btnGuardar.classList.toggle("oculto", valor);
    els.btnGuardarPublicar.classList.toggle("oculto", valor);
  }

  function prepararFormularioVacio(destinoInicial = "BLOG", seccionInicial = "NINGUNA") {
    estado.editando = null;
    estado.cambiosSinGuardar = false;
    estado.slugEditadoManualmente = false;
    estado.idempotencyActual = null;
    estado.ultimaHuellaPost = null;
    establecerSoloLectura(false);

    els.editItemId.value = "";
    els.title.value = "";
    els.slug.value = "";
    els.tags.value = "";
    els.content.value = "";
    els.destino.value = destinoInicial;
    sincronizarSeccionPorDestino();
    if (destinoInicial === "LANDING" && seccionInicial !== "NINGUNA") {
      els.seccion.value = seccionInicial;
    }
    aplicarMetadata(null);
    els.panelImagen.classList.add("oculto");

    els.tituloFormulario.textContent = "Nuevo borrador";
    els.badgeModo.textContent = "BORRADOR";
    els.badgeModo.className = "status-badge status-BORRADOR";
    els.btnGuardar.textContent = "Guardar borrador";
    els.btnGuardarPublicar.classList.remove("oculto");
    els.btnDuplicarEditor.classList.add("oculto");
    els.btnArchivarEditor.classList.add("oculto");
    els.btnEliminarEditor.classList.add("oculto");
    els.btnRegenerarSlug.disabled = false;

    verificarBotonRestaurar();
    refrescarCamposDerivados();
  }

  async function iniciarNuevoContenido(destinoForzado = "", seccionForzada = "") {
    if (destinoForzado === "LANDING" && seccionForzada === "PERFIL") {
      const perfilExistente = estado.catalogo.find((it) => it.destino === "LANDING" && it.seccion === "PERFIL" && it.status !== "ARCHIVADO");
      if (perfilExistente) {
        await abrirItemEnEstudio(perfilExistente);
        return;
      }
    }

    const nav = parametrosDesdeNav(estado.navClave);
    const dst = destinoForzado || nav.destino || "BLOG";
    const sec = seccionForzada || nav.seccion || (dst === "BLOG" ? "NINGUNA" : "PROYECTO");

    const ok = await mostrarVista("estudio");
    if (!ok) return;
    prepararFormularioVacio(dst, sec);
    els.title.focus();
  }

  async function abrirItemEnEstudio(item) {
    const ok = await mostrarVista("estudio");
    if (!ok) return;

    const archivado = item.status === "ARCHIVADO";
    estado.editando = item;
    estado.cambiosSinGuardar = false;
    estado.slugEditadoManualmente = true;
    estado.idempotencyActual = null;
    estado.ultimaHuellaPost = null;
    establecerSoloLectura(false);

    els.editItemId.value = item.item_id;
    els.title.value = item.title;
    els.slug.value = item.slug;
    els.destino.value = item.destino;
    sincronizarSeccionPorDestino();
    els.seccion.value = item.seccion;
    els.tags.value = (item.tags || []).join(", ");
    els.content.value = item.content || "";
    aplicarMetadata(leerMetadataItem(item.item_id));

    const slugBloqueado = item.status === "PUBLICADO" && item.destino === "BLOG";
    els.slug.disabled = slugBloqueado;
    els.btnRegenerarSlug.disabled = slugBloqueado;
    if (slugBloqueado) {
      els.notaSlug.textContent = "Slug fijo en artículo publicado";
      els.notaSlug.className = "mono-muted";
    }

    els.tituloFormulario.textContent = archivado ? "Inspección de archivado" : "Editar contenido";
    els.badgeModo.textContent = item.status;
    els.badgeModo.className = `status-badge status-${item.status}`;
    els.btnGuardar.textContent = item.status === "PUBLICADO" ? "Guardar cambios" : "Guardar borrador";
    els.btnGuardarPublicar.classList.toggle("oculto", item.status !== "BORRADOR");
    els.btnDuplicarEditor.classList.remove("oculto");
    els.btnArchivarEditor.classList.toggle("oculto", archivado);
    els.btnEliminarEditor.classList.toggle("oculto", item.status !== "BORRADOR");
    els.btnRestaurarAutosave.classList.add("oculto");

    if (archivado) establecerSoloLectura(true);
    refrescarCamposDerivados();
    els.title.focus();
  }

  async function duplicarComoBorrador(item) {
    const ok = await mostrarVista("estudio", true);
    if (!ok) return;

    prepararFormularioVacio(item.destino, item.seccion);
    const sufijo = "-copia";
    els.title.value = `${item.title} (copia)`.slice(0, 120);
    els.slug.value = `${item.slug}`.slice(0, 160 - sufijo.length) + sufijo;
    estado.slugEditadoManualmente = true;
    els.tags.value = (item.tags || []).join(", ");
    els.content.value = item.content || "";
    aplicarMetadata(leerMetadataItem(item.item_id));
    refrescarCamposDerivados();
    programarAutosave();
    mostrarToast("Copia lista como nuevo borrador.", "ok");
    els.title.focus();
  }

  function construirPayload(exigirContenido = false) {
    const title = els.title.value.trim();
    const slug = els.slug.value.trim();
    const destino = els.destino.value;
    const seccion = els.seccion.value;
    const content = els.content.value;
    const tags = parsearTags(els.tags.value);

    if (!title) throw new Error("El título es obligatorio.");
    if (!slug || !/^[a-z0-9-]+$/.test(slug)) {
      throw new Error("El slug solo admite letras minúsculas, números y guiones.");
    }
    if (tags.length > 20) throw new Error("Se admiten como máximo 20 etiquetas.");
    for (const tag of tags) {
      if (tag.length > 40) throw new Error(`La etiqueta "${tag}" supera los 40 caracteres.`);
    }
    if ((exigirContenido || (estado.editando && estado.editando.status === "PUBLICADO")) && !content.trim()) {
      throw new Error("El contenido no puede estar vacío para publicar o actualizar un registro publicado.");
    }
    return { title, slug, destino, seccion, content, tags };
  }

  async function enviarGuardado(payload) {
    if (estado.editando) {
      return apiFetch(`/api/v1/items/${estado.editando.item_id}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });
    }
    const huella = JSON.stringify(payload);
    if (!estado.idempotencyActual || estado.ultimaHuellaPost !== huella) {
      estado.idempotencyActual = generarUuid();
      estado.ultimaHuellaPost = huella;
    }
    return apiFetch("/api/v1/items", {
      method: "POST",
      headers: { "Idempotency-Key": estado.idempotencyActual },
      body: huella,
    });
  }

  async function guardarDesdeEstudio(publicarAlTerminar) {
    if (estado.soloLectura) return;
    let payload;
    try {
      payload = construirPayload(publicarAlTerminar);
    } catch (e) {
      mostrarToast(e.message, "error");
      return;
    }

    const meta = capturarMetadata();
    const clavePrevia = claveAutosave();
    els.btnGuardar.disabled = true;
    els.btnGuardarPublicar.disabled = true;

    try {
      const eraEdicion = Boolean(estado.editando);
      let resultante = await enviarGuardado(payload);
      guardarMetadataItem(resultante.item_id, meta);

      if (publicarAlTerminar && resultante.status === "BORRADOR") {
        estado.editando = resultante;
        resultante = await apiFetch(`/api/v1/items/${resultante.item_id}/publish`, { method: "PATCH" });
        mostrarToast(`"${resultante.title}" publicado y exportado al sitio.`, "ok");
      } else if (eraEdicion) {
        mostrarToast(`Cambios guardados${resultante.status === "PUBLICADO" ? " y contenido.json actualizado" : ""}.`, "ok");
      } else {
        mostrarToast(`Borrador "${resultante.title}" creado.`, "ok");
      }

      limpiarAutosave(clavePrevia);
      await refrescarTodo();
      await abrirItemEnEstudio(resultante);
    } catch (e) {
      mostrarToast(e.message, "error");
    } finally {
      els.btnGuardar.disabled = false;
      els.btnGuardarPublicar.disabled = false;
    }
  }

  /* --- CONFIRMACIONES Y TRANSICIONES DE ESTADO --- */
  function pedirConfirmacion(titulo, texto, textoBoton = "Confirmar", peligroso = false) {
    return new Promise((resolve) => {
      estado.resolverConfirmacion = resolve;
      els.modalConfirmarTitulo.textContent = titulo;
      els.modalConfirmarTexto.textContent = texto;
      els.btnAceptarConfirmar.textContent = textoBoton;
      els.btnAceptarConfirmar.className = peligroso ? "btn-peligro" : "btn-primario";
      els.modalConfirmar.classList.remove("oculto");
    });
  }

  function cerrarConfirmacion(aceptado) {
    els.modalConfirmar.classList.add("oculto");
    if (estado.resolverConfirmacion) {
      const fn = estado.resolverConfirmacion;
      estado.resolverConfirmacion = null;
      fn(Boolean(aceptado));
    }
  }

  async function publicarItem(item) {
    if (!item.content || !item.content.trim()) {
      mostrarToast("No se puede publicar un borrador vacío. Ábrelo y redacta su contenido.", "error");
      return;
    }
    try {
      const actualizado = await apiFetch(`/api/v1/items/${item.item_id}/publish`, { method: "PATCH" });
      mostrarToast(`"${item.title}" publicado en contenido.json.`, "ok");
      await refrescarTodo();
      if (estado.vistaActiva === "estudio" && estado.editando && estado.editando.item_id === item.item_id) {
        await abrirItemEnEstudio(actualizado);
      }
    } catch (e) {
      mostrarToast(e.message, "error");
    }
  }

  async function archivarItem(item) {
    const ok = await pedirConfirmacion(
      "Archivar contenido",
      `¿Archivar "${item.title}"? Pasará a estado ARCHIVADO (inmutable) y dejará de aparecer en el sitio público.`,
      "Archivar"
    );
    if (!ok) return;
    try {
      await apiFetch(`/api/v1/items/${item.item_id}/archive`, { method: "PATCH" });
      mostrarToast(`"${item.title}" archivado y retirado del sitio.`, "ok");
      await refrescarTodo();
      if (estado.vistaActiva === "estudio" && estado.editando && estado.editando.item_id === item.item_id) {
        await mostrarVista("explorador", true);
      }
    } catch (e) {
      mostrarToast(e.message, "error");
    }
  }

  async function eliminarItem(item) {
    if (item.status !== "BORRADOR") {
      mostrarToast("Solo se pueden eliminar borradores. Usa Archivar para retirar publicaciones.", "error");
      return;
    }
    const ok = await pedirConfirmacion(
      "Eliminar borrador",
      `¿Eliminar permanentemente el borrador "${item.title}" de la base de datos?`,
      "Eliminar",
      true
    );
    if (!ok) return;
    try {
      await apiFetch(`/api/v1/items/${item.item_id}`, { method: "DELETE" });
      limpiarAutosave(item.item_id);
      mostrarToast(`Borrador "${item.title}" eliminado.`, "ok");
      if (estado.items.length === 1 && estado.offset > 0) {
        estado.offset = Math.max(0, estado.offset - estado.limit);
      }
      await refrescarTodo();
      if (estado.vistaActiva === "estudio" && estado.editando && estado.editando.item_id === item.item_id) {
        await mostrarVista("explorador", true);
      }
    } catch (e) {
      mostrarToast(e.message, "error");
    }
  }

  /* --- EVENTOS --- */
  function entradaFormulario() {
    refrescarCamposDerivados();
    programarAutosave();
  }

  function inicializarEventos() {
    /* Login */
    els.formLogin.addEventListener("submit", iniciarSesionConCredenciales);
    els.btnTogglePass.addEventListener("click", () => {
      const oculto = els.loginPassword.type === "password";
      els.loginPassword.type = oculto ? "text" : "password";
      els.btnTogglePass.textContent = oculto ? "Ocultar" : "Mostrar";
    });
    els.btnUsarToken.addEventListener("click", autenticarConTokenDirecto);
    els.btnTemaLogin.addEventListener("click", () => {
      estado.prefs.tema = estado.prefs.tema === "dark" ? "light" : "dark";
      aplicarPreferencias();
    });

    /* Sidebar y Apariencia */
    els.btnTema.addEventListener("click", () => {
      estado.prefs.tema = estado.prefs.tema === "dark" ? "light" : "dark";
      aplicarPreferencias();
    });
    els.btnPersonalizar.addEventListener("click", () => abrirDrawer(els.drawer.classList.contains("oculto")));
    els.btnCerrarDrawer.addEventListener("click", () => abrirDrawer(false));
    els.btnListoDrawer.addEventListener("click", () => abrirDrawer(false));
    els.btnCerrarSesion.addEventListener("click", () => cerrarSesion());

    els.drawer.addEventListener("click", (e) => {
      if (e.target === els.drawer) return abrirDrawer(false);
      const t = e.target.closest("[data-pref-tema]");
      if (t) { estado.prefs.tema = t.dataset.prefTema; return aplicarPreferencias(); }
      const a = e.target.closest("[data-acento]");
      if (a) { estado.prefs.acento = a.dataset.acento; return aplicarPreferencias(); }
      const f = e.target.closest("[data-pref-font]");
      if (f) { estado.prefs.font = f.dataset.prefFont; return aplicarPreferencias(); }
      const d = e.target.closest("[data-pref-densidad]");
      if (d) { estado.prefs.densidad = d.dataset.prefDensidad; return aplicarPreferencias(); }
      return undefined;
    });

    els.rangoFontSize.addEventListener("input", () => {
      estado.prefs.fontSize = Number(els.rangoFontSize.value) || 15;
      aplicarPreferencias();
    });

    els.btnResetPrefs.addEventListener("click", () => {
      estado.prefs = { ...PREFS_DEFECTO };
      aplicarPreferencias();
      mostrarToast("Apariencia restablecida.", "ok");
    });

    els.navSidebar.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-nav]");
      if (btn) seleccionarNavegacion(btn.dataset.nav);
    });

    els.btnNuevoSidebar.addEventListener("click", () => iniciarNuevoContenido());
    els.btnNuevoHeader.addEventListener("click", () => iniciarNuevoContenido());

    els.bloqueAtajos.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-crear-rapido]");
      if (!btn) return;
      const [dst, sec] = btn.dataset.crearRapido.split(":");
      iniciarNuevoContenido(dst, sec);
    });

    /* Explorador */
    els.btnSincronizar.addEventListener("click", sincronizarSitioManual);
    els.btnRecargar.addEventListener("click", refrescarTodo);
    els.filtroBuscar.addEventListener("input", renderizarTabla);
    els.filtroOrden.addEventListener("change", renderizarTabla);
    els.filtroStatus.addEventListener("change", () => { estado.offset = 0; cargarItems(); });
    els.filtroLimit.addEventListener("change", () => {
      estado.limit = Number(els.filtroLimit.value) || 50;
      estado.offset = 0;
      cargarItems();
    });
    els.btnLimpiarFiltros.addEventListener("click", () => {
      els.filtroBuscar.value = "";
      els.filtroStatus.value = "";
      els.filtroOrden.value = "recientes";
      estado.offset = 0;
      cargarItems();
    });

    els.btnPrev.addEventListener("click", () => { estado.offset = Math.max(0, estado.offset - estado.limit); cargarItems(); });
    els.btnNext.addEventListener("click", () => {
      if (estado.offset + estado.limit < estado.total) { estado.offset += estado.limit; cargarItems(); }
    });

    els.tablaItems.addEventListener("click", (e) => {
      const boton = e.target.closest("button[data-accion]");
      if (!boton || boton.disabled) return;
      const fila = boton.closest("tr[data-id]");
      if (!fila) return;
      const item = estado.items.find((it) => it.item_id === fila.dataset.id);
      if (!item) return;

      const accion = boton.dataset.accion;
      if (accion === "editar") abrirItemEnEstudio(item);
      else if (accion === "publicar") publicarItem(item);
      else if (accion === "archivar") archivarItem(item);
      else if (accion === "duplicar") duplicarComoBorrador(item);
      else if (accion === "eliminar") eliminarItem(item);
    });

    /* Estudio */
    els.btnVolverListado.addEventListener("click", () => mostrarVista("explorador"));
    els.btnToggleAjustes.addEventListener("click", () => {
      estado.prefs.mostrarAjustes = !estado.prefs.mostrarAjustes;
      aplicarPreferencias();
    });
    els.btnTogglePreview.addEventListener("click", () => {
      estado.prefs.mostrarPreview = !estado.prefs.mostrarPreview;
      aplicarPreferencias();
    });

    document.querySelectorAll("[data-tab-estudio]").forEach((btn) =>
      btn.addEventListener("click", () => {
        const tab = btn.dataset.tabEstudio;
        els.vistaEstudio.setAttribute("data-tab-movil", tab);
        document.querySelectorAll("[data-tab-estudio]").forEach((b) => b.classList.toggle("activo", b.dataset.tabEstudio === tab));
      })
    );

    document.querySelectorAll("[data-preview-mode]").forEach((b) =>
      b.addEventListener("click", () => { estado.prefs.previewMode = b.dataset.previewMode; aplicarPreferencias(); })
    );
    document.querySelectorAll("[data-preview-bg]").forEach((b) =>
      b.addEventListener("click", () => { estado.prefs.previewBg = b.dataset.previewBg; aplicarPreferencias(); })
    );
    document.querySelectorAll("[data-preview-device]").forEach((b) =>
      b.addEventListener("click", () => { estado.prefs.previewDevice = b.dataset.previewDevice; aplicarPreferencias(); })
    );

    els.title.addEventListener("input", () => {
      if (!estado.editando && !estado.slugEditadoManualmente) {
        els.slug.value = normalizarSlug(els.title.value);
      }
      entradaFormulario();
    });
    els.slug.addEventListener("input", () => {
      estado.slugEditadoManualmente = true;
      validarDisponibilidadSlug();
      programarAutosave();
    });
    els.btnRegenerarSlug.addEventListener("click", () => {
      if (els.slug.disabled) return;
      els.slug.value = normalizarSlug(els.title.value);
      estado.slugEditadoManualmente = false;
      validarDisponibilidadSlug();
      programarAutosave();
    });
    els.destino.addEventListener("change", () => { sincronizarSeccionPorDestino(); entradaFormulario(); });
    els.seccion.addEventListener("change", entradaFormulario);
    els.tags.addEventListener("input", entradaFormulario);
    els.tags.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); renderizarPreviewTags(); } });

    els.previewTags.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-quitar-tag]");
      if (!btn || estado.soloLectura) return;
      const actuales = parsearTags(els.tags.value);
      actuales.splice(Number(btn.dataset.quitarTag), 1);
      els.tags.value = actuales.join(", ");
      entradaFormulario();
    });

    els.tagsSugeridas.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-agregar-tag]");
      if (!btn || estado.soloLectura) return;
      const actuales = parsearTags(els.tags.value);
      if (actuales.length >= 20) return mostrarToast("Máximo 20 etiquetas permitidas.", "error");
      actuales.push(btn.dataset.agregarTag);
      els.tags.value = actuales.join(", ");
      entradaFormulario();
      return undefined;
    });

    els.editorToolbar.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-md]");
      if (btn) insertarMarkdown(btn.dataset.md);
    });

    els.btnToggleImagen.addEventListener("click", () => {
      const oculto = els.panelImagen.classList.toggle("oculto");
      if (!oculto) els.imgUrl.focus();
    });
    els.btnCancelarImagen.addEventListener("click", () => els.panelImagen.classList.add("oculto"));
    els.btnInsertarImagen.addEventListener("click", () => {
      const url = els.imgUrl.value.trim();
      if (!esUrlSegura(url)) return mostrarToast("Ingresa una URL válida (http://, https:// o /).", "error");
      insertarEnTextarea(`![${els.imgAlt.value.trim() || "Imagen"}](${url})`);
      els.imgUrl.value = "";
      els.imgAlt.value = "";
      els.panelImagen.classList.add("oculto");
      return undefined;
    });

    els.btnCopiarMd.addEventListener("click", async () => {
      if (!navigator.clipboard) return;
      await navigator.clipboard.writeText(els.content.value || "");
      mostrarToast("Markdown copiado al portapapeles.", "ok");
    });

    els.btnResetForm.addEventListener("click", async () => {
      if (estado.editando) {
        const ok = await pedirConfirmacion("Descartar edición", "¿Limpiar el editor y comenzar un nuevo borrador vacío?", "Limpiar");
        if (!ok) return;
      }
      limpiarAutosave(claveAutosave());
      prepararFormularioVacio(els.destino.value, els.seccion.value);
    });

    els.selectPlantilla.addEventListener("change", (e) => aplicarPlantilla(e.target.value));

    els.content.addEventListener("input", () => {
      actualizarMetricas();
      programarPreview();
      programarAutosave();
    });

    els.content.addEventListener("keydown", (e) => {
      if (e.key === "Tab") {
        e.preventDefault();
        insertarEnTextarea("  ", 2, 2);
        return;
      }
      if (!(e.ctrlKey || e.metaKey)) return;
      const k = e.key.toLowerCase();
      if (k === "b") { e.preventDefault(); insertarMarkdown("bold"); }
      else if (k === "i") { e.preventDefault(); insertarMarkdown("italic"); }
      else if (k === "k") { e.preventDefault(); insertarMarkdown("link"); }
      else if (k === "s") { e.preventDefault(); guardarDesdeEstudio(false); }
    });

    els.excerpt.addEventListener("input", () => { actualizarUiSeo(); programarPreview(); programarAutosave(); });
    els.coverUrl.addEventListener("input", () => { actualizarUiSeo(); programarPreview(); programarAutosave(); });
    els.coverPreviewImg.addEventListener("load", () => { els.coverPreviewEstado.textContent = "Imagen válida"; });
    els.coverPreviewImg.addEventListener("error", () => { els.coverPreviewEstado.textContent = "No se pudo cargar la URL"; });
    [els.featured, els.priority, els.scheduledAt].forEach((el) =>
      el.addEventListener("input", () => { programarPreview(); programarAutosave(); })
    );

    els.btnRestaurarAutosave.addEventListener("click", restaurarAutosave);
    els.btnGuardar.addEventListener("click", () => guardarDesdeEstudio(false));
    els.btnGuardarPublicar.addEventListener("click", () => guardarDesdeEstudio(true));
    els.btnDuplicarEditor.addEventListener("click", () => { if (estado.editando) duplicarComoBorrador(estado.editando); });
    els.btnArchivarEditor.addEventListener("click", () => { if (estado.editando) archivarItem(estado.editando); });
    els.btnEliminarEditor.addEventListener("click", () => { if (estado.editando) eliminarItem(estado.editando); });

    els.btnCerrarConfirmar.addEventListener("click", () => cerrarConfirmacion(false));
    els.btnCancelarConfirmar.addEventListener("click", () => cerrarConfirmacion(false));
    els.btnAceptarConfirmar.addEventListener("click", () => cerrarConfirmacion(true));
    els.modalConfirmar.addEventListener("click", (e) => { if (e.target === els.modalConfirmar) cerrarConfirmacion(false); });

    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      if (!els.modalConfirmar.classList.contains("oculto")) cerrarConfirmacion(false);
      if (!els.drawer.classList.contains("oculto")) abrirDrawer(false);
    });
  }

  async function restaurarSesionInicial() {
    const params = new URLSearchParams(window.location.search);
    const apiParam = (params.get("api") || "").trim().replace(/\/+$/, "");
    if (apiParam && /^https?:\/\//i.test(apiParam)) {
      localStorage.setItem(STORAGE_URL, apiParam);
    }

    const urlConfig =
      window.CMS_CONFIG && typeof window.CMS_CONFIG.apiBaseUrl === "string"
        ? window.CMS_CONFIG.apiBaseUrl.trim().replace(/\/+$/, "")
        : "";
    const urlGuardada = localStorage.getItem(STORAGE_URL);
    const tokenGuardado = localStorage.getItem(STORAGE_TOKEN);
    const userGuardado = localStorage.getItem(STORAGE_USER);

    const esHostRemoto =
      window.location.hostname &&
      window.location.hostname !== "localhost" &&
      window.location.hostname !== "127.0.0.1";

    if (urlGuardada && !(esHostRemoto && /127\.0\.0\.1|localhost/i.test(urlGuardada) && urlConfig)) {
      els.apiUrl.value = urlGuardada;
    } else if (urlConfig) {
      els.apiUrl.value = urlConfig;
    }

    // Despertar preventivamente el servicio gratuito de Render al abrir la pantalla de login
    if (/^https?:\/\//i.test(els.apiUrl.value) && !/127\.0\.0\.1|localhost/i.test(els.apiUrl.value)) {
      fetch(`${els.apiUrl.value.replace(/\/+$/, "")}/health`, { mode: "cors", cache: "no-store" }).catch(() => {});
    }

    if (esHostRemoto && /127\.0\.0\.1|localhost/i.test(els.apiUrl.value)) {
      const detalleAvanzado = document.querySelector(".login-avanzado");
      if (detalleAvanzado) detalleAvanzado.open = true;
    }

    if (userGuardado) els.loginUsername.value = userGuardado;

    if (!tokenGuardado) {
      mostrarPantallaLogin();
      return;
    }

    estado.token = tokenGuardado;
    try {
      const sesion = await apiFetch("/api/v1/auth/me");
      entrarAlShell(sesion.username);
      await refrescarTodo();
    } catch {
      estado.token = "";
    }
  }

  function iniciar() {
    cargarPreferencias();
    estado.limit = Number(els.filtroLimit.value) || 50;
    sincronizarSeccionPorDestino();
    inicializarEventos();
    aplicarPreferencias();
    prepararFormularioVacio();
    restaurarSesionInicial();
  }

  iniciar();
})();
