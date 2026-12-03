(function (global) {
  "use strict";

  const RUTA_CONTENIDO = "./data/contenido.json";

  async function cargarContenido() {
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

  function calcularLectura(texto) {
    const limpio = String(texto ?? "").trim();
    if (!limpio) return 1;
    const palabras = limpio.split(/\s+/).length;
    return Math.max(1, Math.ceil(palabras / 200));
  }

  function extraerResumen(markdown, maxCaracteres = 175) {
    const plano = String(markdown ?? "")
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/`([^`]+)`/g, "$1")
      .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
      .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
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
    return (ultimoEspacio > 80 ? recorte.slice(0, ultimoEspacio) : recorte) + "…";
  }

  function esUrlSegura(url) {
    const limpia = url.trim();
    return (
      limpia.startsWith("https://") ||
      limpia.startsWith("http://") ||
      limpia.startsWith("/") ||
      limpia.startsWith("#")
    );
  }

  function formatearInline(textoEscapado) {
    const codigos = [];
    let salida = textoEscapado.replace(/`([^`]+)`/g, (_, codigo) => {
      const indice = codigos.length;
      codigos.push(`<code>${codigo}</code>`);
      return `\u0000CODE${indice}\u0000`;
    });

    salida = salida.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (completo, etiqueta, url) => {
      const decodificada = url.replace(/&amp;/g, "&");
      if (!esUrlSegura(decodificada)) return etiqueta;
      const esExterna = decodificada.startsWith("http://") || decodificada.startsWith("https://");
      const attrs = esExterna ? ' target="_blank" rel="noopener noreferrer"' : "";
      return `<a href="${escaparHtml(decodificada)}"${attrs}>${etiqueta}</a>`;
    });

    salida = salida
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[^*])\*([^*]+)\*(?!\*)/g, "$1<em>$2</em>");

    return salida.replace(/\u0000CODE(\d+)\u0000/g, (_, idx) => codigos[Number(idx)]);
  }

  function renderizarMarkdown(markdown) {
    const normalizado = String(markdown ?? "").replace(/\r\n/g, "\n").trim();
    if (!normalizado) return "<p>Este artículo no tiene contenido disponible.</p>";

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
        const codigoLineas = [];
        i += 1;
        while (i < lineas.length && !lineas[i].trim().startsWith("```")) {
          codigoLineas.push(escaparHtml(lineas[i]));
          i += 1;
        }
        i += 1;
        bloques.push(`<pre><code>${codigoLineas.join("\n")}</code></pre>`);
        continue;
      }

      if (/^---+$/.test(linea.trim())) {
        bloques.push("<hr>");
        i += 1;
        continue;
      }

      const matchTitulo = linea.match(/^(#{1,4})\s+(.+)$/);
      if (matchTitulo) {
        const nivel = Math.min(4, Math.max(2, matchTitulo[1].length));
        bloques.push(`<h${nivel}>${formatearInline(escaparHtml(matchTitulo[2].trim()))}</h${nivel}>`);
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

    return bloques.join("\n");
  }

  global.CmsPublico = {
    cargarContenido,
    obtenerArticulos,
    escaparHtml,
    formatearFecha,
    calcularLectura,
    extraerResumen,
    renderizarMarkdown,
  };
})(window);
