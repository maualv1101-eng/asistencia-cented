(function () {
  "use strict";

  var DEFAULT_TITLE = "GRUPO CENTED ACADEMY PRO EDUCATION";
  var DEFAULT_SLOGAN = "DEPARTAMENTO DE SISTEMAS INFORMÁTICOS";
  var KEY_PREFIX = "cented_aviso_sesion_";

  function $(id) { return document.getElementById(id); }

  function backendUrl() {
    return (typeof SCRIPT_URL === "string") ? SCRIPT_URL : "";
  }

  function leerVisto(version) {
    try { return sessionStorage.getItem(KEY_PREFIX + version) === "1"; } catch (e) { return false; }
  }

  function marcarVisto(version) {
    try { sessionStorage.setItem(KEY_PREFIX + version, "1"); } catch (e) {  }
  }

  var HOSTS_MEDIA_PERMITIDOS = [
    "lh3.googleusercontent.com",
    "drive.google.com",
    "grupocented.fyi",
    "www.youtube.com",
    "youtube.com",
    "youtu.be",
    "m.youtube.com",
    "youtube-nocookie.com"
  ];

  function esUrlHttpsPermitida(url) {
    if (!url || typeof url !== "string") return "";
    try {
      var u = new URL(url.trim());
      if (u.protocol !== "https:") return "";
      var host = u.hostname.toLowerCase();
      var ok = HOSTS_MEDIA_PERMITIDOS.some(function (h) {
        return host === h || host.endsWith("." + h);
      });
      return ok ? u.toString() : "";
    } catch (e) { return ""; }
  }

  function aplicarMarca(m) {
    var h1 = document.querySelector(".main-header h1");
    if (h1) h1.textContent = m.titulo || DEFAULT_TITLE;

    var sub = document.querySelector(".main-header .subtitle");
    if (sub) sub.textContent = m.eslogan || DEFAULT_SLOGAN;

    var safeLogo = esUrlHttpsPermitida(m.logo_url);
    if (safeLogo) {
      var logo = $("brand-logo-img");
      if (logo) { logo.src = safeLogo; logo.alt = "Logo institucional"; logo.style.display = "block"; }
      var fav = $("favicon-link");
      if (fav) fav.href = safeLogo;
    }
  }

  function obtenerYoutubeInfo(url) {
    if (!url) return null;
    try {
      var u = new URL(url);
      if (u.protocol !== "https:") return null;
      var host = u.hostname.toLowerCase().replace(/^www\./, "");
      var parts = u.pathname.split("/").filter(Boolean);
      var id = "";
      var esShort = false;
      if (host === "youtu.be") {
        id = parts[0] || "";
      } else if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
        if (u.pathname === "/watch") id = u.searchParams.get("v") || "";
        else if (parts[0] === "shorts" || parts[0] === "embed" || parts[0] === "live") {
          id = parts[1] || "";
          esShort = parts[0] === "shorts";
        }
      }
      if (!/^[A-Za-z0-9_-]{11}$/.test(id)) return null;
      return { id: id, esShort: esShort };
    } catch (e) { return null; }
  }

  function urlEmbedYoutube(info) {
    return "https://www.youtube.com/embed/" + encodeURIComponent(info.id) +
      "?autoplay=1&mute=0&playsinline=1&rel=0&controls=1";
  }

  function construirMedia(m, wrap) {
    if (!wrap) return;
    wrap.textContent = "";
    wrap.classList.remove("visible");
    var tipo = m.aviso_tipo_media || "";
    var url = esUrlHttpsPermitida(m.aviso_url_ext || "");
    var banner = esUrlHttpsPermitida(m.banner_url || "");
    var vertical = m.banner_orient === "vertical";

    if ((tipo === "imagen" || tipo === "") && banner) {
      var img = document.createElement("img");
      img.className = "aviso-media-img" + (vertical ? " portrait" : "");
      img.alt = m.aviso_titulo || "Imagen del aviso";
      img.src = banner;
      wrap.appendChild(img);
    } else if (tipo === "video" && banner) {
      var v = document.createElement("video");
      v.className = "aviso-media-video";
      v.src = banner;
      v.controls = true;
      v.playsInline = true;
      v.autoplay = true;
      v.muted = false;
      wrap.appendChild(v);
    } else if (tipo === "url_ext" && url) {
      var youtube = obtenerYoutubeInfo(url);
      if (youtube) {
        var frame = document.createElement("iframe");
        frame.className = "aviso-media-iframe" + ((vertical || youtube.esShort) ? " portrait-frame" : "");
        frame.src = urlEmbedYoutube(youtube);
        frame.allow = "autoplay; encrypted-media; picture-in-picture; web-share";
        frame.setAttribute("allowfullscreen", "");
        frame.setAttribute("loading", "eager");
        frame.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
        frame.title = m.aviso_titulo || (youtube.esShort ? "YouTube Short del aviso" : "Video de YouTube del aviso");
        wrap.appendChild(frame);

        var audioBtn = document.createElement("button");
        audioBtn.type = "button";
        audioBtn.className = "aviso-video-audio-btn";
        audioBtn.textContent = "🔊 Si el navegador bloquea el sonido, toca aquí para reproducir con audio";
        audioBtn.setAttribute("aria-label", "Reproducir el video de YouTube con sonido");
        audioBtn.addEventListener("click", function() {
          
          
          frame.src = urlEmbedYoutube(youtube);
          audioBtn.textContent = "🔊 Se solicitó la reproducción con sonido";
          audioBtn.disabled = true;
        });
        wrap.appendChild(audioBtn);
      } else if (/^https:\/\//i.test(url)) {
        var a = document.createElement("a");
        a.href = url; a.target = "_blank"; a.rel = "noopener noreferrer";
        a.textContent = "🔗 Abrir enlace del aviso";
        a.style.cssText = "display:block;padding:1rem;font-weight:700;text-align:center";
        wrap.appendChild(a);
      }
    }
    if (wrap.childNodes.length) wrap.classList.add("visible");
  }

  function cerrarAviso(version) {
    var ov = $("aviso-overlay");
    if (ov) ov.classList.remove("visible");
    var wrap = $("aviso-media-wrap");
    if (wrap) wrap.textContent = "";   
    marcarVisto(version);
  }

  function mostrarAviso(m, version) {
    var ov = $("aviso-overlay");
    if (!ov) return;

    var titulo = $("aviso-titulo-txt"); if (titulo) titulo.textContent = m.aviso_titulo || "Aviso institucional";
    var texto = $("aviso-texto-txt"); if (texto) texto.textContent = m.aviso_texto || "";

    var logo = $("aviso-logo-img");
    if (logo) {
      var safeLogo = esUrlHttpsPermitida(m.logo_url);
      if (safeLogo) { logo.src = safeLogo; logo.style.display = ""; }
      else { logo.style.display = "none"; }
    }

    var btn = $("aviso-btn-continuar");
    if (btn) btn.textContent = m.aviso_boton || "Entendido, continuar";

    construirMedia(m, $("aviso-media-wrap"));

    var cerrar = function () { cerrarAviso(version); };
    var x = $("aviso-close-x");
    if (x) x.onclick = cerrar;
    if (btn) btn.onclick = cerrar;
    ov.onclick = function (e) { if (e.target === ov) cerrar(); };
    document.addEventListener("keydown", function esc(e) {
      if (e.key === "Escape" && ov.classList.contains("visible")) { cerrar(); document.removeEventListener("keydown", esc); }
    });

    ov.classList.add("visible");
  }

  function valorActivo(value) {
    return value === true || value === 1 || String(value).toLowerCase() === "true" || String(value) === "1";
  }

  function procesarAviso(m) {
    if (!valorActivo(m.aviso_activo)) return;
    var version = m.aviso_version || ((m.aviso_titulo || "") + "|" + (m.aviso_texto || "") + "|" + (m.banner_url || "")).slice(0, 180);
    if (leerVisto(version)) return;
    setTimeout(function () { mostrarAviso(m, version); }, 350);
  }

  var MARCA_CACHE_KEY = "cented_marca_cache_v1";
  var MARCA_CACHE_TTL_MS = 90000;

  function cargarMarca(intento) {
    intento = intento || 0;
    if (intento === 0) {
      try {
        var raw = sessionStorage.getItem(MARCA_CACHE_KEY);
        if (raw) {
          var parsed = JSON.parse(raw);
          if (parsed && parsed.marca && (Date.now() - parsed.ts) < MARCA_CACHE_TTL_MS) {
            aplicarMarca(parsed.marca);
            procesarAviso(parsed.marca);
            return;
          }
        }
      } catch (e) {}
    }
    var url = backendUrl();
    if (!url) return;
    var sep = url.indexOf("?") === -1 ? "?" : "&";
    fetch(url + sep + "action=obtener_marca&_=" + Date.now(), { cache: "no-store", redirect: "follow" })
      .then(function (res) { if (!res.ok) throw new Error("HTTP " + res.status); return res.json(); })
      .then(function (d) {
        if (!d || d.result !== "success" || !d.marca) throw new Error("Respuesta de marca vacía");
        try {
          sessionStorage.setItem(MARCA_CACHE_KEY, JSON.stringify({ marca: d.marca, ts: Date.now() }));
        } catch (e) {}
        aplicarMarca(d.marca);
        procesarAviso(d.marca);
      })
      .catch(function () {
        if (intento < 2) setTimeout(function () { cargarMarca(intento + 1); }, 900 * (intento + 1));
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", cargarMarca);
  } else {
    cargarMarca();
  }
})();
