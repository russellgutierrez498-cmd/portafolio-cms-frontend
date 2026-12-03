(function () {
  "use strict";

  const STORAGE_URL = "cms_admin_api_url";
  const STORAGE_TOKEN = "cms_admin_api_token";
  const STORAGE_PREFS = "cms_admin_prefs_v3";
  const STORAGE_AUTOSAVE = "cms_admin_autosave_v1";
  const STORAGE_META = "cms_admin_meta_v1";

  const ACENTOS = {
    sky: { dark: ["#38bdf8", "#0ea5e9", "rgba(56, 189, 248, 0.14)"], light: ["#0284c7", "#0369a1", "rgba(2, 132, 199, 0.11)"] },
    emerald: { dark: ["#34d399", "#10b981", "rgba(52, 211, 153, 0.14)"], light: ["#059669", "#047857", "rgba(5, 150, 105, 0.11)"] },
    violet: { dark: ["#a78bfa", "#8b5cf6", "rgba(167, 139, 250, 0.16)"], light: ["#7c3aed", "#6d28d9", "rgba(124, 58, 237, 0.11)"] },
    amber: { dark: ["#fbbf24", "#f59e0b", "rgba(251, 191, 36, 0.14)"], light: ["#d97706", "#b45309", "rgba(217, 119, 6, 0.11)"] },
    rose: { dark: ["#f472b6", "#ec4899", "rgba(244, 114, 182, 0.15)"], light: ["#db2777", "#be185d", "rgba(219, 39, 119, 0.11)"] },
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
    enfoque: false,
    previewBg: "dark",
    previewDevice: "desktop",
  };

  const PLANTILLAS = {
    BLOG: [
      "## Contexto del problema",
      "",
      "Describe qué motivó este artículo y qué aprenderá el lector.",
      "",
      "## Solución implementada",
      "",
      "- **Punto clave 1**: detalle técnico.",
      "- **Punto clave 2**: decisión de arquitectura.",
      "",
      "```python",
      "def ejemplo():",
      '    return "Hola CMS"',
      "```",
      "",
      "> Conclusión o aprendizaje principal.",
    ].join("\n"),
    PROYECTO: "Aplicación web desarrollada para resolver [problema]. Incluye [funcionalidad principal] e integración con [tecnología clave].",
    EVENTO: "Participación en [nombre del evento], enfocada en [temática] y el desarrollo de [resultado].",
    CERTIFICACION: "Entidad emisora — Fecha de obtención: DD/MM/AAAA",
    PERFIL: "Soy estudiante de Ingeniería en Software en [universidad]. Me especializo en [áreas] buscando construir software claro, eficiente y escalable.",
  };

  const ETIQUETAS_SECCION = {
    NINGUNA: "Blog · Artículo",
    PERFIL: "Landing · Perfil",
    PROYECTO: "Landing · Proyecto",
    EVENTO: "Landing · Evento",
    CERTIFICACION: "Landing · Certificación",
  };

  const estado = {
    items: [],
    total: 0,
    limit: 50,
    offset: 0,
    nav: { destino: "", seccion: "" },
    statusFiltro: "",
    editando: null,
    soloLectura: false,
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
    app: $("app"),
    btnTema: $("btn-tema"),
    iconoTema: $("icono-tema"),
    textoTema: $("texto-tema"),
    btnPersonalizar: $("btn-personalizar"),
    btnModoEnfoque: $("btn-modo-enfoque"),
    estadoConexion: $("estado-conexion"),

    drawer: $("drawer-personalizacion"),
    btnCerrarDrawer: $("btn-cerrar-drawer"),
    btnListoDrawer: $("btn-listo-drawer"),
    btnResetPrefs: $("btn-reset-prefs"),
    rangoFontSize: $("rango-font-size"),
    valorFontSize: $("valor-font-size"),

    conexionBox: $("conexion-box"),
    authResumen: $("auth-resumen"),
    apiUrl: $("api-url"),
    apiToken: $("api-token"),
    btnToggleToken: $("btn-toggle-token"),
    btnConectar: $("btn-conectar"),
    btnLimpiarToken: $("btn-limpiar-token"),

    panelContenidos: $("panel-contenidos"),
    panelAjustes: $("panel-ajustes"),
    btnNuevo: $("btn-nuevo"),
    navContenidos: $("nav-contenidos"),
    chipsEstado: $("chips-estado"),
    filtroBuscar: $("filtro-buscar"),
    filtroLimit: $("filtro-limit"),
    resumenTotal: $("resumen-total"),
    btnRecargar: $("btn-recargar"),
    listaItems: $("lista-items"),
    btnPrev: $("btn-prev-pagina"),
    btnNext: $("btn-next-pagina"),
    infoPagina: $("info-pagina"),

    btnRestaurarAutosave: $("btn-restaurar-autosave"),
    badgeModo: $("badge-modo"),
    slug: $("campo-slug"),
    notaSlug: $("nota-slug"),
    btnRegenerarSlug: $("btn-regenerar-slug"),
    destino: $("campo-destino"),
    seccion: $("campo-seccion"),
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

    tituloFormulario: $("titulo-formulario"),
    estadoAutosave: $("estado-autosave"),
    editItemId: $("edit-item-id"),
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
    content: $("campo-content"),
    metricasTexto: $("metricas-texto"),
    notaContent: $("nota-content"),

    btnGuardar: $("btn-guardar"),
    btnGuardarPublicar: $("btn-guardar-publicar"),
    btnArchivarEditor: $("btn-archivar-editor"),
    btnDuplicarEditor: $("btn-duplicar-editor"),
    btnEliminarEditor: $("btn-eliminar-editor"),
    btnResetForm: $("btn-reset-form"),

    previewEtiqueta: $("preview-etiqueta"),
    previewSitio: $("preview-sitio"),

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

  function esUrlSegura(url) {
    const limpia = String(url ?? "").trim();
    return /^(https?:\/\/|\/|#)/i.test(limpia);
  }

  function mostrarToast(mensaje, tipo = "info") {
    const toast = document.createElement("div");
    toast.className = `toast ${tipo === "ok" ? "toast-ok" : tipo === "error" ? "toast-error" : ""}`;
    toast.textContent = mensaje;
    els.toastContainer.appendChild(toast);
    window.setTimeout(() => toast.remove(), 4500);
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
    if (!normalizado) return '<p class="sim-vacio">Empieza a escribir para ver el contenido renderizado aquí.</p>';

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

  /* --- PREFERENCIAS Y TEMA --- */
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
      if (typeof g.enfoque === "boolean") estado.prefs.enfoque = g.enfoque;
      if (g.previewBg === "dark" || g.previewBg === "light") estado.prefs.previewBg = g.previewBg;
      if (g.previewDevice === "desktop" || g.previewDevice === "mobile") estado.prefs.previewDevice = g.previewDevice;
    } catch {
      // Se mantienen los valores por defecto.
    }
  }

  function aplicarPreferencias() {
    const p = estado.prefs;
    const raiz = document.documentElement;

    raiz.setAttribute("data-theme", p.tema);
    els.iconoTema.textContent = p.tema === "dark" ? "☀️" : "🌙";
    els.textoTema.textContent = p.tema === "dark" ? "Claro" : "Oscuro";

    const paleta = ACENTOS[p.acento][p.tema];
    raiz.style.setProperty("--acento", paleta[0]);
    raiz.style.setProperty("--acento-hover", paleta[1]);
    raiz.style.setProperty("--acento-suave", paleta[2]);
    raiz.style.setProperty("--editor-font", TIPOGRAFIAS[p.font]);
    raiz.style.setProperty("--editor-font-size", `${p.fontSize}px`);

    els.rangoFontSize.value = String(p.fontSize);
    els.valorFontSize.textContent = `${p.fontSize}px`;
    document.body.classList.toggle("densidad-compacta", p.densidad === "compacta");
    document.body.classList.toggle("workspace-enfoque", p.enfoque);
    els.btnModoEnfoque.classList.toggle("activo", p.enfoque);

    document.querySelectorAll("[data-pref-tema]").forEach((b) => b.classList.toggle("activo", b.dataset.prefTema === p.tema));
    document.querySelectorAll("[data-acento]").forEach((b) => b.classList.toggle("activo", b.dataset.acento === p.acento));
    document.querySelectorAll("[data-pref-font]").forEach((b) => b.classList.toggle("activo", b.dataset.prefFont === p.font));
    document.querySelectorAll("[data-pref-densidad]").forEach((b) => b.classList.toggle("activo", b.dataset.prefDensidad === p.densidad));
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

  /* --- METADATOS SEO LOCALES --- */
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

  /* --- AUTOGUARDADO --- */
  function claveAutosave() {
    return estado.editando ? estado.editando.item_id : "__new__";
  }

  function programarAutosave() {
    if (estado.soloLectura) return;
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
        guardadoEn: new Date().toISOString(),
      };
      if (!estado.editando && !snap.title.trim() && !snap.content.trim() && !snap.tags.trim()) return;
      const mapa = leerMapaLocal(STORAGE_AUTOSAVE);
      mapa[claveAutosave()] = snap;
      localStorage.setItem(STORAGE_AUTOSAVE, JSON.stringify(mapa));
      const hora = new Intl.DateTimeFormat("es-MX", { hour: "2-digit", minute: "2-digit", second: "2-digit" }).format(new Date());
      els.estadoAutosave.textContent = `● Autoguardado local ${hora}`;
      els.estadoAutosave.classList.remove("inactivo");
    }, 450);
  }

  function limpiarAutosave(clave) {
    const mapa = leerMapaLocal(STORAGE_AUTOSAVE);
    delete mapa[clave];
    localStorage.setItem(STORAGE_AUTOSAVE, JSON.stringify(mapa));
    els.estadoAutosave.textContent = "Sin cambios pendientes";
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
    mostrarToast("Borrador autoguardado restaurado.", "ok");
  }

  /* --- API --- */
  function obtenerBaseUrl() {
    return (els.apiUrl.value || "http://127.0.0.1:8000").trim().replace(/\/+$/, "");
  }

  function obtenerToken() {
    return (els.apiToken.value || "").trim();
  }

  function actualizarEstadoConexion(texto, clase) {
    els.estadoConexion.textContent = texto;
    els.estadoConexion.className = `estado-pill ${clase}`;
    els.authResumen.textContent = texto;
  }

  function extraerMensajeError(cuerpo, status) {
    if (cuerpo && typeof cuerpo === "object") {
      if (typeof cuerpo.detail === "string") return `Error ${status}: ${cuerpo.detail}`;
      if (Array.isArray(cuerpo.detail)) {
        const mensajes = cuerpo.detail
          .map((d) => {
            const loc = Array.isArray(d.loc) ? d.loc.slice(1).join(".") : "";
            return loc ? `${loc}: ${d.msg}` : d.msg;
          })
          .filter(Boolean);
        if (mensajes.length) return `Error ${status}: ${mensajes.join(" | ")}`;
      }
    }
    return `Error HTTP ${status}`;
  }

  async function apiFetch(ruta, opciones = {}) {
    const token = obtenerToken();
    if (!token) {
      actualizarEstadoConexion("Falta token", "estado-error");
      els.conexionBox.open = true;
      throw new Error("Ingresa el Bearer Token en 'Conexión API' antes de consultar.");
    }

    localStorage.setItem(STORAGE_URL, obtenerBaseUrl());
    localStorage.setItem(STORAGE_TOKEN, token);

    const headers = { Authorization: `Bearer ${token}`, ...(opciones.headers || {}) };
    if (opciones.body !== undefined && !headers["Content-Type"]) {
      headers["Content-Type"] = "application/json; charset=utf-8";
    }

    let respuesta;
    try {
      respuesta = await fetch(`${obtenerBaseUrl()}${ruta}`, { ...opciones, headers });
    } catch {
      actualizarEstadoConexion("API sin conexión", "estado-error");
      throw new Error("No se pudo conectar con FastAPI. Verifica que Uvicorn esté activo.");
    }

    if (respuesta.status === 401) actualizarEstadoConexion("401 No autorizado", "estado-error");
    else if (respuesta.ok) actualizarEstadoConexion("Conectado", "estado-ok");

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

  async function cargarContadores() {
    try {
      const datos = await apiFetch("/api/v1/items?limit=100&offset=0");
      const conteo = { all: Number(datos.total || 0), "st:ALL": Number(datos.total || 0) };
      for (const item of datos.items || []) {
        const claves = [
          item.destino,
          `${item.destino}:${item.seccion}`,
          `st:${item.status}`,
        ];
        for (const k of claves) conteo[k] = (conteo[k] || 0) + 1;
      }
      document.querySelectorAll("[data-count]").forEach((span) => {
        span.textContent = String(conteo[span.dataset.count] || 0);
      });
    } catch {
      // El error visible lo reporta cargarItems().
    }
  }

  /* --- NAVEGACIÓN Y LISTADO --- */
  function claveNavActual() {
    if (estado.nav.seccion) return `${estado.nav.destino}:${estado.nav.seccion}`;
    return estado.nav.destino || "all";
  }

  function marcarNavegacion() {
    const clave = claveNavActual();
    els.navContenidos.querySelectorAll("[data-nav]").forEach((b) => b.classList.toggle("activo", b.dataset.nav === clave));
    els.chipsEstado.querySelectorAll("[data-status]").forEach((b) => b.classList.toggle("activo", b.dataset.status === estado.statusFiltro));
  }

  function itemsVisibles() {
    const termino = (els.filtroBuscar.value || "").trim().toLowerCase();
    return estado.items.filter((item) => {
      if (estado.nav.seccion && item.seccion !== estado.nav.seccion) return false;
      if (!termino) return true;
      return [item.title, item.slug, item.content, (item.tags || []).join(" ")].join(" ").toLowerCase().includes(termino);
    });
  }

  function renderizarItems() {
    marcarNavegacion();
    const total = estado.total;
    const inicio = total === 0 ? 0 : estado.offset + 1;
    const fin = Math.min(total, estado.offset + estado.items.length);
    els.resumenTotal.textContent = total === 0 ? "0 registros" : `Mostrando ${inicio}-${fin} de ${total}`;

    const pagina = Math.floor(estado.offset / estado.limit) + 1;
    const paginas = Math.max(1, Math.ceil(total / estado.limit));
    els.infoPagina.textContent = `Página ${pagina} de ${paginas}`;
    els.btnPrev.disabled = estado.offset <= 0;
    els.btnNext.disabled = estado.offset + estado.limit >= total;

    const visibles = itemsVisibles();
    if (!visibles.length) {
      els.listaItems.innerHTML = `<div class="estado-vacio">${
        estado.items.length ? "Ningún registro coincide con la búsqueda o sección." : "No hay contenido en esta vista. Usa «+ Nuevo contenido»."
      }</div>`;
      return;
    }

    els.listaItems.innerHTML = visibles
      .map((item) => {
        const borrador = item.status === "BORRADOR";
        const publicado = item.status === "PUBLICADO";
        const archivado = item.status === "ARCHIVADO";
        const enEdicion = estado.editando && estado.editando.item_id === item.item_id;
        const meta = leerMetadataItem(item.item_id);
        const lugar = item.destino === "BLOG" ? "Blog" : `Landing · ${item.seccion}`;
        return `
          <article class="item-card${enEdicion ? " en-edicion" : ""}" data-id="${escaparHtml(item.item_id)}" data-accion="editar">
            <div class="item-top">
              <div>
                <h3 class="item-titulo">${escaparHtml(item.title)} ${meta.featured ? '<span class="badge-destacado">★</span>' : ""}</h3>
                <div class="item-slug">/${escaparHtml(item.slug)}</div>
              </div>
              <span class="status-badge status-${escaparHtml(item.status)}">${escaparHtml(item.status)}</span>
            </div>
            <div class="item-meta">
              <span>${escaparHtml(lugar)}</span>
              <span>${escaparHtml(formatearFecha(item.published_at || item.created_at, false))}</span>
            </div>
            <div class="item-acciones">
              <button type="button" class="btn-accion" data-accion="editar">${archivado ? "Ver" : "Editar"}</button>
              <button type="button" class="btn-accion" data-accion="duplicar">Duplicar</button>
              ${borrador ? '<button type="button" class="btn-accion btn-publicar" data-accion="publicar">Publicar</button>' : ""}
              ${!archivado ? '<button type="button" class="btn-accion btn-archivar" data-accion="archivar">Archivar</button>' : ""}
              <button type="button" class="btn-accion btn-eliminar" data-accion="eliminar" ${
                borrador ? "" : 'disabled title="La API solo elimina borradores. Usa Archivar para retirar contenido publicado."'
              }>Eliminar</button>
              ${
                publicado && item.destino === "BLOG"
                  ? `<a class="btn-accion" href="../sitio-publico/post.html?slug=${encodeURIComponent(item.slug)}" target="_blank" rel="noopener noreferrer">Ver ↗</a>`
                  : ""
              }
            </div>
          </article>`;
      })
      .join("");
  }

  async function cargarItems() {
    const params = new URLSearchParams({ limit: String(estado.limit), offset: String(estado.offset) });
    if (estado.nav.destino) params.set("destino", estado.nav.destino);
    if (estado.statusFiltro) params.set("status", estado.statusFiltro);
    marcarNavegacion();

    try {
      const datos = await apiFetch(`/api/v1/items?${params.toString()}`);
      estado.items = Array.isArray(datos.items) ? datos.items : [];
      estado.total = Number(datos.total || 0);
      renderizarItems();
      renderizarTagsSugeridas();
    } catch (error) {
      els.listaItems.innerHTML = `<div class="estado-vacio">${escaparHtml(error.message)}</div>`;
      mostrarToast(error.message, "error");
    }
  }

  async function refrescarTodo() {
    await Promise.all([cargarItems(), cargarContadores()]);
  }

  /* --- CAMPOS DEL EDITOR --- */
  function sincronizarSeccionPorDestino() {
    const esBlog = els.destino.value === "BLOG";
    for (const opcion of els.seccion.options) {
      opcion.disabled = esBlog ? opcion.value !== "NINGUNA" : opcion.value === "NINGUNA";
    }
    if (esBlog) els.seccion.value = "NINGUNA";
    else if (els.seccion.value === "NINGUNA") els.seccion.value = "PROYECTO";
  }

  function renderizarPreviewTags() {
    const tags = parsearTags(els.tags.value);
    els.contadorTags.textContent = `${tags.length} / 20`;
    els.previewTags.innerHTML = tags
      .map((t, i) => `<span class="tag-chip">${escaparHtml(t)}<button type="button" class="tag-chip-quitar" data-quitar-tag="${i}" aria-label="Quitar ${escaparHtml(t)}">×</button></span>`)
      .join("");
  }

  function renderizarTagsSugeridas() {
    const existentes = new Map();
    for (const item of estado.items) {
      for (const tag of item.tags || []) {
        if (!existentes.has(tag.toLowerCase())) existentes.set(tag.toLowerCase(), tag);
      }
    }
    const actuales = new Set(parsearTags(els.tags.value).map((t) => t.toLowerCase()));
    const disponibles = Array.from(existentes.values()).filter((t) => !actuales.has(t.toLowerCase())).slice(0, 12);
    els.tagsSugeridas.innerHTML = disponibles.length
      ? '<span class="mono-muted">Sugeridas:</span>' +
        disponibles.map((t) => `<button type="button" class="tag-sugerida-btn" data-agregar-tag="${escaparHtml(t)}">+ ${escaparHtml(t)}</button>`).join("")
      : "";
  }

  function actualizarMetricas() {
    const texto = els.content.value || "";
    const { palabras, minutos } = calcularLectura(texto);
    els.metricasTexto.textContent = `${palabras} palabras · ${texto.length.toLocaleString("es-MX")} caracteres · ~${minutos} min de lectura`;
  }

  function refrescarCamposDerivados() {
    els.contadorTitulo.textContent = `${els.title.value.length} / 120`;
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
    const { minutos } = calcularLectura(doc.content);
    const titulo = doc.title || "Sin título";
    const tituloHtml = escaparHtml(titulo);
    const tagsHtml = doc.tags.map((t) => `<span class="sim-tag">${escaparHtml(t)}</span>`).join("");
    let html = "";

    els.previewEtiqueta.textContent = ETIQUETAS_SECCION[doc.seccion] || "Vista previa";

    if (doc.destino === "BLOG") {
      const portada = meta.coverUrl && esUrlSegura(meta.coverUrl)
        ? `<img class="sim-cover" src="${escaparHtml(meta.coverUrl)}" alt="${tituloHtml}">`
        : "";
      html = `
        <article>
          ${portada}
          <div class="sim-meta">${escaparHtml(formatearFecha(doc.fecha, false))} · ${minutos} min de lectura</div>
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

  /* --- HERRAMIENTAS MARKDOWN --- */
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
      case "quote": { const r = `> ${sel || "Cita o nota destacada"}`; insertarEnTextarea(r, 2, r.length); break; }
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
      const ok = await pedirConfirmacion("Reemplazar contenido", "El editor ya tiene texto. ¿Reemplazarlo con la plantilla seleccionada?", "Reemplazar");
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
    mostrarToast(`Plantilla de ${clave} aplicada.`, "ok");
  }

  /* --- ESTADO DEL EDITOR --- */
  function establecerSoloLectura(valor) {
    estado.soloLectura = valor;
    const bloqueables = [els.title, els.slug, els.destino, els.seccion, els.tags, els.content, els.excerpt, els.coverUrl, els.featured, els.priority, els.scheduledAt, els.selectPlantilla, els.btnRegenerarSlug];
    bloqueables.forEach((el) => { el.disabled = valor; });
    els.editorToolbar.querySelectorAll("button, select").forEach((el) => { el.disabled = valor; });
    els.bannerSoloLectura.classList.toggle("oculto", !valor);
    els.btnGuardar.classList.toggle("oculto", valor);
    els.btnGuardarPublicar.classList.toggle("oculto", valor);
  }

  function resetearCampos() {
    els.editItemId.value = "";
    els.title.value = "";
    els.slug.value = "";
    els.tags.value = "";
    els.content.value = "";
    els.destino.value = "BLOG";
    sincronizarSeccionPorDestino();
    aplicarMetadata(null);
    els.panelImagen.classList.add("oculto");
  }

  function configurarBotonesParaNuevo() {
    els.tituloFormulario.textContent = "Nuevo borrador";
    els.badgeModo.textContent = "BORRADOR";
    els.badgeModo.className = "status-badge status-BORRADOR";
    els.btnGuardar.textContent = "Guardar Borrador";
    els.btnGuardarPublicar.classList.remove("oculto");
    els.btnArchivarEditor.classList.add("oculto");
    els.btnDuplicarEditor.classList.add("oculto");
    els.btnEliminarEditor.classList.add("oculto");
    els.notaSlug.textContent = "Se genera del título";
    els.notaContent.textContent = "Opcional en borrador; obligatorio al publicar.";
    els.btnRegenerarSlug.disabled = false;
  }

  function limpiarFormulario(limpiarRespaldo = false) {
    const clavePrevia = claveAutosave();
    estado.editando = null;
    estado.slugEditadoManualmente = false;
    estado.idempotencyActual = null;
    estado.ultimaHuellaPost = null;
    establecerSoloLectura(false);
    resetearCampos();
    configurarBotonesParaNuevo();

    if (limpiarRespaldo) limpiarAutosave(clavePrevia);
    else verificarBotonRestaurar();

    refrescarCamposDerivados();
    renderizarItems();
  }

  function cargarItemEnFormulario(item) {
    const archivado = item.status === "ARCHIVADO";
    estado.editando = item;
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
    els.notaSlug.textContent = slugBloqueado ? "Bloqueado: slug SEO inmutable" : "Solo minúsculas, números y guiones";

    els.tituloFormulario.textContent = archivado ? "Contenido archivado" : "Editar contenido";
    els.badgeModo.textContent = item.status;
    els.badgeModo.className = `status-badge status-${item.status}`;
    els.btnGuardar.textContent = item.status === "PUBLICADO" ? "Guardar Cambios" : "Guardar Borrador";
    els.btnGuardarPublicar.classList.toggle("oculto", item.status !== "BORRADOR");
    els.btnArchivarEditor.classList.toggle("oculto", archivado);
    els.btnDuplicarEditor.classList.remove("oculto");
    els.btnEliminarEditor.classList.toggle("oculto", item.status !== "BORRADOR");
    els.notaContent.textContent = item.status === "PUBLICADO" ? "Al guardar se regenera contenido.json." : "Opcional en borrador; obligatorio al publicar.";
    els.btnRestaurarAutosave.classList.add("oculto");

    if (archivado) establecerSoloLectura(true);

    refrescarCamposDerivados();
    renderizarItems();
    cambiarVistaMovil("editor");
    els.title.focus();
  }

  function nuevoContenido() {
    limpiarFormulario(false);
    if (estado.nav.destino === "LANDING") {
      els.destino.value = "LANDING";
      sincronizarSeccionPorDestino();
      if (estado.nav.seccion) els.seccion.value = estado.nav.seccion;
    }
    refrescarCamposDerivados();
    cambiarVistaMovil("editor");
    els.title.focus();
  }

  function duplicarComoBorrador(item) {
    limpiarFormulario(false);
    const sufijo = "-copia";
    els.title.value = `${item.title} (copia)`.slice(0, 120);
    els.slug.value = `${item.slug}`.slice(0, 160 - sufijo.length) + sufijo;
    estado.slugEditadoManualmente = true;
    els.destino.value = item.destino;
    sincronizarSeccionPorDestino();
    els.seccion.value = item.seccion;
    els.tags.value = (item.tags || []).join(", ");
    els.content.value = item.content || "";
    aplicarMetadata(leerMetadataItem(item.item_id));
    refrescarCamposDerivados();
    programarAutosave();
    mostrarToast("Copia cargada como nuevo borrador.", "ok");
    cambiarVistaMovil("editor");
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
    if (!slug || !/^[a-z0-9-]+$/.test(slug)) throw new Error("El slug solo admite minúsculas, números y guiones (^[a-z0-9-]+$).");
    if (tags.length > 20) throw new Error("Se admiten como máximo 20 etiquetas.");
    for (const tag of tags) {
      if (tag.length > 40) throw new Error(`La etiqueta "${tag}" supera los 40 caracteres.`);
    }
    if ((exigirContenido || (estado.editando && estado.editando.status === "PUBLICADO")) && !content.trim()) {
      throw new Error("El contenido no puede estar vacío para publicar o actualizar un ítem publicado (422).");
    }
    return { title, slug, destino, seccion, content, tags };
  }

  async function guardarItemActual(payload) {
    if (estado.editando) {
      return apiFetch(`/api/v1/items/${estado.editando.item_id}`, { method: "PUT", body: JSON.stringify(payload) });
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

  async function guardar(publicarAlTerminar) {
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
      const guardado = await guardarItemActual(payload);
      guardarMetadataItem(guardado.item_id, meta);

      if (publicarAlTerminar && guardado.status === "BORRADOR") {
        estado.editando = guardado;
        await apiFetch(`/api/v1/items/${guardado.item_id}/publish`, { method: "PATCH" });
        mostrarToast(`"${guardado.title}" publicado y exportado a contenido.json.`, "ok");
      } else if (eraEdicion) {
        mostrarToast(`Contenido actualizado${guardado.status === "PUBLICADO" ? " y contenido.json regenerado" : ""}.`, "ok");
      } else {
        mostrarToast(`Borrador "${guardado.title}" guardado.`, "ok");
      }

      limpiarAutosave(clavePrevia);
      limpiarFormulario(true);
      await refrescarTodo();
    } catch (e) {
      mostrarToast(e.message, "error");
    } finally {
      els.btnGuardar.disabled = false;
      els.btnGuardarPublicar.disabled = false;
    }
  }

  /* --- CONFIRMACIONES --- */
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
      const resolver = estado.resolverConfirmacion;
      estado.resolverConfirmacion = null;
      resolver(Boolean(aceptado));
    }
  }

  /* --- ACCIONES POR ESTADO --- */
  async function publicarItem(item) {
    if (!item.content || !item.content.trim()) {
      mostrarToast("No se puede publicar con contenido vacío (422). Edítalo primero.", "error");
      return;
    }
    try {
      await apiFetch(`/api/v1/items/${item.item_id}/publish`, { method: "PATCH" });
      mostrarToast(`"${item.title}" publicado y contenido.json actualizado.`, "ok");
      if (estado.editando && estado.editando.item_id === item.item_id) limpiarFormulario(true);
      await refrescarTodo();
    } catch (e) {
      mostrarToast(e.message, "error");
    }
  }

  async function archivarItem(item) {
    const ok = await pedirConfirmacion(
      "Archivar contenido",
      `¿Archivar "${item.title}"? Pasará a ARCHIVADO (terminal e inmutable) y desaparecerá del sitio público.`,
      "Archivar definitivamente"
    );
    if (!ok) return;
    try {
      await apiFetch(`/api/v1/items/${item.item_id}/archive`, { method: "PATCH" });
      mostrarToast(`"${item.title}" archivado y retirado del sitio público.`, "ok");
      if (estado.editando && estado.editando.item_id === item.item_id) limpiarFormulario(true);
      await refrescarTodo();
    } catch (e) {
      mostrarToast(e.message, "error");
    }
  }

  async function eliminarItem(item) {
    if (item.status !== "BORRADOR") {
      mostrarToast("La API solo elimina borradores (409). Usa Archivar para retirar contenido publicado.", "error");
      return;
    }
    const ok = await pedirConfirmacion("Eliminar borrador", `¿Eliminar definitivamente el borrador "${item.title}"? No se puede deshacer.`, "Eliminar", true);
    if (!ok) return;
    try {
      await apiFetch(`/api/v1/items/${item.item_id}`, { method: "DELETE" });
      mostrarToast(`Borrador "${item.title}" eliminado.`, "ok");
      limpiarAutosave(item.item_id);
      if (estado.editando && estado.editando.item_id === item.item_id) limpiarFormulario(true);
      if (estado.items.length === 1 && estado.offset > 0) estado.offset = Math.max(0, estado.offset - estado.limit);
      await refrescarTodo();
    } catch (e) {
      mostrarToast(e.message, "error");
    }
  }

  /* --- NAVEGACIÓN MÓVIL Y PANELES --- */
  function cambiarVistaMovil(vista) {
    els.app.setAttribute("data-vista", vista);
    document.querySelectorAll(".vista-tabs [data-vista]").forEach((b) => b.classList.toggle("activo", b.dataset.vista === vista));
  }

  function cambiarPanelIzquierdo(panel) {
    els.panelContenidos.classList.toggle("oculto", panel !== "contenidos");
    els.panelAjustes.classList.toggle("oculto", panel !== "ajustes");
    document.querySelectorAll("[data-izq]").forEach((b) => b.classList.toggle("activo", b.dataset.izq === panel));
  }

  /* --- EVENTOS --- */
  function entradaDocumento() {
    refrescarCamposDerivados();
    programarAutosave();
  }

  function inicializarEventos() {
    els.btnTema.addEventListener("click", () => {
      estado.prefs.tema = estado.prefs.tema === "dark" ? "light" : "dark";
      aplicarPreferencias();
    });

    els.btnPersonalizar.addEventListener("click", () => abrirDrawer(els.drawer.classList.contains("oculto")));
    els.btnCerrarDrawer.addEventListener("click", () => abrirDrawer(false));
    els.btnListoDrawer.addEventListener("click", () => abrirDrawer(false));
    els.btnModoEnfoque.addEventListener("click", () => {
      estado.prefs.enfoque = !estado.prefs.enfoque;
      aplicarPreferencias();
    });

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
      mostrarToast("Preferencias visuales restauradas.", "ok");
    });

    document.querySelectorAll("[data-preview-bg]").forEach((b) =>
      b.addEventListener("click", () => { estado.prefs.previewBg = b.dataset.previewBg; aplicarPreferencias(); })
    );
    document.querySelectorAll("[data-preview-device]").forEach((b) =>
      b.addEventListener("click", () => { estado.prefs.previewDevice = b.dataset.previewDevice; aplicarPreferencias(); })
    );
    document.querySelectorAll(".vista-tabs [data-vista]").forEach((b) =>
      b.addEventListener("click", () => cambiarVistaMovil(b.dataset.vista))
    );
    document.querySelectorAll("[data-izq]").forEach((b) =>
      b.addEventListener("click", () => cambiarPanelIzquierdo(b.dataset.izq))
    );

    els.btnToggleToken.addEventListener("click", () => {
      const oculto = els.apiToken.type === "password";
      els.apiToken.type = oculto ? "text" : "password";
      els.btnToggleToken.textContent = oculto ? "Ocultar" : "Ver";
    });
    els.btnConectar.addEventListener("click", () => { estado.offset = 0; refrescarTodo(); });
    els.btnLimpiarToken.addEventListener("click", () => {
      localStorage.removeItem(STORAGE_TOKEN);
      els.apiToken.value = "";
      estado.items = [];
      estado.total = 0;
      actualizarEstadoConexion("Desconectado", "estado-pendiente");
      document.querySelectorAll("[data-count]").forEach((s) => { s.textContent = "—"; });
      els.resumenTotal.textContent = "0 registros";
      els.listaItems.innerHTML = '<div class="estado-vacio">Sesión limpiada. Ingresa un Bearer Token para consultar la API.</div>';
    });

    els.btnNuevo.addEventListener("click", nuevoContenido);

    els.navContenidos.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-nav]");
      if (!btn) return;
      const [destino, seccion] = btn.dataset.nav === "all" ? ["", ""] : btn.dataset.nav.split(":");
      estado.nav = { destino: destino || "", seccion: seccion || "" };
      estado.offset = 0;
      cargarItems();
    });

    els.chipsEstado.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-status]");
      if (!btn) return;
      estado.statusFiltro = btn.dataset.status;
      estado.offset = 0;
      cargarItems();
    });

    els.filtroBuscar.addEventListener("input", renderizarItems);
    els.filtroLimit.addEventListener("change", () => {
      estado.limit = Number(els.filtroLimit.value) || 50;
      estado.offset = 0;
      cargarItems();
    });
    els.btnRecargar.addEventListener("click", refrescarTodo);
    els.btnPrev.addEventListener("click", () => { estado.offset = Math.max(0, estado.offset - estado.limit); cargarItems(); });
    els.btnNext.addEventListener("click", () => {
      if (estado.offset + estado.limit < estado.total) { estado.offset += estado.limit; cargarItems(); }
    });

    els.listaItems.addEventListener("click", (e) => {
      if (e.target.closest("a")) return;
      const card = e.target.closest(".item-card[data-id]");
      if (!card) return;
      const item = estado.items.find((it) => it.item_id === card.dataset.id);
      if (!item) return;
      const boton = e.target.closest("button[data-accion]");
      if (boton && boton.disabled) return;
      const accion = boton ? boton.dataset.accion : "editar";
      if (accion === "editar") cargarItemEnFormulario(item);
      else if (accion === "duplicar") duplicarComoBorrador(item);
      else if (accion === "publicar") publicarItem(item);
      else if (accion === "archivar") archivarItem(item);
      else if (accion === "eliminar") eliminarItem(item);
    });

    els.title.addEventListener("input", () => {
      if (!estado.editando && !estado.slugEditadoManualmente) els.slug.value = normalizarSlug(els.title.value);
      entradaDocumento();
    });
    els.slug.addEventListener("input", () => { estado.slugEditadoManualmente = true; programarAutosave(); });
    els.btnRegenerarSlug.addEventListener("click", () => {
      if (els.slug.disabled) return;
      els.slug.value = normalizarSlug(els.title.value);
      estado.slugEditadoManualmente = false;
      programarAutosave();
    });
    els.destino.addEventListener("change", () => { sincronizarSeccionPorDestino(); entradaDocumento(); });
    els.seccion.addEventListener("change", entradaDocumento);
    els.tags.addEventListener("input", entradaDocumento);
    els.tags.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); renderizarPreviewTags(); } });

    els.previewTags.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-quitar-tag]");
      if (!btn || estado.soloLectura) return;
      const actuales = parsearTags(els.tags.value);
      actuales.splice(Number(btn.dataset.quitarTag), 1);
      els.tags.value = actuales.join(", ");
      entradaDocumento();
    });

    els.tagsSugeridas.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-agregar-tag]");
      if (!btn || estado.soloLectura) return;
      const actuales = parsearTags(els.tags.value);
      if (actuales.length >= 20) return mostrarToast("Se admiten como máximo 20 etiquetas.", "error");
      actuales.push(btn.dataset.agregarTag);
      els.tags.value = actuales.join(", ");
      entradaDocumento();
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
    els.selectPlantilla.addEventListener("change", (e) => aplicarPlantilla(e.target.value));

    els.content.addEventListener("input", () => {
      actualizarMetricas();
      programarPreview();
      programarAutosave();
    });
    els.content.addEventListener("keydown", (e) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const k = e.key.toLowerCase();
      if (k === "b") { e.preventDefault(); insertarMarkdown("bold"); }
      else if (k === "i") { e.preventDefault(); insertarMarkdown("italic"); }
      else if (k === "k") { e.preventDefault(); insertarMarkdown("link"); }
      else if (k === "s") { e.preventDefault(); guardar(false); }
    });

    els.excerpt.addEventListener("input", () => { actualizarUiSeo(); programarPreview(); programarAutosave(); });
    els.coverUrl.addEventListener("input", () => { actualizarUiSeo(); programarPreview(); programarAutosave(); });
    els.coverPreviewImg.addEventListener("load", () => { els.coverPreviewEstado.textContent = "Imagen cargada correctamente"; });
    els.coverPreviewImg.addEventListener("error", () => { els.coverPreviewEstado.textContent = "No se pudo cargar la imagen"; });
    [els.featured, els.priority, els.scheduledAt].forEach((el) =>
      el.addEventListener("input", () => { programarPreview(); programarAutosave(); })
    );

    els.btnRestaurarAutosave.addEventListener("click", restaurarAutosave);

    els.btnGuardar.addEventListener("click", () => guardar(false));
    els.btnGuardarPublicar.addEventListener("click", () => guardar(true));
    els.btnArchivarEditor.addEventListener("click", () => { if (estado.editando) archivarItem(estado.editando); });
    els.btnDuplicarEditor.addEventListener("click", () => { if (estado.editando) duplicarComoBorrador(estado.editando); });
    els.btnEliminarEditor.addEventListener("click", () => { if (estado.editando) eliminarItem(estado.editando); });
    els.btnResetForm.addEventListener("click", () => limpiarFormulario(true));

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

  function iniciar() {
    cargarPreferencias();
    estado.limit = Number(els.filtroLimit.value) || 50;

    const urlGuardada = localStorage.getItem(STORAGE_URL);
    const tokenGuardado = localStorage.getItem(STORAGE_TOKEN);
    if (urlGuardada) els.apiUrl.value = urlGuardada;
    if (tokenGuardado) els.apiToken.value = tokenGuardado;
    else els.conexionBox.open = true;

    sincronizarSeccionPorDestino();
    inicializarEventos();
    aplicarPreferencias();
    configurarBotonesParaNuevo();
    refrescarCamposDerivados();
    verificarBotonRestaurar();

    if (tokenGuardado) refrescarTodo();
  }

  iniciar();
})();
