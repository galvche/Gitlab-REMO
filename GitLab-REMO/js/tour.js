// =========================================================================
// 11. TOUR GUIADO DE LA HERRAMIENTA
// =========================================================================
const appTourStorageKey = 'gitlabRemoTourProgress';
let appTourIndex = 0;
let appTourActive = false;
let appTourOpenedMobileSidebar = false;
let appTourTransitionId = 0;
let appTourScrollFrame = 0;

const appTourSteps = [
    {
        target: '#pageBreadcrumb',
        view: 'matrix',
        title: 'Matriz de entornos',
        description: 'Consulta el estado de tus repositorios organizados por entorno: PROD, VAL y LEGACY. Las tarjetas resumen los indicadores y la matriz permite entrar en cada proyecto.'
    },
    {
        target: '#connectionSecurityBadge',
        title: 'Conexión y seguridad',
        description: 'Este indicador muestra el estado de la conexión y si se usa HTTPS. Ábrelo para ver detalles de la instancia y del usuario conectado.'
    },
    {
        target: '#globalQuickFilter',
        title: 'Búsqueda global',
        description: 'Busca repositorios, nombres de archivo, carpetas o texto dentro del código. Elige una coincidencia para abrir directamente su ubicación.'
    },
    {
        target: '#sidebarRepoList',
        title: 'Tus repositorios',
        description: 'Filtra la lista y selecciona un repositorio para abrir su explorador, consultar ramas, archivos y actividad sin cargar todo el contenido por adelantado.'
    },
    {
        target: '#navBtn-copies',
        view: 'copies',
        title: 'Archivos copia',
        description: 'Revisa las copias detectadas y filtra por repositorio. Desde esta pantalla puedes analizar proyectos y comparar una copia con su archivo original.'
    },
    {
        target: '#copiesScanSelectorToggle',
        view: 'copies',
        title: 'Elegir repositorios para analizar',
        description: 'Abre esta lista para marcar uno o varios repositorios. La selección limita el análisis y evita recorrer proyectos que no necesitas revisar.'
    },
    {
        target: '#runCopiesScanButton',
        view: 'copies',
        title: 'Analizar archivos copia',
        description: 'Inicia el análisis de los repositorios seleccionados. El progreso aparece en la barra superior y los resultados se añaden a la auditoría.'
    },
    {
        target: '[data-tour-target="compare-code"]',
        fallbackTarget: '#copiesAuditTableBody',
        view: 'copies',
        title: 'Comparar código',
        description: 'En una fila que tenga archivo original, pulsa «Comparar» para abrir un diff entre la copia y el código base. Si no aparece ningún botón, primero hace falta detectar una copia con original.'
    },
    {
        target: '#navBtn-secrets',
        view: 'secrets',
        title: 'Secretos y passwords',
        description: 'Analiza los repositorios seleccionados para localizar posibles claves o contraseñas incrustadas. Usa la selección para limitar el análisis.'
    },
    {
        target: '#secretsScanSelectorToggle',
        view: 'secrets',
        title: 'Elegir repositorios para el análisis',
        description: 'Selecciona los repositorios que quieres inspeccionar. Puedes limitar el análisis a uno o combinar varios con la lista de selección múltiple.'
    },
    {
        target: '#btnScanSecretsNow',
        view: 'secrets',
        title: 'Escanear credenciales',
        description: 'Lanza la búsqueda de passwords y tokens en los proyectos seleccionados. Los hallazgos muestran el archivo y la línea para que puedas revisarlos.'
    },
    {
        target: '#navBtn-other',
        view: 'other',
        title: 'Otros proyectos',
        description: 'Aquí aparecen repositorios auxiliares y proyectos que no forman parte de la matriz principal de entornos.'
    },
    {
        target: '#navBtn-activity',
        view: 'activity',
        title: 'Actividad reciente',
        description: 'Consulta los cambios recientes y ajusta cuántos elementos quieres mostrar para mantener la lista manejable.'
    },
    {
        target: '#helpBotLauncherButton',
        title: 'Asistente y buscador',
        description: 'Abre el asistente para preguntar sobre el panel, buscar archivos o consultar temas de GitLab. También puedes usar las sugerencias del chat.'
    },
    {
        target: '#topbarOptionsToggle',
        title: 'Opciones y sincronización',
        description: 'Desde este menú puedes ajustar la conexión, gestionar los archivos locales, sincronizar y volver a iniciar este tour cuando quieras.'
    }
];

