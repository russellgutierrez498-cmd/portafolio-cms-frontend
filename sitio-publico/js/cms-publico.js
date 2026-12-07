(function (global) {
  "use strict";

  const RUTA_CONTENIDO = "./data/contenido.json";

  function obtenerUrlApiPublica() {
    const host = (global.location && global.location.hostname) || "";
    const esLocal = !host || host === "localhost" || host === "127.0.0.1";

    try {
      const guardada = (localStorage.getItem("cms_admin_api_url") || "").trim().replace(/\/+$/, "");
      if (esLocal && /localhost|127\.0\.0\.1/i.test(guardada)) {
        return "";
      }
      if (!esLocal && /^https?:\/\//i.test(guardada) && !/localhost|127\.0\.0\.1/i.test(guardada)) {
        return guardada;
      }
    } catch {
      /* sin acceso a localStorage */
    }

    const cfg =
      global.CMS_CONFIG && typeof global.CMS_CONFIG.apiBaseUrl === "string"
        ? global.CMS_CONFIG.apiBaseUrl.trim().replace(/\/+$/, "")
        : "";
    return cfg;
  }

  async function cargarContenido() {
    const apiBase = obtenerUrlApiPublica();
    if (apiBase) {
      const controlador = typeof AbortController !== "undefined" ? new AbortController() : null;
      const timer = controlador ? setTimeout(() => controlador.abort(), 5500) : null;
      try {
        const resRemota = await fetch(`${apiBase}/api/v1/public/contenido.json`, {
          cache: "no-store",
          signal: controlador ? controlador.signal : undefined,
        });
        if (resRemota.ok) {
          return await resRemota.json();
        }
      } catch {
        /* Si Render Free está en cold start (>5.5s), despertarlo en segundo plano y servir JSON estático al instante */
        fetch(`${apiBase}/health`, { mode: "cors", cache: "no-store" }).catch(() => {});
      } finally {
        if (timer) clearTimeout(timer);
      }
    }

    const respuesta = await fetch(RUTA_CONTENIDO, { cache: "no-store" });
    if (!respuesta.ok) {
      throw new Error(`HTTP ${respuesta.status} al cargar ${RUTA_CONTENIDO}`);
    }
    return respuesta.json();
  }

  function obtenerArticulos(datos) {
    if (datos && Array.isArray(datos.articulos)) {
      return datos.articulos;
    }
    if (datos && Array.isArray(datos.items)) {
      return datos.items.filter(
        (item) => item && item.destino === "BLOG" && item.status === "PUBLICADO"
      );
    }
    return [];
  }

  function escaparHtml(texto) {
    return String(texto ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatearFecha(iso) {
    if (!iso) return "Sin fecha";
    const fecha = new Date(iso);
    if (Number.isNaN(fecha.getTime())) return String(iso);
    return new Intl.DateTimeFormat("es-MX", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(fecha);
  }

  function calcularEstadisticas(texto) {
    const limpio = String(texto ?? "").trim();
    if (!limpio) return { palabras: 0, minutos: 1 };
    const palabras = limpio.split(/\s+/).length;
    return { palabras, minutos: Math.max(1, Math.ceil(palabras / 200)) };
  }

  function calcularLectura(texto) {
    return calcularEstadisticas(texto).minutos;
  }

  function extraerResumen(markdown, maxCaracteres = 175) {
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

    if (plano.length <= maxCaracteres) return plano;
    const recorte = plano.slice(0, maxCaracteres);
    const ultimoEspacio = recorte.lastIndexOf(" ");
    return (ultimoEspacio > 80 ? recorte.slice(0, ultimoEspacio) : recorte) + "...";
  }

  function slugSeccion(texto, vistos) {
    const base =
      String(texto ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || "seccion";
    const n = (vistos.get(base) || 0) + 1;
    vistos.set(base, n);
    return n === 1 ? `sec-${base}` : `sec-${base}-${n}`;
  }

  function esUrlSegura(url) {
    const limpia = String(url ?? "").trim();
    return /^(https?:\/\/|\/|#)/i.test(limpia);
  }

  function formatearInline(textoEscapado) {
    const tokens = [];
    let salida = textoEscapado.replace(/`([^`]+)`/g, (_, codigo) => {
      tokens.push(`<code>${codigo}</code>`);
      return `\u0000TOK${tokens.length - 1}\u0000`;
    });

    salida = salida.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_, alt, url) => {
      const decodificada = url.replace(/&amp;/g, "&").trim();
      if (!esUrlSegura(decodificada)) return alt;
      tokens.push(`<img src="${escaparHtml(decodificada)}" alt="${alt}" loading="lazy">`);
      return `\u0000TOK${tokens.length - 1}\u0000`;
    });

    salida = salida.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, etiqueta, url) => {
      const decodificada = url.replace(/&amp;/g, "&").trim();
      if (!esUrlSegura(decodificada)) return etiqueta;
      const esExterna = /^https?:\/\//i.test(decodificada);
      const attrs = esExterna ? ' target="_blank" rel="noopener noreferrer"' : "";
      return `<a href="${escaparHtml(decodificada)}"${attrs}>${etiqueta}</a>`;
    });

    salida = salida
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[^*])\*([^*]+)\*(?!\*)/g, "$1<em>$2</em>");

    return salida.replace(/\u0000TOK(\d+)\u0000/g, (_, idx) => tokens[Number(idx)]);
  }

  function parsearFilaTabla(linea) {
    return linea
      .trim()
      .replace(/^\|/, "")
      .replace(/\|$/, "")
      .split("|")
      .map((c) => c.trim());
  }

  function esSeparadorTabla(linea) {
    const celdas = parsearFilaTabla(linea);
    return celdas.length > 0 && celdas.every((c) => /^:?-{3,}:?$/.test(c));
  }

  function compilarMarkdown(markdown) {
    const normalizado = String(markdown ?? "").replace(/\r\n/g, "\n").trim();
    if (!normalizado) {
      return { html: "<p>Este artículo no tiene contenido disponible.</p>", indice: [] };
    }

    const bloques = [];
    const indice = [];
    const vistos = new Map();
    const lineas = normalizado.split("\n");
    let i = 0;

    while (i < lineas.length) {
      const linea = lineas[i];

      if (!linea.trim()) {
        i += 1;
        continue;
      }

      if (linea.trim().startsWith("```")) {
        const lenguaje = linea.trim().slice(3).trim() || "codigo";
        const codigoLineas = [];
        i += 1;
        while (i < lineas.length && !lineas[i].trim().startsWith("```")) {
          codigoLineas.push(escaparHtml(lineas[i]));
          i += 1;
        }
        i += 1;
        bloques.push(
          `<div class="code-block">` +
            `<div class="code-header"><span class="code-lang">${escaparHtml(lenguaje)}</span>` +
            `<button type="button" class="code-copy-btn" data-copy-code>Copiar</button></div>` +
            `<pre><code>${codigoLineas.join("\n")}</code></pre>` +
          `</div>`
        );
        continue;
      }

      if (/^---+$/.test(linea.trim())) {
        bloques.push("<hr>");
        i += 1;
        continue;
      }

      if (
        linea.includes("|") &&
        i + 1 < lineas.length &&
        lineas[i + 1].includes("|") &&
        esSeparadorTabla(lineas[i + 1])
      ) {
        const cabeceras = parsearFilaTabla(linea);
        i += 2;
        const filas = [];
        while (i < lineas.length && lineas[i].includes("|") && lineas[i].trim()) {
          filas.push(parsearFilaTabla(lineas[i]));
          i += 1;
        }
        const ths = cabeceras.map((c) => `<th>${formatearInline(escaparHtml(c))}</th>`).join("");
        const trs = filas
          .map(
            (f) =>
              `<tr>${cabeceras
                .map((_, k) => `<td>${formatearInline(escaparHtml(f[k] || ""))}</td>`)
                .join("")}</tr>`
          )
          .join("");
        bloques.push(`<div class="tabla-wrap"><table><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table></div>`);
        continue;
      }

      const matchTitulo = linea.match(/^(#{1,4})\s+(.+)$/);
      if (matchTitulo) {
        const nivel = Math.min(4, Math.max(2, matchTitulo[1].length));
        const textoLimpio = matchTitulo[2].trim();
        const id = slugSeccion(textoLimpio, vistos);
        if (nivel <= 3) {
          indice.push({ id, texto: textoLimpio.replace(/[`*_]/g, ""), nivel });
        }
        bloques.push(`<h${nivel} id="${escaparHtml(id)}">${formatearInline(escaparHtml(textoLimpio))}</h${nivel}>`);
        i += 1;
        continue;
      }

      if (linea.trimStart().startsWith(">")) {
        const cita = [];
        while (i < lineas.length && lineas[i].trimStart().startsWith(">")) {
          cita.push(formatearInline(escaparHtml(lineas[i].replace(/^\s*>\s?/, ""))));
          i += 1;
        }
        bloques.push(`<blockquote><p>${cita.join("<br>")}</p></blockquote>`);
        continue;
      }

      if (/^\s*[-*+]\s+/.test(linea)) {
        const items = [];
        while (i < lineas.length && /^\s*[-*+]\s+/.test(lineas[i])) {
          const textoItem = lineas[i].replace(/^\s*[-*+]\s+/, "");
          items.push(`<li>${formatearInline(escaparHtml(textoItem))}</li>`);
          i += 1;
        }
        bloques.push(`<ul>${items.join("")}</ul>`);
        continue;
      }

      if (/^\s*\d+\.\s+/.test(linea)) {
        const items = [];
        while (i < lineas.length && /^\s*\d+\.\s+/.test(lineas[i])) {
          const textoItem = lineas[i].replace(/^\s*\d+\.\s+/, "");
          items.push(`<li>${formatearInline(escaparHtml(textoItem))}</li>`);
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

    return { html: bloques.join("\n"), indice };
  }

  function renderizarMarkdown(markdown) {
    return compilarMarkdown(markdown).html;
  }

  function reportarVisitaEstatica() {
    const apiBase = obtenerUrlApiPublica();
    if (!apiBase) return;
    const ruta = ((global.location && global.location.pathname) || "").toLowerCase();
    let pagina = "landing";
    if (ruta.includes("blog.html")) pagina = "blog";
    else if (ruta.includes("post.html")) pagina = "post";
    else if (ruta.includes("cms.html")) pagina = "cms_landing";

    fetch(`${apiBase}/api/v1/public/metrics/hit?page=${encodeURIComponent(pagina)}`, {
      method: "POST",
      mode: "cors",
      keepalive: true,
    }).catch(() => {});
  }

  reportarVisitaEstatica();

  global.CmsPublico = {
    cargarContenido,
    obtenerArticulos,
    escaparHtml,
    formatearFecha,
    calcularEstadisticas,
    calcularLectura,
    extraerResumen,
    compilarMarkdown,
    renderizarMarkdown,
  };
})(window);
