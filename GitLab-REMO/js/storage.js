// =========================================================================
        // 10. SELECTOR LIBRE DE ARCHIVOS JSON Y UTILIDADES
        // =========================================================================
async function tryLoadDemoData() {
    if (projectsData.length > 0) return;
    const response = await fetch('./data/demo-projects.json', { cache: 'no-store' });
    if (!response.ok) throw new Error(`No se pudieron cargar los proyectos demo (HTTP ${response.status}).`);
    const payload = await response.json();
    if (!Array.isArray(payload.projects) || payload.projects.length === 0) {
        throw new Error('El archivo de proyectos demo no contiene una lista válida.');
    }
    projectsData = payload.projects;
    demoProjectsLoaded = true;
}

        async function tryFetchAdjacentJsons() {
            try {
                const res = await fetch(`./${DEFAULT_JSON_FILENAME}`, { cache: 'no-store' });
                if (res.ok) applyLoadedJsonPayload(await res.json(), `Auto: ${DEFAULT_JSON_FILENAME}`);
            } catch (e) { }
            try {
                const resC = await fetch(`./${DEFAULT_COPIES_FILENAME}`, { cache: 'no-store' });
                if (resC.ok) {
                    const data = await resC.json();
                    if (data?.projects) { copiesCacheByProject = data.projects; localStorage.setItem(COPIES_STORAGE_KEY, JSON.stringify(copiesCacheByProject)); }
                }
            } catch (e) { }
        }

        function loadFromLocalStorage() {
            try {
                const saved = localStorage.getItem(STORAGE_KEY);
                if (saved) config = { ...config, ...JSON.parse(saved) };
                const savedCopies = localStorage.getItem(COPIES_STORAGE_KEY);
                if (savedCopies) copiesCacheByProject = JSON.parse(savedCopies) || {};
            } catch (error) {
                console.error('No se pudo leer la configuración local:', error);
            }
        }

        function saveToLocalStorage() {
            const safeConfig = { ...config };
            delete safeConfig.token;
            let saved = true;
            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(safeConfig));
                localStorage.setItem(COPIES_STORAGE_KEY, JSON.stringify(copiesCacheByProject));
            } catch (error) {
                saved = false;
                console.error('No se pudo guardar la configuración local:', error);
                showToast('No se pudo guardar la configuración local del navegador.');
            }
            return saved;
        }

        async function loadPersistedCredentials() {
            try {
                const response = await fetch('/api/credentials', { cache: 'no-store' });
                if (!response.ok) throw new Error(`HTTP ${response.status}`);
                const payload = await response.json();
                if (!payload.configured) return false;
                if (typeof payload.gitlabUrl !== 'string' || typeof payload.token !== 'string') {
                    throw new Error('El archivo local tiene un formato inválido.');
                }
                config.gitlabUrl = payload.gitlabUrl;
                config.token = payload.token;
                return true;
            } catch (error) {
                console.error('No se pudieron cargar las credenciales del JSON local:', error);
                showToast(`No se pudieron cargar las credenciales locales: ${error.message}`);
                return false;
            }
        }

        async function persistCredentials() {
            const response = await fetch('/api/credentials', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                cache: 'no-store',
                body: JSON.stringify({ gitlabUrl: config.gitlabUrl, token: config.token })
            });
            const payload = await response.json();
            if (!response.ok) throw new Error(payload.error || `HTTP ${response.status}`);
        }

        function applyLoadedJsonPayload(payload, label = '') {
            if (!payload || typeof payload !== 'object') return;
            if (payload.config) config = { ...config, ...payload.config };
            else if (Array.isArray(payload.projectIds)) {
                config = { ...config, gitlabUrl: payload.gitlabUrl || config.gitlabUrl, token: payload.token || '', projectIds: payload.projectIds.map(Number) };
            }
            saveToLocalStorage();
            if (Array.isArray(payload.cachedProjects)) projectsData = payload.cachedProjects;
            else if (payload.projects && typeof payload.projects === 'object') projectsData = Object.values(payload.projects);
            if (label) updateStorageStatusUI(label, 'green');
        }

        function createMainJsonPayload() {
            const safeConfig = { ...config };
            delete safeConfig.token;
            return { version: '6.1', updatedAt: new Date().toISOString(), config: safeConfig, cachedProjects: projectsData };
        }

        async function writeMainJsonToHandle() {
            const localSaveSucceeded = saveToLocalStorage();
            if (!fileHandle) return localSaveSucceeded;
            try {
                const w = await fileHandle.createWritable();
                await w.write(JSON.stringify(createMainJsonPayload(), null, 2));
                await w.close();
                updateStorageStatusUI(`Vinculado: ${fileHandle.name}`, 'green');
                return localSaveSucceeded;
            } catch (e) {
                updateStorageStatusUI('Permiso expirado; revincular', 'blue');
                return false;
            }
        }

        async function linkExistingMainJson() {
            if ('showOpenFilePicker' in window) {
                try {
                    const [h] = await window.showOpenFilePicker({
                        types: [{ description: 'Archivos JSON', accept: { 'application/json': ['.json'] } }],
                        multiple: false
                    });
                    fileHandle = h;
                    const f = await fileHandle.getFile();
                    const parsed = JSON.parse(await f.text());
                    applyLoadedJsonPayload(parsed, `Vinculado: ${f.name}`);
                    renderConfigUI(); renderAllViews(); closeConfigModal();
                    showToast(`Archivo "${f.name}" cargado y vinculado.`);
                    if (config.token) await syncAllProjects();
                    return;
                } catch (e) { if (e.name === 'AbortError') return; }
            }
            const inp = document.getElementById('importJsonInput');
            inp.value = ''; inp.click();
        }

        async function createNewMainJson() {
            if (!('showSaveFilePicker' in window)) { exportJsonFile(); return; }
            try {
                fileHandle = await window.showSaveFilePicker({
                    suggestedName: DEFAULT_JSON_FILENAME,
                    types: [{ description: 'Archivo JSON', accept: { 'application/json': ['.json'] } }]
                });
                const saved = await writeMainJsonToHandle();
                if (!saved) {
                    showToast('No se pudo guardar la configuración del navegador o el archivo vinculado.');
                    return;
                }
                showToast(`Archivo "${fileHandle.name}" creado y vinculado.`);
            } catch (e) { }
        }

        function exportJsonFile() {
            const blob = new Blob([JSON.stringify(createMainJsonPayload(), null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob), a = document.createElement('a');
            a.href = url; a.download = DEFAULT_JSON_FILENAME; a.click(); URL.revokeObjectURL(url);
        }

        function importMainJsonFallback(ev) {
            const f = ev.target.files?.[0]; if (!f) return;
            const r = new FileReader();
            r.onload = async (e) => {
                applyLoadedJsonPayload(JSON.parse(e.target.result), `Cargado: ${f.name}`);
                renderConfigUI(); renderAllViews(); closeConfigModal();
                if (config.token) await syncAllProjects();
            };
            r.readAsText(f);
        }

        async function linkExistingCopiesCacheJson() {
            if ('showOpenFilePicker' in window) {
                try {
                    const [h] = await window.showOpenFilePicker({
                        types: [{ description: 'Caché JSON', accept: { 'application/json': ['.json'] } }],
                        multiple: false
                    });
                    copiesCacheFileHandle = h;
                    const f = await copiesCacheFileHandle.getFile();
                    const parsed = JSON.parse(await f.text());
                    if (parsed?.projects) {
                        copiesCacheByProject = parsed.projects;
                        saveToLocalStorage();
                        updateCopiesCacheStatusUI(`Vinculado: ${f.name}`);
                        renderAllViews();
                        showToast(`Caché "${f.name}" cargada y vinculada.`);
                    } else {
                        showToast('El archivo seleccionado no tiene formato de caché válido.');
                    }
                    return;
                } catch (e) { if (e.name === 'AbortError') return; }
            }
            const inp = document.getElementById('importCopiesCacheInput');
            inp.value = ''; inp.click();
        }

        function importCopiesCacheFile(ev) {
            const f = ev.target.files?.[0]; if (!f) return;
            const r = new FileReader();
            r.onload = (e) => {
                const parsed = JSON.parse(e.target.result);
                if (parsed?.projects) {
                    copiesCacheByProject = parsed.projects;
                    saveToLocalStorage();
                    updateCopiesCacheStatusUI(`Cargado: ${f.name}`);
                    renderAllViews();
                    showToast(`Caché cargada desde "${f.name}".`);
                }
            };
            r.readAsText(f);
        }

        async function writeCopiesCacheToHandle() {
            if (!copiesCacheFileHandle) return;
            const jsonStr = JSON.stringify({ version: '3.1', generatedAt: new Date().toISOString(), projects: copiesCacheByProject }, null, 2);
            try {
                const w = await copiesCacheFileHandle.createWritable();
                await w.write(jsonStr);
                await w.close();
                updateCopiesCacheStatusUI(`Vinculado: ${copiesCacheFileHandle.name}`);
            } catch (e) { }
        }

        async function saveOrCreateCopiesCacheJson(forceNewPicker = false) {
            const jsonStr = JSON.stringify({ version: '3.1', generatedAt: new Date().toISOString(), projects: copiesCacheByProject }, null, 2);
            if ('showSaveFilePicker' in window) {
                try {
                    if (!copiesCacheFileHandle || forceNewPicker) {
                        copiesCacheFileHandle = await window.showSaveFilePicker({
                            suggestedName: DEFAULT_COPIES_FILENAME,
                            types: [{ description: 'Caché JSON', accept: { 'application/json': ['.json'] } }]
                        });
                    }
                    await writeCopiesCacheToHandle();
                    showToast(`Caché guardada en "${copiesCacheFileHandle.name}".`);
                    return;
                } catch (e) { if (e.name === 'AbortError') return; }
            }
            const blob = new Blob([jsonStr], { type: 'application/json' }), url = URL.createObjectURL(blob), a = document.createElement('a');
            a.href = url; a.download = DEFAULT_COPIES_FILENAME; a.click(); URL.revokeObjectURL(url);
        }

        function updateStorageStatusUI(text, color = 'blue') {
            document.getElementById('storageStatusBadge').textContent = text;
            document.getElementById('topbarJsonDot').className = `w-1.5 h-1.5 rounded-full ${color === 'green' ? 'bg-gl-green' : 'bg-gl-blue'}`;
            document.getElementById('topbarJsonText').textContent = text;
        }

        function updateCopiesCacheStatusUI(label = null) {
            const p = document.getElementById('copiesCacheStatusPill');
            const m = document.getElementById('modalCopiesCacheBadge');
            const keys = Object.keys(copiesCacheByProject);
            const txt = label || (copiesCacheFileHandle ? `Vinculado: ${copiesCacheFileHandle.name}` : (keys.length === 0 ? 'Caché: vacía' : `Caché: ${keys.length} repos`));
            if (p) p.textContent = txt;
            if (m) m.textContent = txt;
        }

        function openConfigModal(tab = 'connection', focusId = false) {
            renderConfigUI(); switchModalTab(tab); updateCopiesCacheStatusUI();
            const bd = document.getElementById('configModalBackdrop');
            bd.classList.remove('panel-closed'); bd.classList.add('panel-open');
            if (focusId) setTimeout(() => document.getElementById('newProjectId')?.focus(), 100);
        }
        function closeConfigModal() {
            const bd = document.getElementById('configModalBackdrop');
            bd.classList.remove('panel-open'); bd.classList.add('panel-closed');
        }

        function switchModalTab(t) {
            ['connection', 'storage'].forEach(k => {
                document.getElementById(`modalTabBtn-${k}`).className = k === t ? 'pb-2.5 border-b-2 border-gl-orange text-white flex items-center gap-1.5' : 'pb-2.5 border-b-2 border-transparent text-gl-muted hover:text-white flex items-center gap-1.5';
                document.getElementById(`modalView-${k}`).classList.toggle('hidden', k !== t);
            });
        }

        function toggleSidebarCollapse() { config.sidebarCollapsed = !config.sidebarCollapsed; applySidebarCollapseState(); saveToLocalStorage(); }

        function applySidebarCollapseState() {
            const sb = document.getElementById('repoSidebar'), icon = document.getElementById('sidebarCollapseIcon');
            sb.style.width = config.sidebarCollapsed ? '56px' : '268px';
            sb.classList.toggle('is-collapsed', config.sidebarCollapsed);
            document.querySelectorAll('.sb-label').forEach(el => el.classList.toggle('sidebar-label-collapsed', config.sidebarCollapsed));
            document.getElementById('sidebarSectionTitle').classList.toggle('sidebar-label-collapsed', config.sidebarCollapsed);
            icon.setAttribute('data-lucide', config.sidebarCollapsed ? 'panel-left-open' : 'panel-left-close');
            lucide.createIcons(); renderSidebarRepos();
        }

        function toggleMobileSidebar() {
            const sb = document.getElementById('repoSidebar'), bd = document.getElementById('mobileSidebarBackdrop');
            const open = sb.classList.contains('-translate-x-full');
            sb.classList.toggle('-translate-x-full', !open); bd.classList.toggle('hidden', !open);
        }

        function renderConfigUI() {
            document.getElementById('gitlabUrl').value = config.gitlabUrl || 'https://gitlab.com';
            document.getElementById('gitlabToken').value = config.token || '';
            document.getElementById('projectIdsList').innerHTML = config.projectIds.length === 0
                ? '<span class="text-xs text-gl-muted italic">Sin IDs añadidos.</span>'
                : config.projectIds.map(id => `<span class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-mono bg-gl-elevated text-white">#${id}<button type="button" onclick="removeProjectId(${id})" class="text-gl-muted hover:text-gl-red">✕</button></span>`).join('');
        }

        async function addProjectId() {
            const inp = document.getElementById('newProjectId'), val = parseInt(inp.value.trim(), 10);
            if (val > 0 && !config.projectIds.includes(val)) { config.projectIds.push(val); renderConfigUI(); await writeMainJsonToHandle(); }
            inp.value = '';
        }
        async function removeProjectId(id) { config.projectIds = config.projectIds.filter(x => x !== id); renderConfigUI(); await writeMainJsonToHandle(); }
        function toggleTokenVisibility() { const i = document.getElementById('gitlabToken'); i.type = i.type === 'password' ? 'text' : 'password'; }

        async function saveAndSync() {
            const previousToken = config.token;
            config.gitlabUrl = document.getElementById('gitlabUrl').value.trim().replace(/\/+$/, '') || 'https://gitlab.com';
            config.token = document.getElementById('gitlabToken').value.trim();
            updateConnectionSecurityStatus();
            if (previousToken !== config.token) {
                currentUser = null;
                document.getElementById('currentUserBadge').classList.add('hidden');
            }
            renderConnectionInfoPopover();
            try {
                await persistCredentials();
            } catch (error) {
                console.error('No se pudieron guardar las credenciales en el JSON local:', error);
                showToast(`No se pudo guardar el JSON de credenciales: ${error.message}`);
                return;
            }
            const saved = await writeMainJsonToHandle();
            if (!saved) {
                showToast('No se pudo guardar la configuración o el token en esta sesión.');
                return;
            }
            closeConfigModal();

            if (!config.token) {
                showToast('URL guardada en el JSON local. Añade un token y al menos un ID para sincronizar.');
                return;
            }

            if (config.projectIds.length === 0) {
                const connected = await fetchCurrentUserProfile();
                showToast(connected
                    ? 'Conexión validada. Token guardado en gitlab-monitor-secrets.json; añade un ID para sincronizar.'
                    : 'Token guardado en el JSON local, pero no se pudo validar. Comprueba la URL y el token.');
                return;
            }

            await syncAllProjects();
        }

        function enhanceMarkdownHtml(rawMd) {
            if (!rawMd) return '';
            let html = marked.parse(rawMd);
            html = html.replace(/<img\b([^>]*src="[^"]*(?:shields\.io|badge|\.svg)[^"]*"[^>]*)>/gi, '<img class="inline-badge"$1>');
            html = html.replace(/(?:<img class="inline-badge"[^>]*>\s*(?:<br\s*\/?>|\n)*){2,}/gi, g => `<div class="badge-row">${(g.match(/<img\b[^>]*>/gi) || []).join('')}</div>`);
            return html;
        }

        async function cloneProjectWithGit(projectId, ref = '') {
            const proj = projectsData.find(p => p.id === projectId);
            if (!proj || proj.demo) {
                showToast('Este proyecto de demostración no tiene un remoto Git para clonar.');
                return;
            }
            if (!proj.http_url_to_repo) {
                showToast('GitLab no proporcionó la URL HTTPS de clonación para este proyecto.');
                return;
            }
            try {
                showToast(`Clonando ${proj.name} con Git...`);
                const response = await fetch('/api/clone', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        projectId: proj.id,
                        projectName: proj.name,
                        gitlabUrl: config.gitlabUrl,
                        repoUrl: proj.http_url_to_repo,
                        ref
                    })
                });
                const result = await response.json();
                if (!response.ok) throw new Error(result.error || `HTTP ${response.status}`);
                showToast(`Repositorio clonado en ${result.path}`);
            } catch (error) {
                showToast(`No se pudo clonar: ${error.message}`);
            }
        }

        let toastT = null;
        function showToast(msg) {
            const t = document.getElementById('toastBanner');
            document.getElementById('toastMessage').textContent = msg;
            t.classList.remove('panel-closed'); t.classList.add('panel-open');
            clearTimeout(toastT); toastT = setTimeout(hideToast, 3400);
        }
        function hideToast() {
            const t = document.getElementById('toastBanner');
            t.classList.remove('panel-open'); t.classList.add('panel-closed');
        }

        function timeAgo(date) {
            if (!date || isNaN(date)) return '-';
            const s = Math.floor((Date.now() - date) / 1000);
            if (s < 60) return 'ahora';
            const m = Math.floor(s / 60); if (m < 60) return `hace ${m} min`;
            const h = Math.floor(m / 60); if (h < 24) return `hace ${h} h`;
            const d = Math.floor(h / 24); if (d < 30) return `hace ${d} d`;
            return `hace ${Math.floor(d / 30)} meses`;
        }

        function formatBytes(b) {
            if (!b) return '0 B';
            const k = 1024, s = ['B', 'KB', 'MB', 'GB'], i = Math.floor(Math.log(b) / Math.log(k));
            return `${parseFloat((b / Math.pow(k, i)).toFixed(1))} ${s[i]}`;
        }

        function escapeHtml(str) {
            return str == null ? '' : String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
        }