function readAppTourProgress() {
    try {
        const saved = localStorage.getItem(appTourStorageKey);
        if (!saved) return null;
        const progress = JSON.parse(saved);
        if (progress?.status !== 'paused' || !Number.isInteger(progress.index)) return null;
        return progress;
    } catch (error) {
        showToast(`No se pudo leer el progreso del tour: ${error.message}`);
        return null;
    }
}

function saveAppTourProgress(status, index) {
    try {
        localStorage.setItem(appTourStorageKey, JSON.stringify({ status, index }));
    } catch (error) {
        showToast(`No se pudo guardar el progreso del tour: ${error.message}`);
    }
}

function clearAppTourProgress() {
    try {
        localStorage.removeItem(appTourStorageKey);
    } catch (error) {
        showToast(`No se pudo borrar el progreso del tour: ${error.message}`);
    }
}

function updateAppTourMenu() {
    const label = document.getElementById('appTourResumeLabel');
    if (!label) return;
    label.textContent = readAppTourProgress() ? 'Continuar tour' : 'Iniciar tour guiado';
}

function setTourScrim(id, left, top, width, height) {
    const panel = document.getElementById(id);
    panel.style.left = `${left}px`;
    panel.style.top = `${top}px`;
    panel.style.width = `${Math.max(0, width)}px`;
    panel.style.height = `${Math.max(0, height)}px`;
}

function positionAppTour() {
    if (!appTourActive) return;
    const step = appTourSteps[appTourIndex];
    const target = document.querySelector(step.target) || (step.fallbackTarget && document.querySelector(step.fallbackTarget));
    if (!target) return;

    const rect = target.getBoundingClientRect();
    const padding = 6;
    const left = Math.max(0, rect.left - padding);
    const top = Math.max(0, rect.top - padding);
    const right = Math.min(window.innerWidth, rect.right + padding);
    const bottom = Math.min(window.innerHeight, rect.bottom + padding);
    const width = Math.max(0, right - left);
    const height = Math.max(0, bottom - top);

    setTourScrim('tourScrimTop', 0, 0, window.innerWidth, top);
    setTourScrim('tourScrimBottom', 0, bottom, window.innerWidth, window.innerHeight - bottom);
    setTourScrim('tourScrimLeft', 0, top, left, height);
    setTourScrim('tourScrimRight', right, top, window.innerWidth - right, height);

    const spotlight = document.getElementById('tourSpotlight');
    spotlight.style.left = `${left}px`;
    spotlight.style.top = `${top}px`;
    spotlight.style.width = `${width}px`;
    spotlight.style.height = `${height}px`;

    const card = document.getElementById('tourCard');
    const cardBounds = card.getBoundingClientRect();
    const cardLeft = Math.min(window.innerWidth - cardBounds.width - 16, Math.max(16, rect.left + rect.width / 2 - cardBounds.width / 2));
    const canPlaceBelow = rect.bottom + cardBounds.height + 16 <= window.innerHeight;
    const cardTop = canPlaceBelow
        ? rect.bottom + 14
        : Math.max(16, rect.top - cardBounds.height - 14);
    card.style.left = `${cardLeft}px`;
    card.style.top = `${cardTop}px`;
}

function closeTourOpenedMobileSidebar() {
    if (!appTourOpenedMobileSidebar) return;
    const sidebar = document.getElementById('repoSidebar');
    if (sidebar && !sidebar.classList.contains('-translate-x-full')) toggleMobileSidebar();
    appTourOpenedMobileSidebar = false;
}

