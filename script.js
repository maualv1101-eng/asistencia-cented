const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbyD68dy2H0cJAD91VMH9_RCU79tBpY3XHoCNEeJIgElTzGA1o68Fh9bD1nduUgjs33K/exec";
window.SCRIPT_URL = SCRIPT_URL;

const GOOGLE_CLIENT_ID = "512310432623-bd9rb3vpefk70i9gblg8ol25qhqrio8f.apps.googleusercontent.com";

const ZONA_HORARIA_SV = "America/El_Salvador";
const STORAGE_KEY_BORRADOR = "cented_borrador_clave";
const STORAGE_KEY_CLAVE_UNICA = "cented_clave_unica";
const COOKIE_CLAVE_UNICA = "cented_clave_unica";
const SESSION_KEY_ALUMNOS = "cented_lista_alumnos_v1";
const SESSION_KEY_LOGO_CACHE = "cented_logo_cache_v1";
const ALUMNOS_CACHE_TTL_MS = 5 * 60 * 1000;
const COOLDOWN_ERROR_MS = 2500;
const SPLASH_DURACION_MS = 10000;
const MIN_INTERACCION_BOT_MS = 350;

let geoActivaGlobal = true;
let coordsActuales = null;
let estudianteSeleccionadoClave = "";
let googleButtonRenderizado = false;
let ultimaAccionFallida = null;
let vistaAbiertaTs = Date.now();
let ultimaInteraccionHumanaTs = 0;

function esOrigenAutorizado() {
  try {
    var proto = String(location.protocol || "");
    if (proto === "file:") return true;
    var host = String(location.hostname || "").toLowerCase();
    if (!host || host === "localhost" || host === "127.0.0.1") return true;
    var permitidos = ["grupocented.fyi", "www.grupocented.fyi"];
    if (permitidos.indexOf(host) !== -1) return true;
    if (host.endsWith(".grupocented.fyi") || host.endsWith(".github.io")) return true;
    return false;
  } catch (_) {
    return true;
  }
}

function protegerIntegridadEntorno() {
  try {
    if (window.top !== window.self) {
      try {
        window.top.location = window.self.location;
      } catch (_) {
        if (document.body) {
          document.body.innerHTML = "";
        }
      }
    }
  } catch (_) {}
}

function registrarInteraccionHumana() {
  ultimaInteraccionHumanaTs = Date.now();
}

function verificarInteraccionBot() {
  var ahora = Date.now();
  if ((ahora - vistaAbiertaTs) < MIN_INTERACCION_BOT_MS) return false;
  if (!ultimaInteraccionHumanaTs) return false;
  return true;
}

["pointerdown", "keydown", "touchstart", "input"].forEach(function (ev) {
  window.addEventListener(ev, registrarInteraccionHumana, { passive: true, capture: true });
});
protegerIntegridadEntorno();

function actualizarFechaYHoraSplash() {
  const fechaEl = document.getElementById("splash-fecha");
  const horaEl = document.getElementById("splash-hora");
  const ahora = new Date();

  if (fechaEl) {
    try {
      const fechaStr = new Intl.DateTimeFormat("es-SV", {
        timeZone: ZONA_HORARIA_SV,
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
      }).format(ahora);
      fechaEl.textContent = fechaStr.charAt(0).toUpperCase() + fechaStr.slice(1);
    } catch (_) {
      fechaEl.textContent = ahora.toLocaleDateString("es-SV");
    }
  }

  if (horaEl) {
    try {
      const horaStr = new Intl.DateTimeFormat("en-US", {
        timeZone: ZONA_HORARIA_SV,
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true
      }).format(ahora);
      horaEl.textContent = horaStr;
    } catch (_) {
      horaEl.textContent = ahora.toLocaleTimeString();
    }
  }
}

function iniciarSplashBienvenida() {
  const splash = document.getElementById("cented-splash");
  if (!splash) return;

  const splashLogo = document.getElementById("splash-logo-img");
  if (splashLogo) {
    splashLogo.addEventListener("error", () => {
      if (!splashLogo.dataset.fallbackUsed) {
        splashLogo.dataset.fallbackUsed = "1";
        splashLogo.src = "LOGO.png";
      }
    });
  }

  actualizarFechaYHoraSplash();
  const timerReloj = setInterval(actualizarFechaYHoraSplash, 1000);
  let cerrado = false;

  const cerrarSplash = () => {
    if (cerrado) return;
    cerrado = true;
    splash.classList.add("is-hiding");
    setTimeout(() => {
      clearInterval(timerReloj);
      splash.style.display = "none";
    }, 600);
  };

  document.getElementById("splash-skip-btn")?.addEventListener("click", cerrarSplash);
  setTimeout(cerrarSplash, SPLASH_DURACION_MS);
}

function sanitizarTexto(str, maxLen = 150) {
  return String(str || "")
    .replace(/[\x00-\x1F\x7F]/g, "")
    .replace(/^[=+\-@\t\r]+/, "")
    .trim()
    .slice(0, maxLen);
}

function actualizarIndicadorRed(estado) {
  const dot = document.getElementById("live-status-dot");
  const pill = document.getElementById("live-status-pill");
  if (!dot) return;

  dot.classList.remove("slow", "offline");
  if (!navigator.onLine || estado === "offline") {
    dot.classList.add("offline");
    if (pill) pill.title = "Sin conexión a internet o servidor no disponible";
  } else if (estado === "slow") {
    dot.classList.add("slow");
    if (pill) pill.title = "Conectando con el servidor...";
  } else {
    if (pill) pill.title = "Conectado y en línea";
  }
}

function mostrarAlerta(idElemento, tipo, mensaje) {
  const box = document.getElementById(idElemento);
  if (!box) return;
  box.className = "alert-box " + tipo;
  box.textContent = mensaje;
  box.style.display = "block";
}

function limpiarAlerta(idElemento) {
  const box = document.getElementById(idElemento);
  if (!box) return;
  box.className = "alert-box";
  box.textContent = "";
  box.style.display = "none";
}

function mostrarToast(mensaje, tipo = "info") {
  const container = document.getElementById("toast-box-container");
  if (!container) return;
  const card = document.createElement("div");
  card.className = "toast-card " + tipo;
  card.textContent = mensaje;
  container.appendChild(card);

  setTimeout(() => {
    card.style.animation = "toastOut 0.3s ease forwards";
    setTimeout(() => card.remove(), 320);
  }, 3600);
}

const AUTO_VOLVER_MENU_ASISTENCIA_MS = 2600; 
let timerRetornoMenuAsistencia = null;

function cancelarRetornoMenuAsistencia() {
  if (timerRetornoMenuAsistencia) {
    clearTimeout(timerRetornoMenuAsistencia);
    timerRetornoMenuAsistencia = null;
  }
}

function enfocarAlertaRegistro(autoVolverAlMenu = false) {
  const box = document.getElementById("alertRegistro");
  if (!box) return;

  box.classList.remove("alert-confirm-pulse");
  
  void box.offsetWidth;
  box.classList.add("alert-confirm-pulse");

  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const behavior = reduceMotion ? "auto" : "smooth";

  const desplazarHaciaAlerta = () => {
    const rect = box.getBoundingClientRect();
    const targetTop = Math.max(0, window.pageYOffset + rect.top - 80);
    try {
      window.scrollTo({ top: targetTop, behavior });
    } catch (_) {
      try {
        box.scrollIntoView({ behavior, block: "center" });
      } catch (__) {
        window.scrollTo(0, targetTop);
      }
    }
  };

  requestAnimationFrame(() => {
    setTimeout(desplazarHaciaAlerta, 30);
  });

  cancelarRetornoMenuAsistencia();
  if (autoVolverAlMenu) {
    timerRetornoMenuAsistencia = setTimeout(() => {
      timerRetornoMenuAsistencia = null;
      const viewReg = document.getElementById("view-register");
      if (viewReg && viewReg.classList.contains("active")) {
        cambiarVista("view-menu");
        try {
          window.scrollTo({ top: 0, behavior });
        } catch (_) {
          window.scrollTo(0, 0);
        }
      }
    }, AUTO_VOLVER_MENU_ASISTENCIA_MS);
  }
}

function cambiarVista(idVista) {
  vistaAbiertaTs = Date.now();
  if (idVista !== "view-register") {
    cancelarRetornoMenuAsistencia();
  }
  if (idVista === "view-aula-digital") {
    document.body.classList.add("aula-fullscreen");
  } else {
    document.body.classList.remove("aula-fullscreen");
  }
  document.querySelectorAll(".card-view").forEach((vista) => {
    vista.classList.remove("active");
  });
  const destino = document.getElementById(idVista);
  if (destino) {
    destino.classList.add("active");
  }
  if (idVista === "view-aula-digital" || idVista === "view-menu") {
    const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  }
}

function habilitarConCooldown(btn, textoOriginal, huboError) {
  if (!btn) return;
  if (!huboError) {
    btn.disabled = false;
    btn.textContent = textoOriginal;
    return;
  }
  btn.disabled = true;
  btn.textContent = "⏳ Espera un momento...";
  setTimeout(() => {
    btn.disabled = false;
    btn.textContent = textoOriginal;
  }, COOLDOWN_ERROR_MS);
}

function guardarCookie(nombre, valor, dias = 180) {
  try {
    const exp = new Date(Date.now() + dias * 86400000).toUTCString();
    const secureFlag = location.protocol === "https:" ? "; Secure" : "";
    document.cookie =
      encodeURIComponent(nombre) +
      "=" +
      encodeURIComponent(valor) +
      "; expires=" +
      exp +
      "; path=/; SameSite=Strict" +
      secureFlag;
  } catch (_) {}
}

function expirarCookie(nombre) {
  try {
    const secureFlag = location.protocol === "https:" ? "; Secure" : "";
    document.cookie =
      encodeURIComponent(nombre) +
      "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; SameSite=Strict" +
      secureFlag;
  } catch (_) {}
}

function leerCookie(nombre) {
  try {
    const prefijo = encodeURIComponent(nombre) + "=";
    const partes = document.cookie.split(";");
    for (let i = 0; i < partes.length; i++) {
      const c = partes[i].trim();
      if (c.indexOf(prefijo) === 0) {
        return decodeURIComponent(c.substring(prefijo.length));
      }
    }
  } catch (_) {}
  return "";
}

function guardarBorradorClave() {
  const datos = {
    nombre: sanitizarTexto(document.getElementById("gen-name")?.value, 120),
    docente: sanitizarTexto(document.getElementById("gen-teacher")?.value, 80),
    telefono: sanitizarTexto(document.getElementById("gen-phone")?.value, 15),
    correo: sanitizarTexto(document.getElementById("gen-email")?.value, 120),
    cumple: sanitizarTexto(document.getElementById("gen-birthday")?.value, 10)
  };
  try {
    localStorage.setItem(STORAGE_KEY_BORRADOR, JSON.stringify(datos));
  } catch (_) {}
  expirarCookie("cented_borrador_clave");
}

function cargarBorradorClave() {
  let raw = "";
  let desdeCookie = false;
  try {
    raw = localStorage.getItem(STORAGE_KEY_BORRADOR) || "";
  } catch (_) {}
  if (!raw) {
    raw = leerCookie("cented_borrador_clave");
    desdeCookie = Boolean(raw);
  }
  if (!raw) {
    expirarCookie("cented_borrador_clave");
    return;
  }
  try {
    const datos = JSON.parse(raw);
    if (!datos || typeof datos !== "object") return;
    if (desdeCookie) {
      try { localStorage.setItem(STORAGE_KEY_BORRADOR, raw); } catch (_) {}
      expirarCookie("cented_borrador_clave");
    }
    const setIfEmpty = (id, val, maxLen) => {
      const el = document.getElementById(id);
      if (el && typeof val === "string" && val.trim() && !String(el.value || "").trim()) {
        el.value = sanitizarTexto(val, maxLen);
      }
    };
    setIfEmpty("gen-name", datos.nombre, 120);
    setIfEmpty("gen-teacher", datos.docente, 80);
    setIfEmpty("gen-phone", datos.telefono, 15);
    setIfEmpty("gen-email", datos.correo, 120);
    setIfEmpty("gen-birthday", datos.cumple, 10);
  } catch (_) {}
}

