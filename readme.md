# 🎓 Aula Digital & Control de Asistencia — Grupo CENTED Academy Pro Education

Portal web progresivo (PWA) oficial del **Departamento de Sistemas Informáticos** de **Grupo CENTED Academy Pro Education** (El Salvador), diseñado para el registro de asistencia estudiantil, gestión de claves de acceso, comunicación anónima con docentes y acceso directo al Aula Digital.

🌐 **Portal en producción:** [https://grupocented.fyi/](https://grupocented.fyi/)

## ✨ Funcionalidades Principales

- **01 · Registro de Asistencia**
  - Registro rápido mediante Clave Única de 4 caracteres y selección de turno (`Mañana` / `Tarde`).
  - Validación de ubicación (GPS) cuando está habilitada por el docente.
  - Recordatorio opcional de clave en el navegador del dispositivo y consulta asistida por el docente.
- **02 · Generación de Clave Única**
  - Creación de clave permanente para nuevos estudiantes.
  - Autocompletado opcional de nombre y correo con Google.
  - Descarga directa del comprobante de la clave en imagen PNG.
- **03 · Aula Digital y Comunidad**
  - Acceso directo al Aula Digital institucional, recursos de clase, grupos oficiales de WhatsApp y playlist colaborativa.
- **04 · Caja del Misterio**
  - Buzón anónimo para enviar dudas, sugerencias o peticiones académicas sin solicitar datos de identidad.
- **Experiencia de Uso y Rendimiento**
  - **Modo Claro / Oscuro** y reloj en vivo (zona horaria de El Salvador).
  - Indicador de estado de conexión y reintento ante fallos temporales de red.
  - Carga optimizada de recursos multimedia, avisos institucionales dinámicos y metadatos SEO/Open Graph.

## 🔒 Seguridad y Privacidad

- Comunicación bajo **HTTPS** con dominio propio (`grupocented.fyi`).
- Política de seguridad de contenido (**CSP**) y cabeceras de protección en el cliente.
- Validación y controles de acceso gestionados en el servidor (sin credenciales ni claves privadas en el repositorio).
- Uso mínimo de almacenamiento local en el dispositivo y cumplimiento de la [Política de Privacidad](politica_privacidad_cented.pdf).

Para reportar un problema de seguridad, revisa [SECURITY.md](SECURITY.md).

## 📁 Estructura del Repositorio

```text
asistencia-cented/
├── media/                         # Recursos multimedia optimizados del Aula Digital
├── index.html                     # Estructura principal e interfaz del portal
├── script.js                      # Lógica de formularios, vistas y utilidades del cliente
├── rebranding.js                  # Carga dinámica de marca y avisos institucionales
├── rebranding.css                 # Estilos complementarios de identidad visual
├── manifest.json                  # Configuración PWA (instalable en móvil y escritorio)
├── CNAME                          # Configuración del dominio personalizado (grupocented.fyi)
├── LOGO.png / LOGO-lite.png       # Recursos gráficos institucionales
├── politica_privacidad_cented.pdf # Documento oficial de privacidad y tratamiento de datos
├── SECURITY.md                    # Política de seguridad y reporte responsable
├── robots.txt                     # Directivas para rastreadores web
├── sitemap.xml                    # Mapa del sitio para indexación
└── readme.md                      # Documentación del repositorio
