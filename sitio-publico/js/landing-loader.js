(function (global) {
  "use strict";

  const IMAGENES_EVENTOS_POR_SLUG = {
    "global-tech-hackathon-2025":
      "https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=600&q=80",
    "speaker-en-devfest":
      "https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=600&q=80",
  };

  const IMAGEN_EVENTO_DEFECTO =
    "https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=600&q=80";

  function obtenerHelpers() {
    if (global.CmsPublico) {
      return global.CmsPublico;
    }
    return {
      async cargarContenido() {
        const res = await fetch("./data/contenido.json", { cache: "no-store" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      },
      escaparHtml(texto) {
        return String(texto ?? "")
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/"/g, "&quot;")
          .replace(/'/g, "&#39;");
      },
      formatearFecha(iso) {
        if (!iso) return "";
        const fecha = new Date(iso);
        if (Number.isNaN(fecha.getTime())) return String(iso);
        return new Intl.DateTimeFormat("es-MX", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
        }).format(fecha);
      },
    };
  }

  function renderizarPerfil(perfil) {
    if (!perfil || typeof perfil !== "object") return;

    const descEl = document.querySelector("#sobre-mi .hero-descripcion");
    if (descEl && perfil.content && perfil.content.trim()) {
      descEl.textContent = perfil.content.trim();
    }

    if (perfil.title && perfil.title.trim()) {
      document.title = perfil.title.trim();
    }
  }

  function renderizarProyectos(proyectos, escaparHtml) {
    const gridEl = document.querySelector("#proyectos .proyectos-grid");
    if (!gridEl || !Array.isArray(proyectos)) return;

    if (!proyectos.length) {
      gridEl.innerHTML = `
        <div class="estado-mensaje">
          <p>No hay proyectos publicados en este momento.</p>
        </div>
      `;
      return;
    }

    gridEl.innerHTML = proyectos
      .map((proyecto) => {
        const tags = Array.isArray(proyecto.tags) ? proyecto.tags : [];
        const tagsHtml = tags.map((tag) => `<li>${escaparHtml(tag)}</li>`).join("");
        return `
          <div class="proyecto-card">
            <div class="proyecto-info">
              <h3 class="proyecto-titulo">${escaparHtml(proyecto.title)}</h3>
              <p class="proyecto-desc">${escaparHtml(proyecto.content)}</p>
              <ul class="proyecto-tech">${tagsHtml}</ul>
            </div>
          </div>
        `;
      })
      .join("");
  }

  function obtenerImagenEvento(evento) {
    const tags = Array.isArray(evento.tags) ? evento.tags : [];
    const tagUrl = tags.find((t) => /^https?:\/\//i.test(String(t).trim()));
    if (tagUrl) return tagUrl.trim();
    if (evento.slug && IMAGENES_EVENTOS_POR_SLUG[evento.slug]) {
      return IMAGENES_EVENTOS_POR_SLUG[evento.slug];
    }
    return IMAGEN_EVENTO_DEFECTO;
  }

  function renderizarEventos(eventos, escaparHtml) {
    const gridEl = document.querySelector("#eventos .eventos-grid");
    if (!gridEl || !Array.isArray(eventos)) return;

    if (!eventos.length) {
      gridEl.innerHTML = `
        <div class="estado-mensaje">
          <p>No hay eventos publicados en este momento.</p>
        </div>
      `;
      return;
    }

    gridEl.innerHTML = eventos
      .map((evento) => {
        const tags = Array.isArray(evento.tags) ? evento.tags : [];
        const etiqueta = tags.find((t) => !/^https?:\/\//i.test(String(t).trim())) || "Evento";
        const imagen = obtenerImagenEvento(evento);

        return `
          <div class="evento-card">
            <div class="evento-contenedor-img">
              <img class="evento-img" src="${escaparHtml(imagen)}" alt="${escaparHtml(evento.title)}" loading="lazy">
            </div>
            <div class="evento-info">
              <span class="evento-tag">${escaparHtml(etiqueta)}</span>
              <h3 class="evento-titulo">${escaparHtml(evento.title)}</h3>
              <p class="evento-desc">${escaparHtml(evento.content)}</p>
            </div>
          </div>
        `;
      })
      .join("");
  }

  function extraerDetalleCertificacion(cert, formatearFecha) {
    const texto = String(cert.content ?? "").trim();
    const tags = Array.isArray(cert.tags) ? cert.tags : [];
    const fechaEnTag = tags.find((t) => /^\d{2}\/\d{2}\/\d{4}$/.test(String(t).trim()));

    const marcador = "— Fecha de obtención:";
    if (texto.includes(marcador)) {
      const [emisor, fechaTexto] = texto.split(marcador);
      return {
        emisor: emisor.trim(),
        fecha: (fechaTexto || fechaEnTag || formatearFecha(cert.published_at || cert.created_at)).trim(),
      };
    }

    return {
      emisor: texto || tags[0] || "Certificación",
      fecha: fechaEnTag || formatearFecha(cert.published_at || cert.created_at),
    };
  }

  function renderizarCertificaciones(certificaciones, escaparHtml, formatearFecha) {
    const listaEl = document.querySelector("#certificaciones .cert-lista");
    if (!listaEl || !Array.isArray(certificaciones)) return;

    if (!certificaciones.length) {
      listaEl.innerHTML = `
        <div class="estado-mensaje">
          <p>No hay certificaciones publicadas en este momento.</p>
        </div>
      `;
      return;
    }

    listaEl.innerHTML = certificaciones
      .map((cert) => {
        const { emisor, fecha } = extraerDetalleCertificacion(cert, formatearFecha);
        return `
          <div class="cert-item">
            <div class="cert-info">
              <h3>${escaparHtml(cert.title)}</h3>
              <p>${escaparHtml(emisor)}</p>
            </div>
            <div class="cert-fecha">${escaparHtml(fecha)}</div>
          </div>
        `;
      })
      .join("");
  }

  async function inicializarLanding() {
    const { cargarContenido, escaparHtml, formatearFecha } = obtenerHelpers();

    try {
      const datos = await cargarContenido();
      if (!datos || typeof datos !== "object") return;

      renderizarPerfil(datos.perfil);
      renderizarProyectos(datos.proyectos, escaparHtml);
      renderizarEventos(datos.eventos, escaparHtml);
      renderizarCertificaciones(datos.certificaciones, escaparHtml, formatearFecha);
    } catch (error) {
      // Mantiene el HTML estático original como respaldo si no hay servidor HTTP o JSON disponible.
      console.warn("Landing en modo estático de respaldo:", error);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", inicializarLanding);
  } else {
    inicializarLanding();
  }
})(window);
