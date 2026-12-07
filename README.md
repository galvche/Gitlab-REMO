<img width="1200" height="627" alt="image" src="https://github.com/user-attachments/assets/3edc6431-7ec8-4ddc-8d14-1f4229a59d1b" />


# GitLab Monitor

Panel web local para consultar proyectos GitLab, entornos, actividad y auditorías.

## Estructura

- `index.HTML`: punto de entrada y dependencias de interfaz.
- `pages/dashboard.html`: estructura de la aplicación.
- `css/styles.css`: estilos propios.
- `js/`: estado, inicio, sincronización, navegación, chatbot y utilidades separados.
- `server.js`: servidor local, proxy autenticado a la API de GitLab y clonación con Git.
- `data/demo-projects.json`: 15 proyectos de demostración; tres incluyen archivos de ejemplo.
- `gitlab-monitor-data.json`: configuración/caché local, sin credenciales.
- `gitlab-monitor-secrets.json`: credenciales locales en texto plano; lo crea la app y está excluido de Git.
- `gitlab-copies-cache.json`: caché de auditoría local.

## Ejecutar

Las páginas y los datos se cargan con `fetch`. Desde esta carpeta, inicia el servidor local:

```powershell
node server.js
```

Abre <http://127.0.0.1:8765>. Mantén `gitlab-monitor-secrets.json` fuera de copias compartidas y no publiques credenciales. El archivo está bloqueado para las rutas estáticas del servidor, aunque permanece legible para otros procesos y usuarios con acceso a tu equipo.

El servidor local envía las llamadas a la API de GitLab para evitar bloqueos CORS; el token se carga desde el JSON local y no se manda en encabezados desde el navegador. El proxy permite actualizaciones limitadas a los metadatos de un proyecto. El botón **Clonar con Git** clona los repositorios remotos en `clones/`. Necesitas Git instalado y, para proyectos privados, Git Credential Manager configurado. No se copia el token a la URL ni al comando de clonación.

Desde la configuración puedes crear, con confirmación explícita, los 15 proyectos plantilla como proyectos privados en tu espacio personal de GitLab.

## Conectar GitLab

Configura la URL, un token personal con los permisos mínimos necesarios y los IDs de tus proyectos desde el menú de tres puntos. `read_api` basta para monitorizar; crear proyectos o cambiar metadatos requiere `api`. Al guardar, la URL y el token se escriben en `gitlab-monitor-secrets.json` en texto plano; el servidor lo mantiene fuera de las rutas estáticas y el `.gitignore` evita añadirlo por accidente a Git. Los JSON exportados o vinculados no incluyen el token. Las plantillas demo se usan solo cuando no hay proyectos GitLab configurados, para evitar mezclarlas con los repositorios reales.

El buscador superior y el asistente localizan repositorios, carpetas, archivos y coincidencias de texto en el código. Para repositorios GitLab usan la búsqueda de blobs de la API con `read_api`; muestran la ruta y la línea coincidente, no el fragmento de código. Las limitaciones de acceso de cada repositorio se muestran junto a los resultados. Las preguntas sobre GitLab que no sean búsquedas de repositorios enlazan con la búsqueda oficial en `docs.gitlab.com`.

En Auditoría de copias y Detector de secretos se pueden marcar varios repositorios antes del análisis. La vista de actividad muestra 15 commits por defecto y permite elegir hasta 100. El resumen de sincronización se cierra automáticamente; el botón de estado HTTPS/HTTP despliega los detalles del transporte y del estado de conexión sin mostrar el token.

Desde el menú de opciones puedes cambiar el idioma de la interfaz (español, inglés, francés, alemán o hindi) y alternar entre tema oscuro y claro. El selector muestra la bandera de cada idioma. Estas preferencias se guardan localmente en el navegador; el cambio de tema se revela con una transición líquida que se expande desde la esquina superior derecha.

Tres repositorios de prueba incluyen `remo_test_fixtures/` con código ficticio, copias reconocibles y valores `REMO_TEST_ONLY` que no son credenciales válidas, para probar las auditorías sin publicar secretos reales.
