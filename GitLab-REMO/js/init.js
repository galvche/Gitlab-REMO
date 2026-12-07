// =========================================================================
        // 3. INICIALIZACIÓN, USUARIO GITLAB Y TRANSICIÓN DE BARRA CENTRAL
        // =========================================================================
                let lastProfileError = null;

        function toggleConnectionPopover(forceOpen = null) {
            const popover = document.getElementById('connectionInfoPopover');
            const button = document.getElementById('connectionSecurityBadge');
            if (!popover || !button) return;
            const shouldOpen = forceOpen !== null ? forceOpen : popover.classList.contains('panel-closed');
            if (shouldOpen) renderConnectionInfoPopover();
            popover.classList.toggle('panel-open', shouldOpen);
            popover.classList.toggle('panel-closed', !shouldOpen);
            button.setAttribute('aria-expanded', String(shouldOpen));
        }

        function renderConnectionInfoPopover() {
            const body = document.getElementById('connectionInfoBody');
            if (!body) return;
            let instance = 'URL no válida';
            let protocol = '';
            try {
                const url = new URL(config.gitlabUrl);
                instance = url.host;
                protocol = url.protocol;
            } catch (_) { }
            const secure = protocol === 'https:';
            const connection = currentUser
                ? `Validada · ${currentUser.name || currentUser.username}`
                : config.token ? 'Pendiente de validar' : 'Sin configurar';
            body.innerHTML = `
                <div class="flex items-center justify-between gap-3"><span>Instancia</span><strong class="text-gl-text font-mono truncate">${escapeHtml(instance)}</strong></div>
                <div class="flex items-center justify-between gap-3"><span>Transporte</span><strong class="${secure ? 'text-gl-green' : 'text-red-300'}">${secure ? 'HTTPS cifrado' : protocol === 'http:' ? 'HTTP sin cifrar' : 'No disponible'}</strong></div>
                <div class="flex items-center justify-between gap-3"><span>Estado API</span><strong class="${currentUser ? 'text-gl-green' : 'text-gl-amber'}">${escapeHtml(connection)}</strong></div>
                <p class="pt-1 border-t border-white/[0.07] leading-relaxed">El indicador confirma el protocolo configurado; el navegador valida el certificado TLS. El token nunca se muestra aquí.</p>`;
        }

        function enableGentleSidebarScroll() {
            const list = document.getElementById('sidebarRepoList');
            if (!list || list.dataset.gentleWheelEnabled) return;
            list.dataset.gentleWheelEnabled = 'true';
            let targetScrollTop = list.scrollTop;
            let frame = 0;
            const animate = () => {
                const distance = targetScrollTop - list.scrollTop;
                if (Math.abs(distance) < 0.6) {
                    list.scrollTop = targetScrollTop;
                    frame = 0;
                    return;
                }
                list.scrollTop += distance * 0.2;
                frame = requestAnimationFrame(animate);
            };
            list.addEventListener('wheel', event => {
                if (list.scrollHeight <= list.clientHeight || event.ctrlKey) return;
                event.preventDefault();
                let delta = event.deltaY;
                if (event.deltaMode === WheelEvent.DOM_DELTA_LINE) delta *= 18;
                else if (event.deltaMode === WheelEvent.DOM_DELTA_PAGE) delta *= list.clientHeight * 0.8;
                targetScrollTop = Math.max(0, Math.min(list.scrollHeight - list.clientHeight, targetScrollTop + delta * 0.62));
                if (!frame) frame = requestAnimationFrame(animate);
            }, { passive: false });
            list.addEventListener('scroll', () => {
                if (!frame) targetScrollTop = list.scrollTop;
            }, { passive: true });
        }

        function updateBootSplashMarkerScale() {
            const art = document.querySelector('#bootSplash .project-branch-art');
            if (!art) return;
            const bounds = art.getBoundingClientRect();
            if (bounds.width > 0 && bounds.height > 0) {
                art.style.setProperty('--branch-marker-x-scale', String((bounds.height * 1600) / (bounds.width * 900)));
            }
        }

        async function initializeApp() {
            initializeAppearancePreferences();
            const bootStartedAt = Date.now();
            updateBootSplashMarkerScale();
            loadFromLocalStorage();
            saveToLocalStorage();
            await tryFetchAdjacentJsons();
            await loadPersistedCredentials();
            saveToLocalStorage();
            const hasConfiguredProjects = Boolean(config.token && config.projectIds.length);
            const bootSplashStatus = document.getElementById('bootSplashStatus');
            if (bootSplashStatus) {
                bootSplashStatus.textContent = hasConfiguredProjects
                    ? 'Cargando repositorios de GitLab...'
                    : 'Preparando tu espacio de trabajo...';
            }
            if (hasConfiguredProjects) {
                projectsData = projectsData.filter(project => !project.demo && config.projectIds.includes(project.id));
                demoProjectsLoaded = false;
            } else {
                await tryLoadDemoData();
            }
            updateConnectionSecurityStatus();
            applySidebarCollapseState();
            enableGentleSidebarScroll();
            renderConfigUI();
            updateCopiesCacheStatusUI();
            if (demoProjectsLoaded) updateStorageStatusUI('Datos demo locales', 'blue');
            lucide.createIcons();

            window.addEventListener('resize', () => {
                updateBootSplashMarkerScale();
                if (viewMode === 'detail') updateTabIndicator(currentTab);
            });
            window.addEventListener('keydown', (e) => {
                if (e.key === 'Escape') { closeConfigModal(); closeCompareModal(); closeSyncPopover(); closeTopbarOptions(); closeHelpBotTopics(); toggleHelpBot(false); toggleConnectionPopover(false); toggleAnalysisProjectSelector('copies', false); toggleAnalysisProjectSelector('secrets', false); hideGlobalSearchResults(); }
                if (e.key === '/' && document.activeElement.tagName !== 'INPUT') {
                    e.preventDefault();
                    if (isScanningCopies) toggleCenterScanOverride(true);
                    document.getElementById('globalQuickFilter')?.focus();
                }
            });
            window.addEventListener('click', (event) => {
                const options = document.getElementById('topbarOptions');
                if (options && !options.contains(event.target)) closeTopbarOptions();
                const connection = document.getElementById('connectionStatusControl');
                if (connection && !connection.contains(event.target)) toggleConnectionPopover(false);
                const copiesSelector = document.getElementById('copiesScanSelector');
                if (copiesSelector && !copiesSelector.contains(event.target)) toggleAnalysisProjectSelector('copies', false);
                const secretsSelector = document.getElementById('secretsScanSelector');
                if (secretsSelector && !secretsSelector.contains(event.target)) toggleAnalysisProjectSelector('secrets', false);
                const searchResults = document.getElementById('globalSearchResults');
                const searchInput = document.getElementById('globalQuickFilter');
                if (searchResults && !searchResults.contains(event.target) && event.target !== searchInput) hideGlobalSearchResults();
                const topicsMenu = document.getElementById('helpBotTopicsMenu');
                const topicsToggle = document.getElementById('helpBotTopicsToggle');
                if (topicsMenu && topicsToggle && !topicsMenu.contains(event.target) && !topicsToggle.contains(event.target)) closeHelpBotTopics();
            });

            if (projectsData.length > 0) {
                renderAllViews();
            } else if (hasConfiguredProjects) {
                renderMatrixLoadingSkeleton();
            }

            if (config.token && config.projectIds.length > 0) {
                let resolveFirstProject;
                const firstProjectAvailable = new Promise(resolve => { resolveFirstProject = resolve; });
                const syncTask = syncAllProjects({
                    onFirstProjectAvailable: () => {
                        if (bootSplashStatus) bootSplashStatus.textContent = 'Primer repositorio disponible · cargando informes...';
                        resolveFirstProject();
                    }
                }).catch(error => {
                    console.error('La sincronización inicial se interrumpió:', error);
                    showToast(`La carga de repositorios se interrumpió: ${error.message}`);
                });
                if (projectsData.length === 0) await Promise.race([firstProjectAvailable, syncTask]);
            } else if (projectsData.length === 0) {
                document.getElementById('matrixTableBody').innerHTML = `<tr><td colspan="4" class="py-10 text-center text-xs text-gl-muted">Configura tu URL y Token de GitLab o vincula tu archivo JSON desde el icono de configuración.</td></tr>`;
                openConfigModal('connection');
            }

            const splashMinimumMs = hasConfiguredProjects ? 3000 : 1200;
            const remainingSplashMs = Math.max(0, splashMinimumMs - (Date.now() - bootStartedAt));
            if (remainingSplashMs) await new Promise(resolve => setTimeout(resolve, remainingSplashMs));
            document.body.classList.add('app-ready');
            document.getElementById('bootSplash')?.classList.add('fade-out');
        }

        async function fetchCurrentUserProfile() {
            if (!config.token) return false;
            lastProfileError = null;
            try {
                const user = await gitlabFetch('/user');
                currentUser = user;
                const badge = document.getElementById('currentUserBadge');
                const img = document.getElementById('currentUserAvatar');
                const initialsEl = document.getElementById('currentUserInitials');
                badge.classList.remove('hidden');
                badge.title = `${user.name} (@${user.username})`;
                document.getElementById('currentUserName').textContent = user.name || user.username;
                initialsEl.textContent = (user.name || user.username || 'U').substring(0, 2).toUpperCase();
                img.classList.add('hidden');
                initialsEl.classList.remove('hidden');

                if (user.avatar_url) {
                    img.onload = () => { img.classList.remove('hidden'); initialsEl.classList.add('hidden'); };
                    img.onerror = () => { img.classList.add('hidden'); initialsEl.classList.remove('hidden'); };
                    img.src = user.avatar_url;
                }
                renderConnectionInfoPopover();
                return true;
            } catch (error) {
                lastProfileError = error;
                currentUser = null;
                const badge = document.getElementById('currentUserBadge');
                const img = document.getElementById('currentUserAvatar');
                const initialsEl = document.getElementById('currentUserInitials');
                badge.classList.remove('hidden');
                badge.title = 'El perfil GitLab no está disponible en este momento.';
                document.getElementById('currentUserName').textContent = 'GitLab';
                img.classList.add('hidden');
                initialsEl.classList.remove('hidden');
                initialsEl.textContent = 'GL';
                renderConnectionInfoPopover();
                if (!isRateLimitError(error)) showToast(`No se pudo validar la conexión GitLab: ${error.message}`);
                return false;
            }
        }

        function updateConnectionSecurityStatus() {
            const badge = document.getElementById('connectionSecurityBadge');
            let protocol = '';
            try {
                protocol = new URL(config.gitlabUrl).protocol;
            } catch (_) {
                protocol = '';
            }

            const isHttps = protocol === 'https:';
            const isHttp = protocol === 'http:';
            const label = isHttps ? 'HTTPS' : isHttp ? 'HTTP sin TLS' : 'Sin conectar';
            const icon = isHttps ? 'shield-check' : isHttp ? 'shield-alert' : 'shield-question';
            badge.title = isHttps
                ? 'La URL configurada usa HTTPS. La validez del certificado la verifica el navegador.'
                : isHttp
                    ? 'La URL configurada usa HTTP: el tráfico, incluido el token, no está cifrado.'
                    : 'Configura una URL válida para la instancia GitLab.';
            badge.className = `inline-flex items-center gap-1 text-[10px] font-medium px-2 py-1 rounded border ${
                isHttps ? 'border-gl-green/30 bg-gl-green/10 text-gl-green' :
                    isHttp ? 'border-gl-red/40 bg-gl-red/10 text-red-300' :
                        'border-white/[0.08] text-gl-muted'
            } hover:brightness-125 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-gl-orange`;
            badge.innerHTML = `<i data-lucide="${icon}" class="w-3 h-3"></i><span class="hidden sm:inline">${label}</span>`;
            lucide.createIcons();
            renderConnectionInfoPopover();
        }

        async function fetchUserWorkCounters() {
            if (!config.token) return;
            const baseWeb = config.gitlabUrl.replace(/\/+$/, '');
            document.getElementById('cardMrReviewLink').href = `${baseWeb}/dashboard/merge_requests?reviewer_username=${currentUser?.username || ''}`;
            document.getElementById('cardMrAssignedLink').href = `${baseWeb}/dashboard/merge_requests?assignee_username=${currentUser?.username || ''}`;
            document.getElementById('cardIssuesAssignedLink').href = `${baseWeb}/dashboard/issues?assignee_username=${currentUser?.username || ''}`;
            document.getElementById('cardIssuesProjectLink').href = `${baseWeb}/dashboard/issues`;

            try {
                const [mrReview, mrAssigned, issuesAssigned] = await Promise.all([
                    gitlabFetch('/merge_requests?state=opened&scope=reviews_for_me&per_page=100'),
                    gitlabFetch('/merge_requests?state=opened&scope=assigned_to_me&per_page=100'),
                    gitlabFetch('/issues?state=opened&scope=assigned_to_me&per_page=100')
                ]);
                document.getElementById('kpiMrReview').textContent = mrReview.length;
                document.getElementById('kpiMrAssigned').textContent = mrAssigned.length;
                document.getElementById('kpiIssuesAssigned').textContent = issuesAssigned.length;
            } catch (e) {
                if (isRateLimitError(e)) throw e;
            }

            document.getElementById('kpiIssuesTotal').textContent = projectsData.reduce((acc, p) => acc + (p.open_issues_count || 0), 0);
        }

        function setCenterBarMode(mode) {
            const searchSlot = document.getElementById('centerSearchSlot');
            const scanSlot = document.getElementById('centerScanSlot');
            const showScanBtn = document.getElementById('btnShowScanPill');

            if (mode === 'scanning' && !userForcedSearchView) {
                searchSlot.className = 'center-slot-item slot-exit-up absolute inset-x-0 flex items-center justify-center gap-1.5';
                scanSlot.className = 'center-slot-item slot-visible absolute inset-x-0 flex items-center justify-center gap-1.5';
                showScanBtn.classList.add('hidden');
            } else {
                searchSlot.className = 'center-slot-item slot-visible absolute inset-x-0 flex items-center justify-center gap-1.5';
                scanSlot.className = 'center-slot-item slot-enter-below absolute inset-x-0 flex items-center justify-center gap-1.5';
                showScanBtn.classList.toggle('hidden', !isScanningCopies);
            }
        }

        function toggleCenterScanOverride(forceSearch) {
            userForcedSearchView = forceSearch;
            setCenterBarMode(forceSearch ? 'search' : 'scanning');
            if (forceSearch) setTimeout(() => document.getElementById('globalQuickFilter')?.focus(), 80);
        }

        function updateTopCenterScanBar(current, total, text) {
            const pct = total > 0 ? Math.min(100, Math.round((current / total) * 100)) : 0;
            document.getElementById('topCenterScanText').textContent = text;
            document.getElementById('topCenterScanPct').textContent = `${pct}%`;
            document.getElementById('topCenterScanBar').style.width = `${pct}%`;
            setCenterBarMode('scanning');
        }

        function hideTopCenterScanBar() {
            setTimeout(() => { isScanningCopies = false; userForcedSearchView = false; setCenterBarMode('search'); }, 800);
        }
