// =========================================================================
        // 5. SINCRONIZACIÓN GITLAB + SPLIT BUTTON
        // =========================================================================
let syncPopoverAutoCloseTimer = null;
let rateLimitCountdownTimer = null;
let rateLimitRetryAt = 0;
let syncHasRecoverableError = false;

        function formatRateLimitWait(seconds) {
            const minutes = Math.floor(seconds / 60);
            const remainder = String(seconds % 60).padStart(2, '0');
            return `${minutes}:${remainder}`;
        }

        function getRateLimitWaitSeconds(retryAfter) {
            if (retryAfter) {
                const numericValue = Number(retryAfter);
                if (Number.isFinite(numericValue)) {
                    return Math.max(0, Math.ceil(numericValue > 1000000000
                        ? numericValue - Date.now() / 1000
                        : numericValue));
                }
                const retryAt = Date.parse(retryAfter);
                if (Number.isFinite(retryAt)) return Math.max(0, Math.ceil((retryAt - Date.now()) / 1000));
            }
            return 30;
        }

        function clearRateLimitCountdown() {
            clearInterval(rateLimitCountdownTimer);
            rateLimitCountdownTimer = null;
            rateLimitRetryAt = 0;
            const controls = document.getElementById('errorRetryControls');
            const countdown = document.getElementById('errorRetryCountdown');
            const retryButton = document.getElementById('retrySyncButton');
            const syncButton = document.getElementById('btnSyncNow');
            if (controls) controls.classList.add('hidden');
            if (countdown) countdown.textContent = '';
            if (retryButton) {
                retryButton.classList.add('hidden');
                retryButton.classList.remove('error-retry-ready');
            }
            if (syncButton) {
                syncButton.disabled = false;
                syncButton.classList.remove('opacity-50', 'cursor-not-allowed');
            }
        }

        function startRateLimitCountdown(retryAfter) {
            clearInterval(rateLimitCountdownTimer);
            const waitSeconds = getRateLimitWaitSeconds(retryAfter);
            rateLimitRetryAt = Date.now() + waitSeconds * 1000;
            const controls = document.getElementById('errorRetryControls');
            const countdown = document.getElementById('errorRetryCountdown');
            const retryButton = document.getElementById('retrySyncButton');
            const syncButton = document.getElementById('btnSyncNow');
            controls?.classList.remove('hidden');
            countdown?.classList.remove('hidden');
            if (retryButton) {
                retryButton.classList.add('hidden');
                retryButton.classList.remove('error-retry-ready');
            }
            if (syncButton) {
                syncButton.disabled = true;
                syncButton.classList.add('opacity-50', 'cursor-not-allowed');
            }

            const updateCountdown = () => {
                const remaining = Math.max(0, Math.ceil((rateLimitRetryAt - Date.now()) / 1000));
                if (remaining > 0) {
                    if (countdown) countdown.textContent = `GitLab podrá aceptar solicitudes en ${formatRateLimitWait(remaining)}`;
                    const syncText = document.getElementById('syncBtnText');
                    if (syncText) syncText.textContent = `Reintentar en ${formatRateLimitWait(remaining)}`;
                    return;
                }
                clearInterval(rateLimitCountdownTimer);
                rateLimitCountdownTimer = null;
                rateLimitRetryAt = 0;
                if (countdown) countdown.classList.add('hidden');
                if (retryButton) {
                    retryButton.classList.remove('hidden');
                    retryButton.classList.remove('error-retry-ready');
                    void retryButton.offsetWidth;
                    retryButton.classList.add('error-retry-ready');
                }
                setSyncButtonVisual('error', 'Reintentar');
                if (syncButton) {
                    syncButton.disabled = false;
                    syncButton.classList.remove('opacity-50', 'cursor-not-allowed');
                }
            };

            updateCountdown();
            if (rateLimitRetryAt > Date.now()) rateLimitCountdownTimer = setInterval(updateCountdown, 1000);
        }

        function isRateLimitError(error) {
            return error?.status === 429 || /\b429\b/.test(error?.message || '');
        }

        function setSyncButtonVisual(mode, label) {
            const slot = document.getElementById('syncIconSlot'), text = document.getElementById('syncBtnText');
            if (text) text.textContent = label;
            if (!slot) return;
            const icons = { spinning: 'refresh-cw', done: 'check', error: 'alert-circle', idle: 'refresh-cw' };
            slot.innerHTML = `<i data-lucide="${icons[mode] || 'refresh-cw'}" class="w-3.5 h-3.5 ${mode === 'spinning' ? 'animate-spin' : ''}"></i>`;
            lucide.createIcons();
        }

        function setSyncRetryFeedback(visible, message = '', title = 'Sincronización en curso') {
            const feedback = document.getElementById('syncRetryFeedback');
            if (!feedback) return;
            feedback.classList.toggle('hidden', !visible);
            const text = document.getElementById('syncRetryMessage');
            if (text && message) text.textContent = message;
            const heading = document.getElementById('syncRetryTitle');
            if (heading && visible) heading.textContent = title;
        }

        function toggleSyncPopover(forceOpen = null) {
            const pop = document.getElementById('syncResultPopover'), chev = document.getElementById('syncChevronIcon');
            const shouldOpen = forceOpen !== null ? forceOpen : !pop.classList.contains('panel-open');
            clearTimeout(syncPopoverAutoCloseTimer);
            pop.classList.toggle('panel-open', shouldOpen); pop.classList.toggle('panel-closed', !shouldOpen);
            if (chev) chev.style.transform = shouldOpen ? 'rotate(180deg)' : 'rotate(0deg)';
            if (shouldOpen) syncPopoverAutoCloseTimer = setTimeout(() => closeSyncPopover(), 7000);
        }
        function closeSyncPopover() { toggleSyncPopover(false); }

        function updateSyncPopoverContent({ title, statusColor = 'bg-gl-green', rows = [] }) {
            document.getElementById('syncPopDot').className = `w-2 h-2 rounded-full ${statusColor}`;
            document.getElementById('syncPopTitle').textContent = title;
            document.getElementById('syncPopBody').innerHTML = rows.map(r => `<div class="flex items-center justify-between gap-2">${r}</div>`).join('');
        }

        async function gitlabFetch(endpoint, isRaw = false, signal = undefined) {
            const res = await fetch(`/api/gitlab${endpoint}`, { cache: 'no-store', ...(signal ? { signal } : {}) });
            if (!res.ok) {
                const error = new Error(`HTTP ${res.status}`);
                error.status = res.status;
                error.retryAfter = res.headers.get('Retry-After') || res.headers.get('RateLimit-Reset');
                throw error;
            }
            return isRaw ? await res.text() : await res.json();
        }

        async function gitlabApiRequest(endpoint, body) {
            const response = await fetch(`/api/gitlab${endpoint}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                cache: 'no-store',
                body: JSON.stringify(body)
            });
            const text = await response.text();
            let result = {};
            try {
                result = text ? JSON.parse(text) : {};
            } catch (_) {
                result = {};
            }
            if (!response.ok) throw new Error(`HTTP ${response.status}: ${result.message || response.statusText}`);
            return result;
        }

        async function createDemoProjectsInGitLab() {
            if (!config.token) {
                showToast('Configura primero un token de GitLab en esta sesión.');
                openConfigModal('connection');
                return;
            }

            let templates;
            try {
                const response = await fetch('./data/demo-projects.json', { cache: 'no-store' });
                if (!response.ok) throw new Error(`HTTP ${response.status}`);
                templates = (await response.json()).projects;
            } catch (error) {
                showToast(`No se pudieron cargar las plantillas demo: ${error.message}`);
                return;
            }
            if (!Array.isArray(templates) || templates.length !== 15) {
                showToast('La lista de plantillas demo no contiene los 15 proyectos esperados.');
                return;
            }
            if (!window.confirm(`Se crearán ${templates.length} proyectos privados en tu espacio personal de GitLab y se subirán ejemplos ficticios. ¿Continuar?`)) return;

            let createdCount = 0;
            let failure = '';
            for (const template of templates) {
                try {
                    const created = await gitlabApiRequest('/projects', {
                        name: template.name,
                        description: template.description,
                        visibility: 'private',
                        initialize_with_readme: true,
                        default_branch: template.default_branch || 'main'
                    });
                    createdCount++;
                    if (!config.projectIds.includes(created.id)) config.projectIds.push(created.id);
                    await writeMainJsonToHandle();

                    const files = { ...(template.demoFiles || {}) };
                    if (!Object.prototype.hasOwnProperty.call(files, 'README.md')) files['README.md'] = template.readme || template.description;
                    const actions = Object.entries(files).map(([filePath, content]) => ({
                        action: filePath === 'README.md' ? 'update' : 'create',
                        file_path: filePath,
                        content
                    }));
                    await gitlabApiRequest(`/projects/${created.id}/repository/commits`, {
                        branch: created.default_branch || template.default_branch || 'main',
                        commit_message: 'Add safe REMO demo fixtures',
                        actions
                    });
                } catch (error) {
                    failure = `${template.name}: ${error.message}`;
                    break;
                }
            }

            renderConfigUI();
            const saved = await writeMainJsonToHandle();
            if (!saved) {
                showToast(`Se crearon ${createdCount} proyectos; no se pudo guardar la lista de IDs localmente.`);
                return;
            }
            if (failure) {
                showToast(`Creación parcial: ${createdCount} proyecto(s). Falló ${failure}`);
                return;
            }
            showToast(`Creados ${createdCount} proyectos privados. Pulsa Sincronizar para cargarlos en el panel.`);
        }

        async function syncAllProjects({ onFirstProjectAvailable } = {}) {
            if (isSyncingNow) return;
            if (rateLimitRetryAt > Date.now()) {
                const remaining = Math.ceil((rateLimitRetryAt - Date.now()) / 1000);
                showToast(`GitLab sigue limitando solicitudes. Espera ${formatRateLimitWait(remaining)} antes de reintentar.`);
                return;
            }
            clearRateLimitCountdown();
            if (!config.token || config.projectIds.length === 0) { openConfigModal('connection'); return; }

            const errorAlert = document.getElementById('errorAlert');
            const isRetrying = syncHasRecoverableError || !errorAlert.classList.contains('hidden');
            isSyncingNow = true;
            syncPendingProjectCount = config.projectIds.length;
            setSyncButtonVisual('spinning', 'Sincronizando...');
            errorAlert.classList.add('hidden');
            setSyncRetryFeedback(true, isRetrying ? 'Conectando con GitLab…' : 'Cargando repositorios y preparando los informes…', isRetrying ? 'Reintentando conexión con GitLab' : 'Cargando proyectos');
            const previousExplanation = document.getElementById('errorExplanation');
            if (previousExplanation) {
                previousExplanation.classList.add('hidden');
                previousExplanation.textContent = '';
            }
            recursiveTreeCache = {};

            try {
                let profilePromise = null;
                if (!currentUser) {
                    const previousProfileError = lastProfileError;
                    lastProfileError = null;
                    if (isRateLimitError(previousProfileError)) throw previousProfileError;
                    profilePromise = fetchCurrentUserProfile().then(() => lastProfileError);
                }
                const results = [];
                const previousProjectsById = new Map(projectsData.map(project => [String(project.id), {
                    ...project,
                    _reportPending: { commits: true, pipeline: true }
                }]));
                projectsData = config.projectIds
                    .map(id => previousProjectsById.get(String(id)))
                    .filter(Boolean);
                renderAllViews();
                if (projectsData.length === 0) renderMatrixLoadingSkeleton();
                let totalCommits = 0, criticalCommitsCount = 0;

                const publishSyncResults = (updatedProject, isFreshReport = false) => {
                    if (updatedProject && isFreshReport) updatedProject._freshReport = true;
                    const updatedProjectsById = new Map(results.map(project => [String(project.id), project]));
                    projectsData = config.projectIds
                        .map(id => updatedProjectsById.get(String(id)) || previousProjectsById.get(String(id)))
                        .filter(Boolean);
                    renderAllViews();
                    if (updatedProject && isFreshReport) delete updatedProject._freshReport;
                };

                for (let idx = 0; idx < config.projectIds.length; idx++) {
                    const id = config.projectIds[idx];
                    setSyncButtonVisual('spinning', `Sync ${idx + 1}/${config.projectIds.length}`);
                    setSyncRetryFeedback(true, `Cargando repositorio ${idx + 1} de ${config.projectIds.length}…`, isRetrying ? 'Reintentando sincronización' : 'Cargando proyectos');

                    const proj = await gitlabFetch(`/projects/${id}?statistics=true`);
                    proj._reportPending = { commits: true, pipeline: true };
                    results.push(proj);
                    syncPendingProjectCount = config.projectIds.length - results.length;
                    publishSyncResults(proj, true);
                    if (results.length === 1 && typeof onFirstProjectAvailable === 'function') onFirstProjectAvailable();
                    if (profilePromise && results.length === 1) {
                        const profileError = await profilePromise;
                        profilePromise = null;
                        if (isRateLimitError(profileError)) throw profileError;
                    }
                    const branch = encodeURIComponent(proj.default_branch || 'main');

                    try {
                        proj._commits = await gitlabFetch(`/projects/${id}/repository/commits?per_page=15`);
                        totalCommits += proj._commits.length;
                        if (proj._commits[0]) {
                            const diffs = await gitlabFetch(`/projects/${id}/repository/commits/${proj._commits[0].id}/diff`);
                            proj._commits[0]._diffs = diffs;
                            const critFiles = diffs.filter(d => CRITICAL_FILE_REGEX.test(d.new_path || '')).map(d => d.new_path);
                            proj._commits[0]._criticalFiles = critFiles;
                            if (critFiles.length > 0) criticalCommitsCount++;
                        }
                    } catch (e) {
                        if (isRateLimitError(e)) throw e;
                        proj._commits = [];
                    }
                    proj._reportPending.commits = false;
                    if (viewMode === 'matrix') updateMatrixProjectReport(proj);

                    try { proj._latestPipeline = await gitlabFetch(`/projects/${id}/pipelines/latest`); }
                    catch (e) {
                        if (isRateLimitError(e)) throw e;
                        proj._latestPipeline = null;
                    }
                    proj._reportPending.pipeline = false;
                    if (viewMode === 'matrix') updateMatrixProjectReport(proj);
                    try { proj.readme = await gitlabFetch(`/projects/${id}/repository/files/README.md/raw?ref=${branch}`, true); }
                    catch (e) {
                        if (isRateLimitError(e)) throw e;
                        try { proj.readme = await gitlabFetch(`/projects/${id}/repository/files/readme.md/raw?ref=${branch}`, true); }
                        catch (e2) {
                            if (isRateLimitError(e2)) throw e2;
                            proj.readme = '';
                        }
                    }
                    delete proj._reportPending;
                    if (viewMode !== 'matrix') renderAllViews();
                }

                projectsData = results;
                await fetchUserWorkCounters();

                const nowStr = new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
                document.getElementById('lastGlobalSyncText').textContent = `Actualizado ${nowStr}`;
                await writeMainJsonToHandle();

                if (viewMode === 'detail' && selectedProjectId) await selectProject(selectedProjectId);

                syncHasRecoverableError = false;
                setSyncRetryFeedback(false);
                setSyncButtonVisual('done', 'Sincronizado');
                const totalCopies = projectsData.reduce((acc, p) => acc + (getProjectCacheEntry(p).files || []).length, 0);
                updateSyncPopoverContent({
                    title: 'Sincronización completada', statusColor: 'bg-gl-green',
                    rows: [
                        `<span>Hora:</span><strong class="text-white font-mono">${nowStr}</strong>`,
                        `<span>Repositorios:</span><strong class="text-gl-green font-mono">${projectsData.length} actualizados</strong>`,
                        `<span>Commits leídos:</span><strong class="text-white font-mono">${totalCommits}</strong>`,
                        `<span>Config críticos:</span><strong class="text-gl-amber font-mono">${criticalCommitsCount} alertas</strong>`,
                        `<span>Archivos copia:</span><strong class="text-gl-orange font-mono">${totalCopies} en caché</strong>`
                    ]
                });
                toggleSyncPopover(true);
                quickVerifyAndPruneCopiesCache();
            } catch (err) {
                syncPendingProjectCount = 0;
                projectsData.forEach(project => delete project._reportPending);
                if (projectsData.length > 0) renderAllViews();
                syncHasRecoverableError = true;
                setSyncRetryFeedback(false);
                setSyncButtonVisual('error', 'Reintentar');
                document.getElementById('errorTitle').textContent = 'Error al conectar con GitLab';
                document.getElementById('errorDetail').textContent = err.message;
                const errorExplanation = document.getElementById('errorExplanation');
                const isRateLimited = isRateLimitError(err);
                if (errorExplanation) {
                    errorExplanation.textContent = isRateLimited
                        ? 'GitLab limita temporalmente las solicitudes cuando se reciben demasiadas en poco tiempo. Esto no significa necesariamente que el token sea incorrecto; espera unos minutos antes de reintentar y evita lanzar sincronizaciones seguidas.'
                        : '';
                    errorExplanation.classList.toggle('hidden', !isRateLimited);
                }
                const retryControls = document.getElementById('errorRetryControls');
                if (retryControls) retryControls.classList.toggle('hidden', !isRateLimited);
                if (isRateLimited) startRateLimitCountdown(err.retryAfter);
                else clearRateLimitCountdown();
                document.getElementById('errorAlert').classList.remove('hidden');
                if (projectsData.length === 0) {
                    document.getElementById('matrixTableBody').innerHTML = `<tr><td colspan="4" class="py-10 text-center text-xs text-gl-muted">No se pudieron cargar los repositorios configurados. <button onclick="syncAllProjects()" class="ml-1 text-gl-orange hover:underline">Reintentar</button></td></tr>`;
                }
                updateSyncPopoverContent({ title: 'Error de sincronización', statusColor: 'bg-gl-red', rows: [`<span>Detalle:</span><strong class="text-red-300 font-mono">${escapeHtml(err.message)}</strong>`] });
                toggleSyncPopover(true);
            } finally {
                isSyncingNow = false;
                syncPendingProjectCount = 0;
            }
        }