function guardarClaveLocal(clave) {
  if (!clave) return;
  const limpia = sanitizarTexto(clave, 4).toUpperCase();
  if (!/^[A-Z0-9]{4}$/.test(limpia)) return;
  let guardadoEnLS = false;
  try {
    localStorage.setItem(STORAGE_KEY_CLAVE_UNICA, limpia);
    guardadoEnLS = true;
  } catch (_) {}
  if (guardadoEnLS) {
    expirarCookie(COOKIE_CLAVE_UNICA);
  } else {
    guardarCookie(COOKIE_CLAVE_UNICA, limpia, 180);
  }
}

function limpiarClaveLocal() {
  try {
    localStorage.removeItem(STORAGE_KEY_CLAVE_UNICA);
  } catch (_) {}
  expirarCookie(COOKIE_CLAVE_UNICA);
  const regKey = document.getElementById("reg-key");
  const btnClear = document.getElementById("btn-clear-saved-key");
  if (regKey) regKey.value = "";
  if (btnClear) btnClear.style.display = "none";
  mostrarToast("Clave guardada eliminada de este dispositivo.", "info");
}

function cargarClaveLocalEnRegistro() {
  const regKey = document.getElementById("reg-key");
  const btnClear = document.getElementById("btn-clear-saved-key");
  if (!regKey) return;

  let guardada = "";
  let desdeCookie = false;
  try {
    guardada = localStorage.getItem(STORAGE_KEY_CLAVE_UNICA) || "";
  } catch (_) {}
  if (!guardada) {
    guardada = leerCookie(COOKIE_CLAVE_UNICA);
    desdeCookie = Boolean(guardada);
  }

  const limpia = sanitizarTexto(guardada, 4).toUpperCase();
  if (/^[A-Z0-9]{4}$/.test(limpia)) {
    if (desdeCookie) {
      try {
        localStorage.setItem(STORAGE_KEY_CLAVE_UNICA, limpia);
        expirarCookie(COOKIE_CLAVE_UNICA);
      } catch (_) {}
    }
    if (!regKey.value.trim()) regKey.value = limpia;
    if (btnClear) btnClear.style.display = "inline-block";
  } else if (btnClear) {
    btnClear.style.display = "none";
  }
}

function decodificarJwtPayload(token) {
  const base64Url = token.split(".")[1];
  const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}

function capitalizarNombre(texto) {
  return sanitizarTexto(texto, 120)
    .replace(/\s+/g, " ")
    .split(" ")
    .filter(Boolean)
    .map((p) => p.charAt(0).toLocaleUpperCase("es") + p.slice(1).toLocaleLowerCase("es"))
    .join(" ");
}

function manejarRespuestaGoogle(response) {
  try {
    const data = decodificarJwtPayload(response.credential);
    const inputName = document.getElementById("gen-name");
    const inputEmail = document.getElementById("gen-email");

    if (inputName && typeof data.name === "string" && data.name.trim()) {
      inputName.value = capitalizarNombre(data.name);
    }
    if (inputEmail && typeof data.email === "string") {
      const correoLimpio = sanitizarTexto(data.email, 120).toLowerCase();
      if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoLimpio)) {
        inputEmail.value = correoLimpio;
      }
    }

    guardarBorradorClave();
    mostrarToast("Nombre y Gmail rellenados desde Google.", "success");
  } catch (_) {
    mostrarToast("No se pudieron leer los datos de Google.", "warning");
  }
}

function inicializarGoogleAutoFill() {
  if (googleButtonRenderizado) return;
  const contenedor = document.getElementById("google-autofill-btn");
  if (!contenedor || !window.google?.accounts?.id) return;
  if (!GOOGLE_CLIENT_ID || GOOGLE_CLIENT_ID.indexOf("TU_CLIENT_ID") === 0) return;

  window.google.accounts.id.initialize({
    client_id: GOOGLE_CLIENT_ID,
    callback: manejarRespuestaGoogle
  });

  window.google.accounts.id.renderButton(contenedor, {
    theme: "outline",
    size: "large",
    text: "continue_with",
    locale: "es"
  });
  googleButtonRenderizado = true;
}

function actualizarReloj() {
  const clockEl = document.getElementById("live-clock");
  if (!clockEl) return;
  try {
    const ahora = new Date();
    const horaStr = new Intl.DateTimeFormat("en-US", {
      timeZone: ZONA_HORARIA_SV,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true
    }).format(ahora);
    clockEl.textContent = horaStr;
  } catch (_) {
    clockEl.textContent = new Date().toLocaleTimeString();
  }
}

function inicializarTema() {
  const toggle = document.getElementById("theme-toggle-input");
  const icon = document.getElementById("theme-icon");
  const guardado = localStorage.getItem("cented_theme");

  if (guardado === "dark") {
    document.documentElement.setAttribute("data-theme", "dark");
    if (toggle) toggle.checked = true;
    if (icon) icon.textContent = "☀️";
  }

  if (toggle) {
    toggle.addEventListener("change", () => {
      const oscuro = toggle.checked;
      if (oscuro) {
        document.documentElement.setAttribute("data-theme", "dark");
        localStorage.setItem("cented_theme", "dark");
        if (icon) icon.textContent = "☀️";
      } else {
        document.documentElement.removeAttribute("data-theme");
        localStorage.setItem("cented_theme", "light");
        if (icon) icon.textContent = "🌙";
      }
    });
  }
}

function obtenerFechaClaveSv() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: ZONA_HORARIA_SV,
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(new Date());
}