async function showAppTourStep() {
    if (!appTourActive) return;
    const transitionId = ++appTourTransitionId;
    const step = appTourSteps[appTourIndex];
    const overlay = document.getElementById('appTourOverlay');
    const card = document.getElementById('tourCard');
    const overlayWasVisible = !overlay.classList.contains('hidden');
    if (overlayWasVisible) card.classList.add('is-changing');

    if (step.view && viewMode !== step.view) {
        const previousScreen = document.getElementById(`viewScreen-${viewMode}`);
        previousScreen?.classList.add('tour-view-leaving');
        await new Promise(resolve => setTimeout(resolve, 220));
        if (!appTourActive || transitionId !== appTourTransitionId) return;
        previousScreen?.classList.remove('tour-view-leaving');
        showView(step.view);
        const nextScreen = document.getElementById(`viewScreen-${step.view}`);
        nextScreen?.classList.add('tour-view-entering');
        window.setTimeout(() => nextScreen?.classList.remove('tour-view-entering'), 560);
    }

    const target = document.querySelector(step.target) || (step.fallbackTarget && document.querySelector(step.fallbackTarget));
    if (!target) {
        card.classList.remove('is-changing');
        if (appTourIndex < appTourSteps.length - 1) {
            appTourIndex += 1;
            return showAppTourStep();
        }
        return finishAppTour();
    }

    const sidebar = document.getElementById('repoSidebar');
    const targetIsInSidebar = Boolean(target.closest('#repoSidebar'));
    let openedSidebarForStep = false;
    if (targetIsInSidebar && window.innerWidth < 1024 && sidebar?.classList.contains('-translate-x-full')) {
        toggleMobileSidebar();
        appTourOpenedMobileSidebar = true;
        openedSidebarForStep = true;
    } else if (!targetIsInSidebar) {
        closeTourOpenedMobileSidebar();
    }

    const boundsBeforeScroll = target.getBoundingClientRect();
    const needsScroll = boundsBeforeScroll.top < 0 || boundsBeforeScroll.bottom > window.innerHeight;
    target.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
    if (openedSidebarForStep || needsScroll) {
        await new Promise(resolve => setTimeout(resolve, openedSidebarForStep ? 420 : 350));
    } else {
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    }
    if (!appTourActive || transitionId !== appTourTransitionId) return;

    document.getElementById('tourStepProgress').textContent = `Paso ${appTourIndex + 1} de ${appTourSteps.length}`;
    document.getElementById('tourStepTitle').textContent = step.title;
    document.getElementById('tourStepDescription').textContent = step.description;
    document.getElementById('tourPreviousButton').disabled = appTourIndex === 0;
    document.getElementById('tourPreviousButton').classList.toggle('opacity-40', appTourIndex === 0);
    document.getElementById('tourNextButton').textContent = appTourIndex === appTourSteps.length - 1 ? 'Finalizar' : 'Siguiente';

    overlay.classList.remove('hidden');
    overlay.setAttribute('aria-hidden', 'false');
    saveAppTourProgress('paused', appTourIndex);
    updateAppTourMenu();
    lucide.createIcons();
    positionAppTour();
    requestAnimationFrame(() => {
        if (appTourActive && transitionId === appTourTransitionId) card.classList.remove('is-changing');
    });
}

async function resumeAppTour() {
    const progress = readAppTourProgress();
    appTourIndex = progress ? Math.min(progress.index, appTourSteps.length - 1) : 0;
    appTourActive = true;
    await showAppTourStep();
}

async function restartAppTour() {
    clearAppTourProgress();
    appTourIndex = 0;
    appTourActive = true;
    await showAppTourStep();
}

function pauseAppTour() {
    if (!appTourActive) return;
    appTourTransitionId += 1;
    saveAppTourProgress('paused', appTourIndex);
    appTourActive = false;
    document.getElementById('tourCard').classList.remove('is-changing');
    document.getElementById('appTourOverlay').classList.add('hidden');
    document.getElementById('appTourOverlay').setAttribute('aria-hidden', 'true');
    closeTourOpenedMobileSidebar();
    updateAppTourMenu();
}

function closeAppTour() {
    appTourTransitionId += 1;
    appTourActive = false;
    clearAppTourProgress();
    document.getElementById('tourCard').classList.remove('is-changing');
    document.getElementById('appTourOverlay').classList.add('hidden');
    document.getElementById('appTourOverlay').setAttribute('aria-hidden', 'true');
    closeTourOpenedMobileSidebar();
    updateAppTourMenu();
}

function finishAppTour() {
    appTourTransitionId += 1;
    appTourActive = false;
    clearAppTourProgress();
    document.getElementById('tourCard').classList.remove('is-changing');
    document.getElementById('appTourOverlay').classList.add('hidden');
    document.getElementById('appTourOverlay').setAttribute('aria-hidden', 'true');
    closeTourOpenedMobileSidebar();
    updateAppTourMenu();
    showToast('Tour completado. Puedes repetirlo desde Opciones.');
}

async function nextAppTourStep() {
    if (appTourIndex >= appTourSteps.length - 1) return finishAppTour();
    appTourIndex += 1;
    await showAppTourStep();
}

async function previousAppTourStep() {
    if (appTourIndex === 0) return;
    appTourIndex -= 1;
    await showAppTourStep();
}

window.addEventListener('resize', positionAppTour);
document.addEventListener('scroll', () => {
    const overlay = document.getElementById('appTourOverlay');
    overlay.classList.add('tour-scroll-reposition');
    positionAppTour();
    cancelAnimationFrame(appTourScrollFrame);
    appTourScrollFrame = requestAnimationFrame(() => overlay.classList.remove('tour-scroll-reposition'));
}, true);
window.addEventListener('keydown', event => {
    if (event.key === 'Escape' && appTourActive) closeAppTour();
});
updateAppTourMenu();
