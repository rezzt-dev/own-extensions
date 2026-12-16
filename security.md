# SECURITY POLICY

## CASTELLANO

### Versiones con soporte

Todavía no hay versiones publicadas. Hasta la primera publicación, el único código mantenido es el de la rama `main` (hoy, `projects/zreader`, `projects/linkedin-fullwidth`, `projects/github-suite` y `projects/claude-sidebar`).

### Cómo informar de una vulnerabilidad

No abras una incidencia pública para un fallo de seguridad. Escribe a `contacto@rezzt.dev` con:

- la extensión afectada y su versión o commit;
- una descripción del problema y los pasos para reproducirlo;
- el impacto que crees que tiene (por ejemplo, fuga de datos, ejecución de código o permisos excesivos).

Se acusará recibo lo antes posible, se confirmará o descartará el fallo y se avisará cuando haya una corrección. No se fijan plazos concretos porque el proyecto lo mantiene una sola persona. `TODO(owner)`: valorar activar los avisos privados de vulnerabilidades de GitHub y enlazarlos aquí.

### Alcance

Se consideran vulnerabilidades, entre otras:

- permisos o accesos a sitios más amplios de lo que una extensión necesita;
- inyección de código o ejecución de código remoto desde una extensión;
- salida de datos del navegador (historial, contenido de páginas, ajustes) hacia terceros;
- dependencias con vulnerabilidades conocidas que afecten a una extensión empaquetada.

No se consideran vulnerabilidades los fallos de estilo en webs de terceros (por ejemplo, un control mal pintado en una página) ni los cambios de esas webs que rompan un selector.

### Compromisos de diseño

Son objetivos de desarrollo que cada extensión debe cumplir antes de publicarse; hoy no hay ninguna publicada:

- permisos mínimos, acotados a los dominios necesarios, y justificados en la documentación de cada extensión (`zreader` necesita acceso a todos los sitios por su función);
- sin telemetría, sin código remoto y sin `eval`; solo las peticiones de red que exige la función de cada extensión;
- los ajustes del usuario se guardan solo en el almacenamiento del navegador;
- verificación con `web-ext lint` y revisión de dependencias en cada versión.

---

## ENGLISH

### Supported versions

There are no published versions yet. Until the first release, the only maintained code is the `main` branch (today, `projects/zreader`, `projects/linkedin-fullwidth`, `projects/github-suite` and `projects/claude-sidebar`).

### How to report a vulnerability

Do not open a public issue for a security flaw. Write to `contacto@rezzt.dev` with:

- the affected extension and its version or commit;
- a description of the problem and the steps to reproduce it;
- the impact you believe it has (for example, data leak, code execution or excessive permissions).

Receipt will be acknowledged as soon as possible, the flaw will be confirmed or ruled out, and you will be told when a fix is available. No fixed deadlines are promised because the project is maintained by one person. `TODO(owner)`: consider enabling GitHub private vulnerability reporting and linking it here.

### Scope

Vulnerabilities include, among others:

- permissions or site access broader than an extension needs;
- code injection or remote code execution from an extension;
- browser data (history, page content, settings) leaving the browser towards third parties;
- known-vulnerable dependencies that affect a packaged extension.

Cosmetic glitches on third-party sites (for example, a badly painted control on a page) and site changes that break a selector are not vulnerabilities.

### Design commitments

These are development goals every extension must meet before being published; none is published today:

- minimal permissions, limited to the needed domains and justified in each extension's documentation (`zreader` needs access to all sites because of its function);
- no telemetry, no remote code and no `eval`; only the network requests each extension's function requires;
- user settings are stored only in the browser's storage;
- `web-ext lint` verification and dependency review for every release.