function generarNonce() {
  const arr = new Uint8Array(16);
  if (window.crypto && window.crypto.getRandomValues) {
    window.crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < arr.length; i++) {
      arr[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(arr, (b) => b.toString(16).padStart(2, "0")).join("");
}

function sha256FallbackBytes(ascii) {
  function rightRotate(value, amount) {
    return (value >>> amount) | (value << (32 - amount));
  }
  const mathPow = Math.pow;
  const maxWord = mathPow(2, 32);
  let result = [];
  const words = [];
  const asciiBitLength = ascii.length * 8;
  const hash = [];
  const k = [];
  let primeCounter = 0;
  const isComposite = {};

  for (let candidate = 2; primeCounter < 64; candidate++) {
    if (!isComposite[candidate]) {
      for (let i = 0; i < 313; i += candidate) isComposite[i] = candidate;
      hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
      k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
    }
  }

  ascii += "\x80";
  while ((ascii.length % 64) - 56) ascii += "\x00";
  for (let i = 0; i < ascii.length; i++) {
    const j = ascii.charCodeAt(i);
    words[i >> 2] |= j << (((3 - i) % 4) * 8);
  }
  words[words.length] = (asciiBitLength / maxWord) | 0;
  words[words.length] = asciiBitLength;

  for (let j = 0; j < words.length;) {
    const w = words.slice(j, (j += 16));
    const oldHash = hash.slice(0);
    for (let i = 0; i < 64; i++) {
      const w15 = w[i - 15];
      const w2 = w[i - 2];
      const a = hash[0];
      const e = hash[4];
      const temp1 =
        hash[7] +
        (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
        ((e & hash[5]) ^ (~e & hash[6])) +
        k[i] +
        (w[i] =
          i < 16
            ? w[i]
            : (w[i - 16] +
                (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                w[i - 7] +
                (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
              0);
      const temp2 =
        (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
        ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
      hash.unshift((temp1 + temp2) | 0);
      hash[4] = (hash[4] + temp1) | 0;
      hash.pop();
    }
    for (let i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
  }

  for (let i = 0; i < 8; i++) {
    for (let j = 3; j + 1; j--) {
      result.push((hash[i] >> (j * 8)) & 255);
    }
  }
  return result;
}

function hmacSha256FallbackHex(keyStr, msgStr) {
  const enc = new TextEncoder();
  let keyBytes = Array.from(enc.encode(keyStr));
  const msgBytes = Array.from(enc.encode(msgStr));
  if (keyBytes.length > 64) {
    const keyAscii = keyBytes.map((b) => String.fromCharCode(b)).join("");
    keyBytes = sha256FallbackBytes(keyAscii);
  }
  while (keyBytes.length < 64) keyBytes.push(0);

  const oKeyPad = keyBytes.map((b) => String.fromCharCode(b ^ 0x5c)).join("");
  const iKeyPad = keyBytes.map((b) => String.fromCharCode(b ^ 0x36)).join("");
  const msgAscii = msgBytes.map((b) => String.fromCharCode(b)).join("");

  const innerHash = sha256FallbackBytes(iKeyPad + msgAscii)
    .map((b) => String.fromCharCode(b))
    .join("");
  const outerHash = sha256FallbackBytes(oKeyPad + innerHash);
  return outerHash.map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function hmacSha256Hex(keyStr, msgStr) {
  if (window.crypto && window.crypto.subtle) {
    const enc = new TextEncoder();
    const cryptoKey = await window.crypto.subtle.importKey(
      "raw",
      enc.encode(keyStr),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );
    const sig = await window.crypto.subtle.sign("HMAC", cryptoKey, enc.encode(msgStr));
    return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, "0")).join("");
  }
  return hmacSha256FallbackHex(keyStr, msgStr);
}

async function firmarPayload(action, camposFijosObj, camposOpcionalesObj = {}) {
  const nonce = generarNonce();
  const ts = String(Math.floor(Date.now() / 1000));
  const clave = obtenerFechaClaveSv();

  const partes = [];
  const payload = { action, _nonce: nonce, _ts: ts };

  Object.keys(camposFijosObj).forEach((k) => {
    const v = camposFijosObj[k] !== undefined && camposFijosObj[k] !== null ? String(camposFijosObj[k]) : "";
    payload[k] = v;
    partes.push(k + "=" + v);
  });

  Object.keys(camposOpcionalesObj).forEach((k) => {
    const v = camposOpcionalesObj[k];
    if (v !== undefined && v !== null && String(v) !== "") {
      const sv = String(v);
      payload[k] = sv;
      partes.push(k + "=" + sv);
    }
  });

  const camposOrdenados = partes.sort().join("|");
  const mensaje = action + "|" + nonce + "|" + ts + "|" + camposOrdenados;
  payload._hmac = await hmacSha256Hex(clave, mensaje);

  return payload;
}

function mostrarError503(detalleTecnico, callbackReintento) {
  const modal = document.getElementById("eva-error-503");
  const detalleEl = document.getElementById("eva-503-detalle");
  const btnReintentar = document.getElementById("eva-503-reintentar");
  if (!modal || !detalleEl || !btnReintentar) return;

  detalleEl.textContent = "Detalle: " + (detalleTecnico || "El backend de Google Apps Script no respondió.");
  ultimaAccionFallida = typeof callbackReintento === "function" ? callbackReintento : null;
  btnReintentar.style.display = ultimaAccionFallida ? "inline-block" : "none";
  btnReintentar.disabled = false;
  btnReintentar.textContent = "Reintentar ahora";

  modal.classList.add("activo");
}

function ocultarError503() {
  document.getElementById("eva-error-503")?.classList.remove("activo");
}

async function fetchBackendGAS(opciones = {}) {
  if (!esOrigenAutorizado()) {
    throw { code: 403, status: "403 Forbidden", message: "Origen no autorizado." };
  }
  const method = (opciones.method || "GET").toUpperCase();
  const timeoutMs = opciones.timeoutMs || 12000;
  const maxReintentos = method === "GET" ? 1 : 0; 
  const silencioso = Boolean(opciones.silencioso);

  let url = SCRIPT_URL;
  const fetchConfig = { method, cache: "no-store" };

  if (method === "GET" && opciones.params) {
    const qs = new URLSearchParams(opciones.params).toString();
    if (qs) url += (url.includes("?") ? "&" : "?") + qs;
  } else if (method === "POST" && opciones.params) {
    fetchConfig.body = opciones.params instanceof URLSearchParams
      ? opciones.params
      : new URLSearchParams(opciones.params);
  }

  actualizarIndicadorRed("slow");

  for (let intento = 0; intento <= maxReintentos; intento++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    fetchConfig.signal = controller.signal;

    try {
      if (!navigator.onLine) {
        throw { code: 503, motivo: "Sin conexión a internet en el dispositivo." };
      }

      const respuesta = await fetch(url, fetchConfig);
      clearTimeout(timer);

      if (respuesta.status >= 500 || respuesta.status === 429) {
        throw { code: 503, motivo: "Servidor temporalmente saturado (HTTP " + respuesta.status + ")." };
      }
      if (!respuesta.ok) {
        throw { code: respuesta.status, motivo: "Error HTTP " + respuesta.status };
      }

      const textoCrudo = await respuesta.text();
      let data;
      try {
        data = JSON.parse(textoCrudo);
      } catch (_) {
        throw { code: 503, motivo: "El backend devolvió una respuesta inválida o está en mantenimiento." };
      }

      if (data && (data.code === 503 || data.status === "503 Service Unavailable")) {
        throw { code: 503, motivo: data.message || "Servicio ocupado, intenta de nuevo." };
      }

      actualizarIndicadorRed("online");
      return data;
    } catch (err) {
      clearTimeout(timer);

      if (intento < maxReintentos) {
        await new Promise((r) => setTimeout(r, 1200));
        continue;
      }

      actualizarIndicadorRed("offline");
      const motivoFinal = err.name === "AbortError"
        ? "Tiempo de espera agotado (" + (timeoutMs / 1000) + "s sin respuesta del backend)."
        : (err.motivo || "No se pudo establecer conexión con el servidor de Google.");

      if (!silencioso) {
        mostrarError503(motivoFinal, opciones.onRetry);
      }
      throw { code: 503, status: "503 Service Unavailable", message: motivoFinal };
    }
  }
}

async function postBackend(payload, onRetry) {
  return fetchBackendGAS({
    method: "POST",
    params: payload,
    timeoutMs: 12000,
    onRetry
  });
}

function precalentarBackend() {
  if (!navigator.onLine) {
    actualizarIndicadorRed("offline");
    return;
  }
  fetchBackendGAS({
    method: "GET",
    params: { action: "version" },
    timeoutMs: 8000,
    silencioso: true
  }).catch(() => {
    
  });
}

const CENTED_LAT = 13.716795758900204;
const CENTED_LNG = -89.1001956388224;
const RADIO_MAX_KM = 1.0;

function haversineKmCliente(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

async function verificarEstadoGeoYUbicacion() {
  const box = document.getElementById("geo-status-box");
  const text = document.getElementById("geo-status-text");
  const btn = document.getElementById("btnRegistrar");
  const btnRetry = document.getElementById("btn-retry-geo");

  if (box) box.className = "geo-status-box checking";
  if (text) text.textContent = "Verificando configuración de ubicación...";
  if (btn) btn.disabled = true;
  if (btnRetry) btnRetry.style.display = "none";

  try {
    const data = await fetchBackendGAS({
      method: "GET",
      params: { action: "obtener_geo_estado" },
      timeoutMs: 10000,
      onRetry: verificarEstadoGeoYUbicacion
    });
    geoActivaGlobal = Boolean(data.geo_activa);
  } catch (_) {
    if (box) box.className = "geo-status-box fail";
    if (text) text.textContent = "❌ No se pudo conectar con el servidor de asistencia.";
    if (btn) btn.disabled = false;
    if (btnRetry) btnRetry.style.display = "block";
    return;
  }

  if (!geoActivaGlobal) {
    coordsActuales = null;
    if (box) box.className = "geo-status-box disabled";
    if (text) text.textContent = "🔓 Verificación GPS desactivada por el docente.";
    if (btn) btn.disabled = false;
    return;
  }

  if (!("geolocation" in navigator)) {
    if (box) box.className = "geo-status-box fail";
    if (text) text.textContent = "❌ Tu navegador no soporta geolocalización.";
    if (btn) btn.disabled = true;
    return;
  }

  if (text) text.textContent = "📍 Obteniendo coordenadas GPS...";

  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const latNum = pos.coords.latitude;
      const lngNum = pos.coords.longitude;
      const distKm = haversineKmCliente(latNum, lngNum, CENTED_LAT, CENTED_LNG);

      coordsActuales = {
        lat: latNum.toFixed(7),
        lng: lngNum.toFixed(7),
        acc: Number.isFinite(pos.coords.accuracy) ? String(Math.round(pos.coords.accuracy)) : ""
      };

      if (distKm > RADIO_MAX_KM) {
        const distTxt = distKm >= 1 ? distKm.toFixed(2) + " km" : Math.round(distKm * 1000) + " m";
        if (box) box.className = "geo-status-box fail";
        if (text) text.textContent = "❌ Estás fuera del rango del CENTED (a " + distTxt + "; máx. 1 km).";
        if (btn) btn.disabled = true;
        if (btnRetry) btnRetry.style.display = "block";
        return;
      }

      const metros = Math.round(distKm * 1000);
      if (box) box.className = "geo-status-box ok";
      if (text) text.textContent = "✅ Ubicación dentro del rango del CENTED (" + metros + " m).";
      if (btn) btn.disabled = false;
      if (btnRetry) btnRetry.style.display = "none";
    },
    async (err) => {
      coordsActuales = null;
      if (box) box.className = "geo-status-box fail";
      if (btn) btn.disabled = true;
      if (btnRetry) btnRetry.style.display = "block";

      let msg = "❌ Activa el permiso de ubicación (GPS) para registrar asistencia.";
      if (err && err.code === 1) {
        try {
          if (navigator.permissions?.query) {
            const st = await navigator.permissions.query({ name: "geolocation" });
            if (st.state === "denied") {
              msg = "❌ Ubicación bloqueada en este navegador. Toca el ícono 🔒 o ⚙️ junto a grupocented.fyi → Ubicación → Permitir y luego presiona el botón de abajo.";
            }
          }
        } catch (_) {}
      } else if (err && err.code === 2) {
        msg = "❌ Sin señal GPS. Enciende la ubicación de tu celular y presiona el botón de abajo.";
      } else if (err && err.code === 3) {
        msg = "⏳ El GPS tardó demasiado en responder. Presiona el botón de abajo para reintentar.";
      }
      if (text) text.textContent = msg;
    },
    { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
  );
}

function poblarSelectAlumnos(alumnos) {
  const select = document.getElementById("reg-student-select");
  const status = document.getElementById("reg-student-list-status");
  if (!select) return;

  select.textContent = "";
  const optDefault = document.createElement("option");
  optDefault.value = "";
  optDefault.selected = true;
  optDefault.textContent = "-- Selecciona tu Nombre para recordar clave --";
  select.appendChild(optDefault);

  alumnos.forEach((nombre) => {
    const opt = document.createElement("option");
    opt.value = nombre;
    opt.textContent = nombre;
    select.appendChild(opt);
  });

  if (status) {
    status.textContent = alumnos.length
      ? alumnos.length + " estudiantes disponibles. Selecciona tu nombre y pide autorización al docente."
      : "No hay estudiantes registrados todavía.";
  }
}

async function cargarListaAlumnos(forzarRecarga = false) {
  const select = document.getElementById("reg-student-select");
  const status = document.getElementById("reg-student-list-status");
  const btnReload = document.getElementById("btn-reload-students");
  if (!select) return;

  if (!forzarRecarga) {
    try {
      const rawCache = sessionStorage.getItem(SESSION_KEY_ALUMNOS);
      if (rawCache) {
        const parsed = JSON.parse(rawCache);
        if (parsed && Array.isArray(parsed.alumnos) && (Date.now() - parsed.ts) < ALUMNOS_CACHE_TTL_MS) {
          poblarSelectAlumnos(parsed.alumnos);
          if (btnReload) btnReload.style.display = "none";
          return;
        }
      }
    } catch (_) {}
  }

  if (status) status.textContent = "Cargando lista de estudiantes...";
  if (btnReload) btnReload.style.display = "none";

  try {
    const data = await fetchBackendGAS({
      method: "GET",
      params: { action: "obtener_lista_alumnos" },
      timeoutMs: 10000,
      onRetry: () => cargarListaAlumnos(true)
    });
    const alumnos = Array.isArray(data.alumnos) ? data.alumnos : [];
    poblarSelectAlumnos(alumnos);
    try {
      sessionStorage.setItem(SESSION_KEY_ALUMNOS, JSON.stringify({ alumnos, ts: Date.now() }));
    } catch (_) {}
  } catch (_) {
    if (status) status.textContent = "❌ Error al cargar la lista de estudiantes.";
    if (btnReload) btnReload.style.display = "block";
  }
}

function abrirModalAuthClave(nombreEstudiante) {
  estudianteSeleccionadoClave = nombreEstudiante;
  const modal = document.getElementById("modal-auth-clave");
  const label = document.getElementById("modal-auth-student-name");
  const input = document.getElementById("auth-admin-pass");
  limpiarAlerta("alertAuthClave");

  if (label) {
    label.textContent = "Ingresa la clave del docente para mostrar la Clave Única de: " + nombreEstudiante;
  }
  if (input) input.value = "";
  if (modal) modal.style.display = "flex";
  if (input) input.focus();
}

function cerrarModalAuthClave() {
  const modal = document.getElementById("modal-auth-clave");
  const select = document.getElementById("reg-student-select");
  if (modal) modal.style.display = "none";
  if (select) select.value = "";
  estudianteSeleccionadoClave = "";
}

async function confirmarAuthClave() {
  const input = document.getElementById("auth-admin-pass");
  const btn = document.getElementById("btn-confirm-auth-clave");
  const pass = sanitizarTexto(input?.value, 60);

  if (!estudianteSeleccionadoClave) return;
  if (!pass) {
    mostrarAlerta("alertAuthClave", "error", "❌ Ingresa la clave de seguridad del docente.");
    return;
  }

  if (btn) btn.disabled = true;
  limpiarAlerta("alertAuthClave");
  let huboError = false;

  try {
    const payload = await firmarPayload("consultar_clave_olvidada", {
      nombre: estudianteSeleccionadoClave,
      clave_admin: pass
    });
    const res = await postBackend(payload, confirmarAuthClave);

    if (res.result === "success" && res.clave) {
      const regKey = document.getElementById("reg-key");
      const regTeacher = document.getElementById("reg-teacher");
      if (regKey) regKey.value = res.clave;
      if (regTeacher && res.docente) regTeacher.value = res.docente;
      guardarClaveLocal(res.clave);
      cargarClaveLocalEnRegistro();

      mostrarAlerta(
        "alertRegistro",
        "success",
        "🔑 Clave de " + res.nombre + ": " + res.clave + " (ya fue colocada en el campo de clave)."
      );
      mostrarToast("Clave Única recuperada correctamente.", "success");
      cerrarModalAuthClave();
    } else {
      huboError = true;
      mostrarAlerta("alertAuthClave", "error", res.message || "❌ No se pudo consultar la clave.");
    }
  } catch (_) {
    huboError = true;
    mostrarAlerta("alertAuthClave", "error", "❌ Error de conexión con el servidor.");
  } finally {
    habilitarConCooldown(btn, "✓ Confirmar", huboError);
  }
}

async function manejarRegistroAsistencia(e) {
  if (e && typeof e.preventDefault === "function") e.preventDefault();
  limpiarAlerta("alertRegistro");

  if (!navigator.onLine) {
    mostrarAlerta("alertRegistro", "error", "❌ Sin conexión a internet. Reconecta para registrar.");
    enfocarAlertaRegistro(false);
    actualizarIndicadorRed("offline");
    return;
  }

  if (e && !verificarInteraccionBot()) {
    mostrarAlerta("alertRegistro", "warning", "⏳ Espera un momento antes de enviar.");
    return;
  }
  const hp = (document.getElementById("reg-website")?.value || "").trim();
  if (hp !== "") return;

  const clave = sanitizarTexto(document.getElementById("reg-key")?.value, 4).toUpperCase();
  const grupo = sanitizarTexto(document.getElementById("reg-group")?.value, 30);
  const docente = sanitizarTexto(document.getElementById("reg-teacher")?.value, 80);
  const firma = sanitizarTexto(document.getElementById("firma-valor")?.value, 80);

  if (!/^[A-Z0-9]{4}$/.test(clave)) {
    mostrarAlerta("alertRegistro", "error", "❌ Ingresa tu Clave Única de 4 caracteres.");
    enfocarAlertaRegistro(false);
    return;
  }
  if (!grupo) {
    mostrarAlerta("alertRegistro", "error", "❌ Selecciona tu grupo (Mañana o Tarde).");
    enfocarAlertaRegistro(false);
    return;
  }
  if (geoActivaGlobal) {
    if (!coordsActuales) {
      mostrarAlerta("alertRegistro", "error", "❌ Esperando coordenadas GPS válidas. Activa la ubicación.");
      enfocarAlertaRegistro(false);
      return;
    }
    const distKm = haversineKmCliente(parseFloat(coordsActuales.lat), parseFloat(coordsActuales.lng), CENTED_LAT, CENTED_LNG);
    if (distKm > RADIO_MAX_KM) {
      const distTxt = distKm >= 1 ? distKm.toFixed(2) + " km" : Math.round(distKm * 1000) + " m";
      mostrarAlerta("alertRegistro", "error", "❌ Estás fuera del radio permitido (a " + distTxt + " del CENTED; máx. 1 km).");
      enfocarAlertaRegistro(false);
      return;
    }
  }

  const btn = document.getElementById("btnRegistrar");
  if (btn) {
    btn.disabled = true;
    btn.textContent = "⏳ Registrando...";
  }
  let huboError = false;

  try {
    const opcionales = {};
    if (geoActivaGlobal && coordsActuales) {
      opcionales.lat = coordsActuales.lat;
      opcionales.lng = coordsActuales.lng;
      if (coordsActuales.acc) {
        opcionales.acc = coordsActuales.acc;
      }
    }

    const payload = await firmarPayload(
      "asistencia",
      { clave, docente, grupo, firma, hp },
      opcionales
    );
    const res = await postBackend(payload, () => manejarRegistroAsistencia());

    if (res.result === "success") {
      guardarClaveLocal(clave);
      mostrarAlerta(
        "alertRegistro",
        "success",
        "✅ ¡Asistencia registrada! Bienvenido/a, " + res.nombre + ". Volviendo al menú principal..."
      );
      mostrarToast("Asistencia registrada para " + res.nombre, "success");
      document.getElementById("form-register")?.reset();
      cargarClaveLocalEnRegistro();
      enfocarAlertaRegistro(true);
    } else if (res.result === "duplicated") {
      mostrarAlerta("alertRegistro", "warning", res.message || "⚠️ Ya registraste asistencia hoy.");
      enfocarAlertaRegistro(false);
    } else {
      huboError = true;
      mostrarAlerta("alertRegistro", "error", res.message || "❌ No se pudo registrar asistencia.");
      enfocarAlertaRegistro(false);
    }
  } catch (_) {
    huboError = true;
    mostrarAlerta("alertRegistro", "error", "❌ Error de red al conectar con el backend.");
    enfocarAlertaRegistro(false);
  } finally {
    habilitarConCooldown(btn, "✓ Enviar Asistencia", huboError);
  }
}

function formatearTelefonoInput(e) {
  let digits = e.target.value.replace(/\D/g, "").slice(0, 8);
  if (digits.length > 4) {
    e.target.value = digits.slice(0, 4) + "-" + digits.slice(4);
  } else {
    e.target.value = digits;
  }
}

function formatearCumpleInput(e) {
  let digits = e.target.value.replace(/\D/g, "").slice(0, 4);
  if (digits.length > 2) {
    e.target.value = digits.slice(0, 2) + "/" + digits.slice(2);
  } else {
    e.target.value = digits;
  }
}

async function manejarGenerarClave(e) {
  if (e && typeof e.preventDefault === "function") e.preventDefault();
  limpiarAlerta("alertGenerarClave");

  if (!navigator.onLine) {
    mostrarAlerta("alertGenerarClave", "error", "❌ Sin conexión a internet. Reconecta para generar tu clave.");
    actualizarIndicadorRed("offline");
    return;
  }

  if (e && !verificarInteraccionBot()) {
    mostrarAlerta("alertGenerarClave", "warning", "⏳ Espera un momento antes de enviar.");
    return;
  }
  const hp = (document.getElementById("gen-website")?.value || "").trim();
  if (hp !== "") return;

  const nombre = sanitizarTexto(document.getElementById("gen-name")?.value, 120).replace(/\s+/g, " ");
  const docente = sanitizarTexto(document.getElementById("gen-teacher")?.value, 80);
  const telefono = sanitizarTexto(document.getElementById("gen-phone")?.value, 15);
  const correo = sanitizarTexto(document.getElementById("gen-email")?.value, 120).toLowerCase();
  const cumple = sanitizarTexto(document.getElementById("gen-birthday")?.value, 10);
  const codigo = sanitizarTexto(document.getElementById("gen-override")?.value, 60);

  if (nombre.split(" ").filter(Boolean).length < 2) {
    mostrarAlerta("alertGenerarClave", "error", "❌ Ingresa tu nombre y al menos un apellido.");
    return;
  }
  if (!docente) {
    mostrarAlerta("alertGenerarClave", "error", "❌ Selecciona tu docente principal.");
    return;
  }

  const btn = document.getElementById("btnGenerar");
  if (btn) {
    btn.disabled = true;
    btn.textContent = "⏳ Generando en servidor...";
  }
  let huboError = false;

  try {
    const payload = await firmarPayload("guardar_clave", {
      nombre,
      docente,
      telefono,
      correo,
      cumple,
      codigo,
      hp
    });
    const res = await postBackend(payload, () => manejarGenerarClave());

    if (res.result === "success" && res.clave) {
      guardarBorradorClave();
      guardarClaveLocal(res.clave);
      try { sessionStorage.removeItem(SESSION_KEY_ALUMNOS); } catch (_) {}

      const box = document.getElementById("claveGeneradaContainer");
      const codEl = document.getElementById("codGenerado");
      if (codEl) codEl.textContent = res.clave;
      if (box) box.style.display = "block";
      mostrarAlerta("alertGenerarClave", "success", "✅ ¡Clave Única generada y guardada con éxito!");
      mostrarToast("Clave Única generada: " + res.clave, "success");
    } else if (res.result === "duplicated") {
      mostrarAlerta("alertGenerarClave", "warning", res.message || "⚠️ Ya tienes una clave registrada.");
    } else {
      huboError = true;
      mostrarAlerta("alertGenerarClave", "error", res.message || "❌ No se pudo generar la clave.");
    }
  } catch (_) {
    huboError = true;
    mostrarAlerta("alertGenerarClave", "error", "❌ Error de red al conectar con el backend.");
  } finally {
    habilitarConCooldown(btn, "🔒 Generar Mi Clave Permanente", huboError);
  }
}

async function descargarCapturaClave() {
  const area = document.getElementById("claveCapturaArea");
  const claveTxt = (document.getElementById("codGenerado")?.textContent || "CLAVE").trim();
  if (!area || typeof window.html2canvas !== "function") {
    mostrarToast("Toma una captura de pantalla para guardar tu clave.", "info");
    return;
  }

  try {
    const canvas = await window.html2canvas(area, { scale: 2, backgroundColor: "#ffffff" });
    const enlace = document.createElement("a");
    enlace.download = "Clave_CENTED_" + claveTxt + ".png";
    enlace.href = canvas.toDataURL("image/png");
    enlace.click();
    mostrarToast("Imagen de tu clave descargada.", "success");
  } catch (_) {
    mostrarToast("No se pudo generar la imagen automática. Toma una captura.", "warning");
  }
}

function agregarBurbujaMisterio(texto, esUsuario) {
  const feed = document.getElementById("mystery-chat-feed");
  if (!feed) return;

  const burbuja = document.createElement("div");
  if (esUsuario) {
    burbuja.style.cssText =
      "align-self:flex-end;max-width:85%;background:var(--accent);color:#ffffff;" +
      "padding:.75rem 1rem;border-radius:12px 12px 2px 12px;font-size:.88rem;line-height:1.45;word-break:break-word;white-space:pre-line;";

    const titulo = document.createElement("div");
    titulo.style.cssText = "font-size:.7rem;opacity:.8;font-weight:700;margin-bottom:.25rem;";
    titulo.textContent = "🕵️ Anónimo (Tú)";

    const cuerpo = document.createElement("div");
    cuerpo.textContent = texto;

    burbuja.appendChild(titulo);
    burbuja.appendChild(cuerpo);
  } else {
    burbuja.style.cssText =
      "align-self:flex-start;max-width:85%;background:var(--fg);color:var(--bg);" +
      "padding:.75rem 1rem;border-radius:12px 12px 12px 2px;font-size:.88rem;line-height:1.45;white-space:pre-line;";
    burbuja.textContent = texto;
  }

  feed.appendChild(burbuja);
  feed.scrollTop = feed.scrollHeight;
}

async function enviarMensajeMisterio(e) {
  if (e && typeof e.preventDefault === "function") e.preventDefault();
  limpiarAlerta("alertMystery");

  if (!navigator.onLine) {
    mostrarAlerta("alertMystery", "error", "❌ Sin conexión a internet. Reconecta para enviar.");
    actualizarIndicadorRed("offline");
    return;
  }

  if (e && !verificarInteraccionBot()) {
    mostrarAlerta("alertMystery", "warning", "⏳ Espera un momento antes de enviar.");
    return;
  }
  const hp = (document.getElementById("mys-website")?.value || "").trim();
  if (hp !== "") return;

  const textarea = document.getElementById("mys-message");
  const mensajeRaw = (textarea?.value || "").trim();
  const mensajeLimpio = mensajeRaw
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "")
    .replace(/^[=+\-@\t\r]+/, "");

  if (mensajeLimpio.length < 3) {
    mostrarAlerta("alertMystery", "error", "❌ Escribe un mensaje de al menos 3 caracteres.");
    return;
  }

  const btn = document.getElementById("btnEnviarMisterio");
  if (btn) {
    btn.disabled = true;
    btn.textContent = "⏳ Enviando anónimamente...";
  }
  let huboError = false;

  try {
    const payload = await firmarPayload("caja_misterio", {
      mensaje: mensajeLimpio.slice(0, 800),
      hp
    });
    const res = await postBackend(payload, () => enviarMensajeMisterio());

    if (res.result === "success") {
      agregarBurbujaMisterio(mensajeLimpio, true);
      agregarBurbujaMisterio("✅ Mensaje enviado al correo del docente de forma 100% anónima.", false);
      if (textarea) textarea.value = "";
      const counter = document.getElementById("mys-char-count");
      if (counter) counter.textContent = "0 / 800 caracteres · 100% anónimo y privado";
      mostrarToast("Mensaje anónimo enviado.", "success");
    } else {
      huboError = true;
      mostrarAlerta("alertMystery", "error", res.message || "❌ No se pudo enviar el mensaje.");
    }
  } catch (_) {
    huboError = true;
    mostrarAlerta("alertMystery", "error", "❌ Error de conexión con el servidor.");
  } finally {
    habilitarConCooldown(btn, "✉️ Enviar Mensaje Anónimo", huboError);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  iniciarSplashBienvenida();
  actualizarReloj();
  setInterval(actualizarReloj, 1000);
  inicializarTema();
  cargarBorradorClave();
  inicializarGoogleAutoFill();
  actualizarIndicadorRed(navigator.onLine ? "online" : "offline");
  precalentarBackend();

  window.addEventListener("online", () => {
    actualizarIndicadorRed("online");
    mostrarToast("Conexión restablecida.", "success");
  });
  window.addEventListener("offline", () => {
    actualizarIndicadorRed("offline");
    mostrarToast("Sin conexión a internet.", "warning");
  });

  
  document.getElementById("eva-503-cerrar")?.addEventListener("click", ocultarError503);
  document.getElementById("eva-503-reintentar")?.addEventListener("click", async function () {
    if (!ultimaAccionFallida) return;
    this.disabled = true;
    this.textContent = "Reconectando...";
    ocultarError503();
    await ultimaAccionFallida();
  });

  
  document.getElementById("btn-menu-register")?.addEventListener("click", () => {
    limpiarAlerta("alertRegistro");
    cambiarVista("view-register");
    cargarClaveLocalEnRegistro();
    verificarEstadoGeoYUbicacion();
    cargarListaAlumnos(false);
  });

  document.getElementById("btn-menu-keygen")?.addEventListener("click", () => {
    limpiarAlerta("alertGenerarClave");
    cambiarVista("view-keygen");
    cargarBorradorClave();
    inicializarGoogleAutoFill();
  });

  document.getElementById("btn-menu-mystery")?.addEventListener("click", () => {
    limpiarAlerta("alertMystery");
    cambiarVista("view-mystery");
  });

  
  document.getElementById("btn-back-register")?.addEventListener("click", () => cambiarVista("view-menu"));
  document.getElementById("btn-back-keygen")?.addEventListener("click", () => cambiarVista("view-menu"));
  document.getElementById("btn-back-mystery")?.addEventListener("click", () => cambiarVista("view-menu"));
  document.getElementById("btn-menu-aula")?.addEventListener("click", () => {
    cambiarVista("view-aula-digital");
    cargarAulaDigitalPortal(false);
  });
  document.getElementById("btn-back-aula")?.addEventListener("click", () => cambiarVista("view-menu"));
  document.getElementById("btn-refresh-aula")?.addEventListener("click", () => cargarAulaDigitalPortal(true));
  document.getElementById("btn-clear-saved-key")?.addEventListener("click", limpiarClaveLocal);
  document.getElementById("btn-retry-geo")?.addEventListener("click", () => {
    verificarEstadoGeoYUbicacion();
  });

  const brandLogo = document.getElementById("brand-logo-img");
  if (brandLogo) {
    brandLogo.style.cursor = "pointer";
    brandLogo.title = "Volver al menú principal";
    brandLogo.setAttribute("role", "button");
    brandLogo.setAttribute("tabindex", "0");
    brandLogo.addEventListener("click", () => cambiarVista("view-menu"));
    brandLogo.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        cambiarVista("view-menu");
      }
    });
  }

  
  document.getElementById("reg-student-select")?.addEventListener("change", (e) => {
    const nombre = e.target.value;
    if (nombre) abrirModalAuthClave(nombre);
  });
  document.getElementById("btn-reload-students")?.addEventListener("click", () => cargarListaAlumnos(true));
  document.getElementById("btn-confirm-auth-clave")?.addEventListener("click", confirmarAuthClave);
  document.getElementById("btn-cancel-auth-clave")?.addEventListener("click", cerrarModalAuthClave);

  
  document.getElementById("form-register")?.addEventListener("submit", manejarRegistroAsistencia);
  document.getElementById("form-keygen")?.addEventListener("submit", manejarGenerarClave);
  document.getElementById("gen-phone")?.addEventListener("input", formatearTelefonoInput);
  document.getElementById("gen-birthday")?.addEventListener("input", formatearCumpleInput);
  document.getElementById("btn-guardar-clave-captura")?.addEventListener("click", descargarCapturaClave);

  
  ["gen-name", "gen-teacher", "gen-phone", "gen-email", "gen-birthday"].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("input", guardarBorradorClave);
    el.addEventListener("change", guardarBorradorClave);
  });

  
  document.getElementById("form-mystery")?.addEventListener("submit", enviarMensajeMisterio);
  document.getElementById("mys-message")?.addEventListener("input", (e) => {
    const len = e.target.value.length;
    const counter = document.getElementById("mys-char-count");
    if (counter) {
      counter.textContent = len + " / 800 caracteres · 100% anónimo y privado";
    }
  });
});

window.addEventListener("load", inicializarGoogleAutoFill);

const EVA_DOC_AULA_URL = "https://script.google.com/macros/s/AKfycbxT2vEm-ZfxobUGz9lxpRR9SrHbhQeGdFBRMzzzYu3h3jFTv1PzDFM-oXKcS6cWwMKY/exec";
const AULA_CACHE_KEY = "cented_aula_digital_cache_v2";

const DEFAULT_AULA_CONFIG = {
  version: 2,
  bienvenida: {
    modo: "auto",
    tituloEn: "Welcome to your morning classes!",
    cuerpoEn: "We hope you’re feeling well and make the most of every lesson.\n\nAt Grupo CENTED Academy Pro Education, we are here to support and guide you throughout your learning journey. We also ask for your cooperation, so please pay close attention.",
    tituloEs: "¡Sean bienvenidos a sus clases matutinas!",
    cuerpoEs: "Esperamos que se sientan bien y aprovechen cada enseñanza.\n\nEn Grupo CENTED Academy Pro Education estamos para servirles y guiarles en su aprendizaje; también necesitamos de su apoyo, prestando mucha atención.",
    logoId: "1WSK3TtrANV0uLqRKOY6jEGob-yex7tKQ",
    videoId: ""
  },
  secciones: [
    {
      id: "sec_verano",
      titulo: "PRÁCTICA INFORMÁTICA - CURSO DE VERANO",
      tema: "”DISEÑO GRÁFICO”",
      semanaModo: "auto",
      semanaManual: "",
      descripcion: "bajo normalización BY GRUPO CENTED ACADEMY PRO EDUCATION",
      videoId: "1LTVhB2VxV84ysARK4M9gY6GTxBq3ijvV",
      videoCrop: "auto",
      videoWidth: 0,
      videoHeight: 0,
      imagenId: "",
      links: [
        { titulo: "TECLADO - click", subtitulo: "Práctica de mecanografía en línea", url: "https://www.typing.com/es/student/tests", icono: "⌨️", preview: true },
        { titulo: "MOUSE - click", subtitulo: "Ejercicios de precisión y clic", url: "https://mouse-practice.com/", icono: "🖱️", preview: true },
        { titulo: "Carpeta de Recursos (Dropbox)", subtitulo: "Materiales y archivos de clase", url: "https://www.dropbox.com/scl/fo/n824rfnryuuvnb1tf9ze3/AC8FTgtO6-Nk6qaEPt-J2T4?rlkey=fuzz1zpkta16v3j2c620cqisq&st=e311szoj&dl=0", icono: "📁", preview: true }
      ]
    },
    {
      id: "sec_director",
      titulo: "PRÁCTICA INFORMÁTICA - DIRECTOR",
      tema: "Clase 32",
      semanaModo: "auto",
      semanaManual: "",
      descripcion: "Material práctico y recursos del módulo de dirección.",
      videoId: "1lUEDUTL1ZP79DkgDndZL2nOmADAIbYhs",
      videoCrop: "auto",
      videoWidth: 0,
      videoHeight: 0,
      imagenId: "",
      links: [
        { titulo: "Carpeta de Práctica (Dropbox)", subtitulo: "Descargar archivos base de clase", url: "https://www.dropbox.com/scl/fo/psrvu258w6j7ltltul6ak/AImKBcMLrcWTrOKk6SaQCwA?rlkey=mobo4nctc3c8mqm4ayvulb4pg&st=0pjod1ya&dl=0", icono: "📁", preview: true },
        { titulo: "Módulo de Clase / Recursos", subtitulo: "Acceso directo al contenido", url: "https://maualvarado1101.wixsite.com/my-site-1/blank-10-1#Section%209", icono: "🧭", preview: true }
      ]
    },
    {
      id: "sec_manana",
      titulo: "BIENVENIDOS GRUPO - MAÑANA",
      tema: "Clase 21 · Inicio de materia 8/8/26 · Inicio grupo 21/5/25",
      semanaModo: "auto",
      semanaManual: "",
      descripcion: "Acceso a guías, prácticas y recursos del grupo matutino.",
      videoId: "1wEEhc-rklNcyNTkkrEUiB-6Za0B8_Gk2",
      videoCrop: "auto",
      videoWidth: 0,
      videoHeight: 0,
      imagenId: "",
      links: [
        { titulo: "Entrar al Módulo de Clase", subtitulo: "Grupo Mañana — Recursos activos", url: "https://maualvarado1101.wixsite.com/my-site-1/blank-10-1#Section%209", icono: "☀️", preview: true }
      ]
    },
    {
      id: "sec_tarde",
      titulo: "BIENVENIDOS GRUPO - TARDE",
      tema: "Clase 14 · Inicio de materia 19/9/26 · Inicio grupo 15/2/25",
      semanaModo: "auto",
      semanaManual: "",
      descripcion: "Acceso a guías, prácticas y recursos del grupo vespertino.",
      videoId: "1RrWmj32lL62qoMphlP_L3lJRpNiOdKgw",
      videoCrop: "auto",
      videoWidth: 0,
      videoHeight: 0,
      imagenId: "",
      links: [
        { titulo: "Entrar al Módulo de Clase", subtitulo: "Grupo Tarde — Recursos activos", url: "https://maualvarado1101.wixsite.com/my-site-1/blank-10-1#Section%209", icono: "🌤️", preview: true }
      ]
    },
    {
      id: "sec_edicion_img",
      titulo: "EDICIÓN DE IMÁGENES — HERRAMIENTAS DE CLASE",
      tema: "Bancos, PNG, Texturas, Diseño e IA",
      semanaModo: "auto",
      semanaManual: "",
      descripcion: "Colección oficial de páginas para descargar imágenes de alta calidad, quitar fondos, aplicar texturas, medir en px/cm, crear paletas de color y generar o mejorar imágenes con IA.",
      videoId: "",
      videoCrop: "auto",
      videoWidth: 0,
      videoHeight: 0,
      imagenId: "",
      links: [
        { titulo: "Pinterest", subtitulo: "Descargar imágenes de alta calidad", url: "https://es.pinterest.com/", icono: "🖼️", preview: true },
        { titulo: "Unsplash", subtitulo: "Fotografías libres de alta resolución", url: "https://unsplash.com/es", icono: "📷", preview: true },
        { titulo: "Pixabay", subtitulo: "Banco gratuito de imágenes y vectores", url: "https://pixabay.com/es/", icono: "🎨", preview: true },
        { titulo: "Pexels", subtitulo: "Fotos y videos gratuitos", url: "https://www.pexels.com/es-es/", icono: "🎞️", preview: true },
        { titulo: "Magnific Imágenes", subtitulo: "Recursos visuales de alta calidad", url: "https://www.magnific.com/es/imagenes", icono: "✨", preview: true },
        { titulo: "Xtrafondos", subtitulo: "Fondos de pantalla HD/4K", url: "https://www.xtrafondos.com/", icono: "🖥️", preview: true },
        { titulo: "Photoroom (Quitar fondo PNG)", subtitulo: "Eliminar fondo automáticamente", url: "https://www.photoroom.com/es/tools/background-remover", icono: "✂️", preview: true },
        { titulo: "iLoveIMG (Eliminar fondo)", subtitulo: "Recorte rápido a PNG transparente", url: "https://www.iloveimg.com/es/eliminar-fondo", icono: "✂️", preview: true },
        { titulo: "Remove.bg", subtitulo: "Quitar fondo en segundos", url: "https://remove.bg/", icono: "✂️", preview: true },
        { titulo: "Texturelabs", subtitulo: "Texturas profesionales para diseño", url: "https://texturelabs.org/", icono: "🧱", preview: true },
        { titulo: "Magnific Texturelabs", subtitulo: "Texturas y vectores", url: "https://www.magnific.com/vectors/texturelabs", icono: "🧱", preview: true },
        { titulo: "Convertidor PX a CM", subtitulo: "Elementor — Píxeles a centímetros", url: "https://elementor.com/tools/px-to-cm/", icono: "📐", preview: true },
        { titulo: "Adobe Color Wheel", subtitulo: "Generador de paletas y rueda de color", url: "https://color.adobe.com/es/create/color-wheel", icono: "🎯", preview: true },
        { titulo: "Upscale.media", subtitulo: "Mejorar calidad de imagen gratis con IA", url: "https://www.upscale.media/es", icono: "🔍", preview: true },
        { titulo: "iLoveIMG (Redimensionar)", subtitulo: "Cambiar tamaño de imágenes", url: "https://www.iloveimg.com/es/redimensionar-imagen", icono: "📏", preview: true },
        { titulo: "Gemini", subtitulo: "IA para generar imágenes", url: "https://gemini.google.com/app", icono: "🤖", preview: true },
        { titulo: "Grok", subtitulo: "IA para generar imágenes", url: "https://grok.com/", icono: "🤖", preview: true },
        { titulo: "Meta AI", subtitulo: "Generador de imágenes Meta AI", url: "https://www.meta.ai/ai-image-generator/", icono: "🤖", preview: true },
        { titulo: "DeepAI Text2Img", subtitulo: "Generador texto a imagen", url: "https://deepai.org/es/machine-learning-model/text2img", icono: "🤖", preview: true }
      ]
    },
    {
      id: "sec_entregas_filebin",
      titulo: "¿CÓMO Y DÓNDE SUBO MIS ARCHIVOS O PRÁCTICAS DE CLASE?",
      tema: "Buzón de Entregas Oficial (Filebin)",
      semanaModo: "auto",
      semanaManual: "",
      descripcion: "Antes de subir cualquier archivo (Word, PDF, imagen, ZIP, etc.), cámbiale el nombre usando este formato obligatorio (sin espacios ni tildes):\n\nNombreApellido_Practica_Fecha\nEjemplo: JuanPerez_Practica1_12-12-2027\n\nPasos para subirlo:\n1. Renombra tu archivo con el formato indicado.\n2. Entra al buzón de entregas aquí abajo.\n3. Haz clic en \"More\" > \"Upload files\" (o arrastra el archivo a la pantalla) y espera a que cargue.",
      videoId: "",
      videoCrop: "auto",
      videoWidth: 0,
      videoHeight: 0,
      imagenId: "",
      links: [
        { titulo: "Abrir Buzón de Entregas (Filebin)", subtitulo: "Sube tu archivo como NombreApellido_Practica_Fecha", url: "https://filebin.net/8cdnvv6pjl29abcq", icono: "📤", preview: true }
      ]
    }
  ],
  footer: {
    titulo: "Bienvenido a tu Aula Digital",
    subtitulo: "Grupo Cented Academy Pro Education — Equipo Académico",
    imagenId: "1yIAK9Sylx6RjgveBhO81AMjMvVebZMtD"
  }
};

function calcularCalendarioAulaSV(serverDate) {
  if (serverDate && serverDate.fechaEs && serverDate.fechaEn && serverDate.semana) {
    return {
      semana: serverDate.semana,
      fechaEsCorto: serverDate.fechaEs,
      fechaEnCorto: serverDate.fechaEn
    };
  }
  const ahora = new Date();
  let svDate;
  try {
    const svStr = ahora.toLocaleString("en-US", { timeZone: ZONA_HORARIA_SV });
    svDate = new Date(svStr);
  } catch (_) {
    svDate = ahora;
  }

  const tmp = new Date(Date.UTC(svDate.getFullYear(), svDate.getMonth(), svDate.getDate()));
  const dayNum = tmp.getUTCDay() || 7;
  tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
  const semana = Math.ceil((((tmp - yearStart) / 86400000) + 1) / 7);

  const diasEs = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
  const diasEn = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const mesesEs = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  const mesesEn = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  return {
    semana,
    fechaEsCorto: `${diasEs[svDate.getDay()]} ${svDate.getDate()} de ${mesesEs[svDate.getMonth()]} del ${svDate.getFullYear()}, Semana ${semana}`,
    fechaEnCorto: `${diasEn[svDate.getDay()]}, ${mesesEn[svDate.getMonth()]} ${svDate.getDate()}, ${svDate.getFullYear()}, Week ${semana}`
  };
}

function resolverUrlDriveImagen(val) {
  const s = String(val || "").trim();
  if (!s) return "";
  if (/^https?:\/\//i.test(s) || /^\/?media\//i.test(s)) return s.replace(/^\/+/, "");
  return "https://drive.google.com/thumbnail?id=" + encodeURIComponent(s) + "&sz=w1200";
}

function extraerDriveIdAula(val) {
  const s = String(val || "").trim();
  if (!s) return "";
  const m = s.match(/\/d\/([A-Za-z0-9_-]{15,})/) || s.match(/[?&]id=([A-Za-z0-9_-]{15,})/);
  if (m) return m[1];
  if (!/^https?:\/\//i.test(s) && !/^\/?media\//i.test(s) && /^[A-Za-z0-9_-]{15,}$/.test(s)) return s;
  return "";
}

let aulaVideoObserver = null;
function observarVideoEnViewport(videoEl) {
  if (!videoEl) return;
  if (!("IntersectionObserver" in window)) {
    videoEl.play().catch(() => {});
    return;
  }
  if (!aulaVideoObserver) {
    aulaVideoObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const v = entry.target;
        if (entry.isIntersecting) {
          if (v.dataset.deferredSrc && !v.getAttribute("src")) {
            v.src = v.dataset.deferredSrc;
          }
          v.muted = true;
          v.volume = 0;
          v.play().catch(() => {});
        } else if (!v.paused) {
          try { v.pause(); } catch (_) {}
        }
      });
    }, { rootMargin: "220px 0px", threshold: 0.05 });
  }
  aulaVideoObserver.observe(videoEl);
}

