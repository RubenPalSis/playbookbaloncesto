# Playbook Baloncesto 🏀

**[Abrir la aplicación](https://rubenpalsis.github.io/playbookbaloncesto/)**

Biblioteca y pizarra táctica para entrenadores de baloncesto. **Tecnologías:** React, TypeScript, Vite, IndexedDB y Service Worker. La aplicación funciona localmente y no requiere una cuenta ni una suscripción.

Cuaderno en español para entrenadores de baloncesto. Proyecto independiente, sin Firebase, servicios de pago, cuentas ni integración con GestionaTeam.

- Biblioteca: 210 ejercicios originales, 15 fundamentos, 8 categorías de edad, diagramas y animación por pasos.
- Sesiones: 100 planes de 90 minutos con objetivos diferenciados. Edición local y exportación PDF, resumen o JSON editable.
- Pizarra: media pista o pista completa, fichas, curvas interactivas, secuencias simultáneas, reproducción y exportación a SVG, SVG animado y PDF.
- 14 sistemas tácticos y 13 guías originales. Los enlaces oficiales amplían cada guía, pero no se copian sus manuales.
- Scouting, temporadas, calendario, objetivos y evaluación de jugadores.
- PWA instalable, modo claro/oscuro y almacenamiento IndexedDB. Favoritos, carpetas, etiquetas, recientes y copias JSON.

## Ejecutar y probar

Node.js 22.12 o posterior. El sitio usa el prefijo `/playbookbaloncesto/`.

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
npx playwright install chromium webkit
npm run test:e2e
```

Instalación y modo sin conexión: abre la versión publicada o la vista previa de producción y espera a que el service worker termine de guardar la versión. En Chrome/Edge se puede instalar desde la app o el menú del navegador; en iOS, Safari → Compartir → Añadir a pantalla de inicio. No se cachean enlaces externos. El navegador puede purgar sus datos: exporta una copia desde Mi colección. No hay sincronización entre dispositivos; los datos personales nunca van a GitHub ni a un servicio remoto. Una exportación completa puede contener datos personales, así que no la compartas ni la subas a un repositorio público.

Las sesiones se pueden compartir como texto usando el menú del dispositivo, como PDF o como JSON editable. Los archivos JSON se importan en Mi colección. Al restaurar una copia completa, se pide confirmación antes de reemplazar los datos locales.

## Arquitectura

- `src/content/`: catálogo original, itinerarios de sesiones, sistemas y guías con fuentes.
- `src/board/`: motor de geometría, fotogramas, editor, reproductor SVG y exportación.
- `src/storage.ts`: contrato de copia versionado, validación de archivos y persistencia IndexedDB.
- `src/Planning.tsx`: calendario, fichas rivales, informes y evolución.
- `scripts/pwa.mjs`: genera el service worker y manifiesto de caché de cada compilación.
- `tests/` y `e2e/`: contratos del catálogo, geometría, datos importados y navegación de usuario.

Las rutas con hash funcionan sin CDN ni enrutamiento del servidor. El contenido permanente y los datos del usuario están separados. Para una integración futura, usa los tipos de dominio y el contrato JSON versionado; cualquier sincronización requeriría permisos y consentimiento explícito.

## Publicación

GitHub Pages usa GitHub Actions. Un cambio en `main` se publica únicamente después de instalación reproducible, pruebas, compilación y pruebas de escritorio y móvil. No se requieren claves ni Firebase para este despliegue.

URL: <https://rubenpalsis.github.io/playbookbaloncesto/>