function crearReproductorVideoAula(val, secOpts = {}) {
  const s = String(val || "").trim();
  if (!s) return null;
  const wrap = document.createElement("div");
  wrap.className = "aula-media-frame";

  
  const crop = secOpts.videoCrop || "auto";
  if (crop !== "auto" && /^\d+\/\d+$/.test(crop)) {
    wrap.style.aspectRatio = crop.replace("/", " / ");
  } else if (secOpts.videoWidth > 0 && secOpts.videoHeight > 0) {
    wrap.style.aspectRatio = `${secOpts.videoWidth} / ${secOpts.videoHeight}`;
  } else {
    wrap.style.aspectRatio = "3 / 4";
  }

  const esMediaLocal = /^\/?media\//i.test(s) || /^https:\/\/grupocented\.fyi\/media\//i.test(s);
  const driveId = esMediaLocal ? "" : extraerDriveIdAula(s);
  const fuentes = driveId
    ? [
        `https://drive.google.com/uc?export=download&confirm=t&id=${encodeURIComponent(driveId)}`,
        `https://drive.usercontent.google.com/download?id=${encodeURIComponent(driveId)}&export=download&confirm=t`
      ]
    : ((esMediaLocal || /^https?:\/\//i.test(s) || /\.(mp4|webm|mov)(\?.*)?$/i.test(s)) ? [s.replace(/^\/+media\//i, "media/")] : []);
  if (!fuentes.length) return null;

  let intento = 0;
  const video = document.createElement("video");
  video.autoplay = true;
  video.loop = true;
  video.muted = true;
  video.defaultMuted = true;
  video.volume = 0;
  video.playsInline = true;
  video.controls = false;
  video.disablePictureInPicture = true;
  video.setAttribute("muted", "");
  video.setAttribute("loop", "");
  video.setAttribute("autoplay", "");
  video.setAttribute("playsinline", "");
  video.preload = "metadata";
  if (secOpts.eagerMedia) { video.src = fuentes[0]; } else { video.dataset.deferredSrc = fuentes[0]; }

  
  video.addEventListener("volumechange", () => {
    if (!video.muted || video.volume > 0) {
      video.muted = true;
      video.volume = 0;
    }
  });
  video.addEventListener("ended", () => {
    video.currentTime = 0;
    video.muted = true;
    video.play().catch(() => {});
  });

  video.addEventListener("loadedmetadata", () => {
    if (crop === "auto" && video.videoWidth > 0 && video.videoHeight > 0) {
      wrap.style.aspectRatio = `${video.videoWidth} / ${video.videoHeight}`;
    }
    video.muted = true;
    video.volume = 0;
    video.play().catch(() => {});
  });

  video.addEventListener("error", () => {
    intento += 1;
    if (intento < fuentes.length) {
      video.src = fuentes[intento];
      return;
    }
    if (!driveId) return;
    wrap.textContent = "";
    const iframe = document.createElement("iframe");
    iframe.src = `https://drive.google.com/file/d/${encodeURIComponent(driveId)}/preview?autoplay=1&mute=1`;
    iframe.allow = "autoplay; encrypted-media";
    iframe.loading = "lazy";
    wrap.appendChild(iframe);
  });

  wrap.appendChild(video);
  observarVideoEnViewport(video);
  return wrap;
}

const ICONO_TUERCA_DRIVE_URL = "https://drive.google.com/thumbnail?id=10PFUWmSdYse-ETE-Fly9BNhV2xCPp5AJ&sz=w128";
let aulaLogoHostCache = null;

function leerLogoCacheHost(host) {
  if (!host) return "";
  if (!aulaLogoHostCache) {
    try {
      aulaLogoHostCache = JSON.parse(sessionStorage.getItem(SESSION_KEY_LOGO_CACHE) || "{}") || {};
    } catch (_) {
      aulaLogoHostCache = {};
    }
  }
  return typeof aulaLogoHostCache[host] === "string" ? aulaLogoHostCache[host] : "";
}

function guardarLogoCacheHost(host, url) {
  if (!host || !url) return;
  if (!aulaLogoHostCache) aulaLogoHostCache = {};
  aulaLogoHostCache[host] = url;
  try {
    sessionStorage.setItem(SESSION_KEY_LOGO_CACHE, JSON.stringify(aulaLogoHostCache));
  } catch (_) {}
}

function crearTarjetaEnlaceAula(lk, globalAutoLogo = true) {
  const urlRaw = String(lk.url || "").trim();
  const esValida = /^https?:\/\//i.test(urlRaw);
  const a = document.createElement("a");
  a.className = "aula-preview-card";
  a.href = esValida ? urlRaw : "#";
  if (esValida) {
    a.target = "_blank";
    a.rel = "noopener noreferrer";
  }

  let host = "";
  try {
    if (esValida) host = new URL(urlRaw).hostname.replace(/^www\./, "");
  } catch (_) {}

  const iconBox = document.createElement("div");
  iconBox.className = "aula-preview-icon";
  const usarAutoLogo = (globalAutoLogo !== false) && (lk.autoLogo !== false);

  const candidatos = [];
  if (usarAutoLogo) {
    const cachedLogo = leerLogoCacheHost(host);
    if (cachedLogo) candidatos.push(cachedLogo);
    if (lk.logoUrl && /^https?:\/\//i.test(lk.logoUrl) && candidatos.indexOf(lk.logoUrl) === -1) candidatos.push(lk.logoUrl);
    if (host) {
      const gFav = "https://www.google.com/s2/favicons?domain=" + encodeURIComponent(host) + "&sz=128";
      const dFav = "https://icons.duckduckgo.com/ip3/" + encodeURIComponent(host) + ".ico";
      if (candidatos.indexOf(gFav) === -1) candidatos.push(gFav);
      if (candidatos.indexOf(dFav) === -1) candidatos.push(dFav);
    }
  }
  candidatos.push(ICONO_TUERCA_DRIVE_URL);

  const imgLogo = document.createElement("img");
  let cIdx = 0;
  imgLogo.src = candidatos[0];
  imgLogo.alt = lk.titulo || "Enlace";
  imgLogo.loading = "lazy";
  imgLogo.decoding = "async";
  imgLogo.addEventListener("load", () => {
    if (host && imgLogo.src && imgLogo.src !== ICONO_TUERCA_DRIVE_URL) {
      guardarLogoCacheHost(host, imgLogo.src);
    }
  }, { once: true });
  imgLogo.addEventListener("error", () => {
    cIdx += 1;
    if (cIdx < candidatos.length) {
      imgLogo.src = candidatos[cIdx];
    } else {
      iconBox.textContent = "⚙️";
    }
  });
  iconBox.appendChild(imgLogo);

  const body = document.createElement("div");
  body.className = "aula-preview-body";

  const title = document.createElement("div");
  title.className = "aula-preview-title";
  title.textContent = lk.titulo || urlRaw || "Abrir enlace";
  body.appendChild(title);

  if (lk.subtitulo) {
    const sub = document.createElement("div");
    sub.className = "aula-preview-sub";
    sub.textContent = lk.subtitulo;
    body.appendChild(sub);
  }

  if (lk.preview !== false && host) {
    const dom = document.createElement("div");
    dom.className = "aula-preview-domain";
    dom.textContent = host + " ↗";
    body.appendChild(dom);
  }

  a.appendChild(iconBox);
  a.appendChild(body);
  return a;
}

function crearParrafoBienvenida(titulo, textoFecha, cuerpo, esAuto) {
  const wrap = document.createElement("div");
  wrap.className = "aula-welcome-block aula-welcome-copy";
  if (titulo) {
    wrap.appendChild(document.createTextNode(titulo + " "));
  }
  if (esAuto && textoFecha) {
    wrap.appendChild(document.createTextNode(textoFecha.prefix));
    const span = document.createElement("span");
    span.className = "aula-date-highlight";
    span.textContent = textoFecha.highlight;
    wrap.appendChild(span);
    wrap.appendChild(document.createTextNode(". "));
  }
  if (cuerpo) {
    wrap.appendChild(document.createTextNode(cuerpo));
  }
  return wrap;
}

let ultimaServerDateAula = null;
let aulaLastRenderedSig = "";
let aulaLastFetchTs = 0;
const AULA_CLIENT_TTL_MS = 90000;

function firmaConfigAula(config, serverDate) {
  try {
    return JSON.stringify(config || {}) + "|" + JSON.stringify(serverDate || null);
  } catch (_) {
    return "";
  }
}

function renderizarAulaDigitalPortal(config, serverDate) {
  const cfg = config || DEFAULT_AULA_CONFIG;
  if (serverDate) ultimaServerDateAula = serverDate;
  const sig = firmaConfigAula(cfg, ultimaServerDateAula);
  if (sig && sig === aulaLastRenderedSig) return;
  aulaLastRenderedSig = sig;
  const cal = calcularCalendarioAulaSV(ultimaServerDateAula);

  
  const wMount = document.getElementById("aula-welcome-mount");
  if (wMount) {
    wMount.innerHTML = "";
    const b = cfg.bienvenida || DEFAULT_AULA_CONFIG.bienvenida;
    const hero = document.createElement("div");
    hero.className = "aula-hero-centered";

    const brand = document.createElement("div");
    brand.className = "aula-hero-brand";
    const logo = document.createElement("img");
    logo.className = "aula-hero-logo";
    logo.src = b.logoId ? resolverUrlDriveImagen(b.logoId) : "LOGO-lite.png";
    logo.alt = "Grupo CENTED";
    logo.addEventListener("error", () => { logo.src = "LOGO-lite.png"; }, { once: true });
    brand.appendChild(logo);

    const bTxt = document.createElement("div");
    bTxt.className = "aula-hero-brand-text";
    const bTitle = document.createElement("div");
    bTitle.className = "aula-hero-brand-title";
    bTitle.textContent = "GRUPO CENTED";
    const bSub = document.createElement("div");
    bSub.className = "aula-hero-brand-sub";
    bSub.textContent = "ACADEMY PRO EDUCATION";
    bTxt.appendChild(bTitle);
    bTxt.appendChild(bSub);
    brand.appendChild(bTxt);
    hero.appendChild(brand);

    const esAuto = (b.modo || "auto") === "auto";
    hero.appendChild(crearParrafoBienvenida(
      b.tituloEn || "Welcome to your morning classes!",
      { prefix: "Today is ", highlight: cal.fechaEnCorto },
      b.cuerpoEn || "",
      esAuto
    ));
    hero.appendChild(crearParrafoBienvenida(
      b.tituloEs || "¡Sean bienvenidos a sus clases matutinas!",
      { prefix: "Hoy es ", highlight: cal.fechaEsCorto },
      b.cuerpoEs || "",
      esAuto
    ));

    if (b.videoId) {
      const vPlayer = crearReproductorVideoAula(b.videoId, { videoCrop: "16/9", eagerMedia: true });
      if (vPlayer) {
        vPlayer.style.maxWidth = "680px";
        vPlayer.style.marginTop = "1.5rem";
        hero.appendChild(vPlayer);
      }
    }
    wMount.appendChild(hero);
  }

  
  const sMount = document.getElementById("aula-sections-mount");
  if (sMount) {
    sMount.textContent = "";
    const secs = Array.isArray(cfg.secciones) ? cfg.secciones : [];
    const frag = document.createDocumentFragment();
    let mediaIndex = 0;

    secs.forEach((sec) => {
      const secEl = document.createElement("section");
      secEl.className = "aula-editorial-section";

      const tieneMedia = Boolean(sec.videoId || sec.imagenId);
      const container = document.createElement("div");

      const contentCol = document.createElement("div");
      contentCol.className = "aula-content-col";

      if (sec.titulo) {
        const kicker = document.createElement("h3");
        kicker.className = "aula-ed-kicker";
        kicker.textContent = sec.titulo;
        contentCol.appendChild(kicker);
      }
      if (sec.tema) {
        const tema = document.createElement("div");
        tema.className = "aula-ed-tema";
        tema.textContent = sec.tema;
        contentCol.appendChild(tema);
      }

      const divider = document.createElement("div");
      divider.className = "aula-ed-divider";
      contentCol.appendChild(divider);

      if (sec.semanaModo !== "ocultar") {
        const wDiv = document.createElement("div");
        wDiv.className = "aula-ed-week";
        wDiv.textContent = (sec.semanaModo === "manual" && sec.semanaManual)
          ? sec.semanaManual
          : ("Semana " + cal.semana);
        contentCol.appendChild(wDiv);
      }

      if (sec.descripcion) {
        const desc = document.createElement("div");
        desc.className = "aula-ed-desc";
        desc.textContent = sec.descripcion;
        contentCol.appendChild(desc);
      }

      const links = Array.isArray(sec.links) ? sec.links : [];
      if (links.length) {
        const lGrid = document.createElement("div");
        lGrid.className = "aula-links-grid";
        links.forEach((lk) => lGrid.appendChild(crearTarjetaEnlaceAula(lk, cfg.autoLogoUrl !== false)));
        contentCol.appendChild(lGrid);
      }

      if (tieneMedia) {
        const invertir = (mediaIndex % 2 === 1);
        const esPrimero = mediaIndex === 0;
        mediaIndex += 1;
        container.className = "aula-split-grid" + (invertir ? " invert" : "");

        const mediaCol = document.createElement("div");
        mediaCol.className = "aula-media-col";

        if (sec.videoId) {
          const vPlayer = crearReproductorVideoAula(sec.videoId, Object.assign({}, sec, { eagerMedia: esPrimero }));
          if (vPlayer) mediaCol.appendChild(vPlayer);
        } else if (sec.imagenId) {
          const imgFrame = document.createElement("div");
          imgFrame.className = "aula-media-frame";
          const img = document.createElement("img");
          img.src = resolverUrlDriveImagen(sec.imagenId);
          img.alt = sec.titulo || "Aula Digital";
          img.loading = esPrimero ? "eager" : "lazy";
          img.decoding = "async";
          imgFrame.appendChild(img);
          mediaCol.appendChild(imgFrame);
        }

        container.appendChild(mediaCol);
        container.appendChild(contentCol);
      } else {
        container.className = "aula-single-col";
        container.appendChild(contentCol);
      }

      secEl.appendChild(container);
      frag.appendChild(secEl);
    });
    sMount.appendChild(frag);
  }

  
  const fMount = document.getElementById("aula-footer-mount");
  if (fMount) {
    fMount.innerHTML = "";
    const f = cfg.footer || DEFAULT_AULA_CONFIG.footer;
    const fWrap = document.createElement("div");
    fWrap.className = "aula-footer-editorial";

    const fTitle = document.createElement("h3");
    fTitle.className = "aula-ed-tema";
    fTitle.style.marginBottom = ".35rem";
    fTitle.textContent = f.titulo || "Bienvenido a tu Aula Digital";
    const fSub = document.createElement("div");
    fSub.className = "aula-ed-desc";
    fSub.style.marginBottom = "0";
    fSub.textContent = f.subtitulo || "Grupo Cented Academy Pro Education";
    fWrap.appendChild(fTitle);
    fWrap.appendChild(fSub);

    if (f.imagenId) {
      const img = document.createElement("img");
      img.src = resolverUrlDriveImagen(f.imagenId);
      img.alt = "Aula Digital CENTED";
      img.loading = "lazy";
      img.decoding = "async";
      fWrap.appendChild(img);
    }
    fMount.appendChild(fWrap);
  }

  observarAnimacionesScrollAula();
}

function observarAnimacionesScrollAula() {
  const targets = document.querySelectorAll(".aula-editorial-section, .aula-footer-editorial");
  if (!targets.length) return;
  if (!("IntersectionObserver" in window)) {
    targets.forEach((el) => el.classList.add("is-visible"));
    return;
  }
  const obs = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08, rootMargin: "0px 0px -30px 0px" });
  targets.forEach((el, i) => {
    if (i === 0) el.classList.add("is-visible");
    else obs.observe(el);
  });
}

let aulaFetchEnCurso = false;

function cargarAulaPorJSONP(baseUrl) {
  return new Promise((resolve, reject) => {
    const cbName = "__centedAulaCb_" + Date.now() + "_" + Math.floor(Math.random() * 10000);
    const script = document.createElement("script");
    let terminado = false;
    const timer = setTimeout(() => {
      if (terminado) return;
      terminado = true;
      limpiar();
      reject(new Error("Tiempo de espera JSONP agotado"));
    }, 9000);

    function limpiar() {
      clearTimeout(timer);
      try { delete window[cbName]; } catch (_) { window[cbName] = undefined; }
      if (script.parentNode) script.parentNode.removeChild(script);
    }

    window[cbName] = (json) => {
      if (terminado) return;
      terminado = true;
      limpiar();
      if (json && json.ok && json.config) resolve({ config: json.config, serverDate: json.serverDate || null });
      else reject(new Error("JSONP sin configuración"));
    };

    script.onerror = () => {
      if (terminado) return;
      terminado = true;
      limpiar();
      reject(new Error("Error cargando JSONP"));
    };

    let safeBase = "";
    try {
      const parsed = new URL(baseUrl);
      if (parsed.protocol === "https:" && parsed.hostname === "script.google.com") {
        safeBase = parsed.toString();
      }
    } catch (_) {}
    if (!safeBase) {
      limpiar();
      reject(new Error("Origen JSONP no autorizado"));
      return;
    }
    const sep = safeBase.includes("?") ? "&" : "?";
    script.src = safeBase + sep + "action=obtener_aula_digital&callback=" + encodeURIComponent(cbName) + "&_t=" + Date.now();
    document.head.appendChild(script);
  });
}

async function intentarLeerAulaDesdeUrl(baseUrl) {
  const url = baseUrl + (baseUrl.includes("?") ? "&" : "?") + "action=obtener_aula_digital&_t=" + Date.now();
  try {
    const resp = await fetch(url, { method: "GET", redirect: "follow" });
    if (!resp.ok) throw new Error("HTTP " + resp.status);
    const rawText = await resp.text();
    const json = JSON.parse(rawText);
    if (json && json.ok && json.config) return { config: json.config, serverDate: json.serverDate || null };
  } catch (_) {
    
    return await cargarAulaPorJSONP(baseUrl);
  }
  throw new Error("Respuesta sin configuración de Aula");
}

async function cargarAulaDigitalPortal(forzar = false) {
  const badge = document.getElementById("aula-sync-badge");
  if (!forzar && aulaLastRenderedSig && (Date.now() - aulaLastFetchTs) < AULA_CLIENT_TTL_MS) {
    return;
  }
  if (!aulaLastRenderedSig) {
    let inicial = DEFAULT_AULA_CONFIG;
    try {
      const cached = localStorage.getItem(AULA_CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed && Array.isArray(parsed.secciones)) inicial = parsed;
      }
    } catch (_) {}
    renderizarAulaDigitalPortal(inicial);
  }
  if (aulaFetchEnCurso && !forzar) return;
  if (!esOrigenAutorizado()) return;
  aulaFetchEnCurso = true;
  if (badge) badge.textContent = "⏳ Sincronizando...";

  try {
    let configRemota = null;
    let ultimoError = null;
    const endpoints = [EVA_DOC_AULA_URL];
    if (typeof SCRIPT_URL === "string" && SCRIPT_URL && SCRIPT_URL !== EVA_DOC_AULA_URL) {
      endpoints.push(SCRIPT_URL);
    }

    for (const ep of endpoints) {
      try {
        configRemota = await intentarLeerAulaDesdeUrl(ep);
        if (configRemota) break;
      } catch (e) {
        ultimoError = e;
      }
    }

    if (configRemota && configRemota.config) {
      aulaLastFetchTs = Date.now();
      try { localStorage.setItem(AULA_CACHE_KEY, JSON.stringify(configRemota.config)); } catch (_) {}
      renderizarAulaDigitalPortal(configRemota.config, configRemota.serverDate || null);
      if (badge) {
        const h = new Date().toLocaleTimeString("es-SV", { hour: "2-digit", minute: "2-digit" });
        badge.textContent = "✓ Sincronizado (" + h + ")";
      }
      if (forzar) mostrarToast("Aula Digital sincronizada con EVA-DOC.", "success");
    } else {
      throw ultimoError || new Error("Sin conexión con EVA-DOC");
    }
  } catch (err) {
    if (badge) badge.textContent = "⚠️ Modo local (revisar acceso en EVA-DOC)";
    if (forzar) {
      mostrarToast("No se pudo conectar con EVA-DOC. Verifica que el despliegue esté en 'Cualquier usuario'.", "error");
    }
  } finally {
    aulaFetchEnCurso = false;
  }
}

let adminTempPwdEnMemoria = "";

function mostrarErrorAdminModal(msg) {
  const box = document.getElementById("aula-admin-error");
  if (!box) return;
  if (!msg) {
    box.style.display = "none";
    box.textContent = "";
    return;
  }
  box.className = "alert-box error";
  box.textContent = msg;
  box.style.display = "block";
}

function abrirModalAdminAula() {
  const overlay = document.getElementById("aula-admin-overlay");
  if (!overlay) return;
  mostrarErrorAdminModal("");
  overlay.classList.add("activo");
  document.getElementById("aula-admin-pwd")?.focus();
}

function cerrarModalAdminAula() {
  document.getElementById("aula-admin-overlay")?.classList.remove("activo");
  
  const step3 = document.getElementById("aula-admin-step3");
  if (!step3 || step3.style.display === "none") {
    adminTempPwdEnMemoria = "";
    const pwdEl = document.getElementById("aula-admin-pwd");
    const otpEl = document.getElementById("aula-admin-otp");
    if (pwdEl) pwdEl.value = "";
    if (otpEl) otpEl.value = "";
  }
}

function bloquearSesionAdminAula() {
  adminTempPwdEnMemoria = "";
  const pwdEl = document.getElementById("aula-admin-pwd");
  const otpEl = document.getElementById("aula-admin-otp");
  if (pwdEl) pwdEl.value = "";
  if (otpEl) otpEl.value = "";
  document.getElementById("aula-admin-unlocked-title").textContent = "";
  document.getElementById("aula-admin-unlocked-body").textContent = "";
  document.getElementById("aula-admin-step1").style.display = "block";
  document.getElementById("aula-admin-step2").style.display = "none";
  document.getElementById("aula-admin-step3").style.display = "none";
  mostrarErrorAdminModal("");
}

function esUrlHttpSegura(urlStr) {
  try {
    const u = new URL(urlStr);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch (_) {
    return false;
  }
}

function renderizarTextoPlanoConLinks(container, texto) {
  if (!container) return;
  container.textContent = "";
  const raw = String(texto || "");
  const regex = /(https?:\/\/[^\s<>"']+)/gi;
  let lastIdx = 0;
  let match;
  while ((match = regex.exec(raw)) !== null) {
    if (match.index > lastIdx) {
      container.appendChild(document.createTextNode(raw.slice(lastIdx, match.index)));
    }
    const urlStr = match[1];
    if (esUrlHttpSegura(urlStr)) {
      const a = document.createElement("a");
      a.href = urlStr;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = urlStr;
      container.appendChild(a);
    } else {
      container.appendChild(document.createTextNode(urlStr));
    }
    lastIdx = regex.lastIndex;
  }
  if (lastIdx < raw.length) {
    container.appendChild(document.createTextNode(raw.slice(lastIdx)));
  }
}

async function postAdminBackendAula(paramsObj) {
  if (!esOrigenAutorizado()) {
    throw new Error("Origen no autorizado.");
  }
  const body = new URLSearchParams(paramsObj);
  const resp = await fetch(EVA_DOC_AULA_URL, {
    method: "POST",
    body,
    redirect: "follow",
    cache: "no-store"
  });
  if (!resp.ok) throw new Error("HTTP " + resp.status);
  const txt = await resp.text();
  return JSON.parse(txt);
}

async function solicitarCodigoAdminPortal() {
  const pwd = (document.getElementById("aula-admin-pwd")?.value || "").trim();
  const btn = document.getElementById("btn-aula-admin-send-otp");
  mostrarErrorAdminModal("");
  if (!pwd) {
    mostrarErrorAdminModal("Ingresa la contraseña de administrador.");
    return;
  }
  if (btn) { btn.disabled = true; btn.textContent = "⏳ Verificando y enviando código..."; }
  let huboError = false;
  try {
    const res = await postAdminBackendAula({ action: "admin_solicitar_codigo", pwd });
    if (!res || !res.ok) {
      huboError = true;
      mostrarErrorAdminModal(res?.msg || "Contraseña incorrecta.");
      return;
    }
    adminTempPwdEnMemoria = pwd;
    const pwdInput = document.getElementById("aula-admin-pwd");
    if (pwdInput) pwdInput.value = "";
    document.getElementById("aula-admin-otp-msg").textContent = res.msg || "Código enviado a tu Gmail.";
    document.getElementById("aula-admin-step1").style.display = "none";
    document.getElementById("aula-admin-step2").style.display = "block";
    document.getElementById("aula-admin-otp")?.focus();
  } catch (err) {
    huboError = true;
    mostrarErrorAdminModal("Error de conexión con EVA-DOC. Verifica que esté publicado para 'Cualquier usuario'.");
  } finally {
    habilitarConCooldown(btn, "📩 Solicitar código dinámico al Gmail", huboError);
  }
}

async function verificarCodigoAdminPortal() {
  const codigo = (document.getElementById("aula-admin-otp")?.value || "").trim();
  const btn = document.getElementById("btn-aula-admin-verify-otp");
  mostrarErrorAdminModal("");
  if (!/^\d{6}$/.test(codigo)) {
    mostrarErrorAdminModal("Ingresa el código numérico de 6 dígitos enviado a tu Gmail.");
    return;
  }
  if (btn) { btn.disabled = true; btn.textContent = "⏳ Validando código..."; }
  let huboError = false;
  try {
    const res = await postAdminBackendAula({
      action: "admin_verificar_codigo",
      pwd: adminTempPwdEnMemoria,
      codigo
    });
    if (!res || !res.ok || !res.admin) {
      huboError = true;
      mostrarErrorAdminModal(res?.msg || "Código inválido o expirado.");
      return;
    }
    adminTempPwdEnMemoria = "";
    document.getElementById("aula-admin-pwd").value = "";
    document.getElementById("aula-admin-otp").value = "";
    document.getElementById("aula-admin-step2").style.display = "none";
    document.getElementById("aula-admin-step3").style.display = "block";
    document.getElementById("aula-admin-unlocked-title").textContent = res.admin.titulo || "Administración";
    renderizarTextoPlanoConLinks(document.getElementById("aula-admin-unlocked-body"), res.admin.descripcion || "");
    document.getElementById("aula-admin-unlocked-date").textContent = res.admin.updatedAt ? ("Actualizado: " + res.admin.updatedAt) : "";
  } catch (err) {
    huboError = true;
    mostrarErrorAdminModal("No se pudo validar el código con el servidor.");
  } finally {
    habilitarConCooldown(btn, "🔓 Verificar y Desbloquear", huboError);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("btn-aula-admin-open")?.addEventListener("click", abrirModalAdminAula);
  document.getElementById("btn-aula-admin-close")?.addEventListener("click", cerrarModalAdminAula);
  document.getElementById("btn-aula-admin-lock")?.addEventListener("click", bloquearSesionAdminAula);
  document.getElementById("btn-aula-admin-send-otp")?.addEventListener("click", solicitarCodigoAdminPortal);
  document.getElementById("btn-aula-admin-verify-otp")?.addEventListener("click", verificarCodigoAdminPortal);
  document.getElementById("btn-aula-admin-resend")?.addEventListener("click", () => {
    document.getElementById("aula-admin-step2").style.display = "none";
    document.getElementById("aula-admin-step1").style.display = "block";
    mostrarErrorAdminModal("");
  });
});
