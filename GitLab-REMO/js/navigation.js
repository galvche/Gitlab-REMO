// =========================================================================
        // 8. NAVEGACIÓN DE LAS PANTALLAS SEPARADAS
        // =========================================================================
function toggleTopbarOptions(forceOpen = null) {
    const menu = document.getElementById('topbarOptionsMenu');
    const button = document.getElementById('topbarOptionsToggle');
    const shouldOpen = forceOpen !== null ? forceOpen : menu.classList.contains('panel-closed');
    menu.classList.toggle('panel-open', shouldOpen);
    menu.classList.toggle('panel-closed', !shouldOpen);
    button.setAttribute('aria-expanded', String(shouldOpen));
    if (!shouldOpen && typeof toggleAppLanguageMenu === 'function') toggleAppLanguageMenu(false);
}

function closeTopbarOptions() {
    toggleTopbarOptions(false);
    if (typeof toggleAppLanguageMenu === 'function') toggleAppLanguageMenu(false);
}

const interfaceEntryAnimations = new WeakMap();

function animateInterfaceEntry(element) {
    if (!element) return;
    const previous = interfaceEntryAnimations.get(element);
    if (previous) {
        window.clearTimeout(previous.timer);
        element.removeEventListener('animationend', previous.onEnd);
    }

    element.classList.remove('interface-entering');
    void element.offsetWidth;
    element.classList.add('interface-entering');

    const animation = {};
    const cleanup = () => {
        if (interfaceEntryAnimations.get(element) !== animation) return;
        element.classList.remove('interface-entering');
        element.removeEventListener('animationend', animation.onEnd);
        window.clearTimeout(animation.timer);
        interfaceEntryAnimations.delete(element);
    };
    animation.onEnd = event => {
        if (event.target === element && (event.animationName === 'interfaceContentEnter' || event.animationName === 'reportFade')) cleanup();
    };
    animation.timer = window.setTimeout(cleanup, 400);
    interfaceEntryAnimations.set(element, animation);
    element.addEventListener('animationend', animation.onEnd);
}

        function showView(target) {
            const viewChanged = viewMode !== target;
            viewMode = target;
            if (target !== 'detail') selectedProjectId = null;

            document.body.classList.toggle('is-dashboard-view', target === 'matrix');
            ['matrix', 'copies', 'secrets', 'other', 'activity', 'detail'].forEach(v => {
                document.getElementById(`viewScreen-${v}`)?.classList.toggle('hidden', v !== target);
            });
            if (viewChanged && !appTourActive) animateInterfaceEntry(document.getElementById(`viewScreen-${target}`));

            ['matrix', 'copies', 'secrets', 'other', 'activity'].forEach(k => {
                const btn = document.getElementById(`navBtn-${k}`);
                if (!btn) return;
                const bar = btn.querySelector('.nav-active-bar');
                const active = target === k;
                const alignment = k === 'matrix' || k === 'activity' ? 'justify-start' : 'justify-between';
                btn.className = active
                    ? `nav-item-btn w-full flex items-center ${alignment} text-left gap-2 px-2.5 py-1.5 rounded-md text-xs font-medium bg-gl-elevated text-white transition relative`
                    : `nav-item-btn w-full flex items-center ${alignment} text-left gap-2 px-2.5 py-1.5 rounded-md text-xs font-medium text-gl-muted hover:text-white hover:bg-gl-bg transition relative`;
                if (bar) bar.classList.toggle('hidden', !active);
            });

            const titles = { matrix: 'Matriz de entornos', copies: 'Auditoría de archivos copia', secrets: 'Detector de secretos y passwords', other: 'Otros proyectos y utilidades', activity: 'Actividad reciente' };
            if (titles[target]) document.getElementById('pageBreadcrumb').textContent = titles[target];

            if (target === 'matrix') renderMatrixDashboard();
            else if (target === 'copies') {
                const sel = document.getElementById('copiesProjectFilterSelect');
                const prev = sel.value || 'all';
                sel.innerHTML = `<option value="all">Todos los repositorios (${projectsData.length})</option>` +
                    projectsData.map(p => `<option value="${p.id}">${escapeHtml(p.name)} (#${p.id}) — ${(getProjectCacheEntry(p).files || []).length} copias</option>`).join('');
                sel.value = prev;
                renderCopiesAuditView();
            } else if (target === 'secrets') {
                const sel = document.getElementById('secretsProjectFilterSelect');
                const prev = sel.value || 'all';
                sel.innerHTML = `<option value="all">Todos los repositorios (${projectsData.length})</option>` +
                    projectsData.map(p => `<option value="${p.id}">${escapeHtml(p.name)} (#${p.id}) — ${(getProjectCacheEntry(p).secrets || []).length} hallazgos</option>`).join('');
                sel.value = prev;
                renderSecretsAuditView();
            } else if (target === 'other') renderOtherProjectsView();
            else if (target === 'activity') renderActivityView();

            renderSidebarRepos();
        }

        function renderAllViews() {
            populateAnalysisProjectSelectors();
            document.getElementById('sidebarRepoCount').textContent = projectsData.length;
            const totalCopies = projectsData.reduce((acc, p) => acc + (getProjectCacheEntry(p).files || []).length, 0);
            const totalSecrets = projectsData.reduce((acc, p) => acc + (getProjectCacheEntry(p).secrets || []).length, 0);
            const otherCount = projectsData.filter(p => parseAppAndEnv(p).env === 'other').length;

            document.getElementById('sidebarCopiesTotal').textContent = totalCopies;
            document.getElementById('sidebarSecretsTotal').textContent = totalSecrets;
            document.getElementById('sidebarOtherTotal').textContent = otherCount;
            document.getElementById('statCopies').textContent = totalCopies;
            document.getElementById('statSecrets').textContent = totalSecrets;

            renderSidebarRepos();
            if (viewMode === 'matrix') renderMatrixDashboard();
            else if (viewMode === 'copies') renderCopiesAuditView();
            else if (viewMode === 'secrets') renderSecretsAuditView();
            else if (viewMode === 'other') renderOtherProjectsView();
            else if (viewMode === 'activity') renderActivityView();
        }

        function handleGlobalFilter() {
            const query = document.getElementById('globalQuickFilter').value;
            if (viewMode === 'matrix') renderMatrixDashboard();
            else if (viewMode === 'copies') {
                document.getElementById('copiesViewFilterInput').value = query;
                renderCopiesAuditView();
            } else if (viewMode === 'secrets') {
                document.getElementById('secretsViewFilterInput').value = query;
                renderSecretsAuditView();
            } else if (viewMode === 'other') renderOtherProjectsView();
            else if (viewMode === 'activity') renderActivityView();
            if (typeof scheduleGlobalSearch === 'function') scheduleGlobalSearch(query);
        }

        function renderSidebarRepos() {
            const list = document.getElementById('sidebarRepoList');
            const query = (document.getElementById('sidebarSearchInput')?.value || '').toLowerCase().trim();
            const scrollTop = list.scrollTop;
            const focusedProjectId = document.activeElement?.dataset.projectId;
            const previousScrollBehavior = list.style.scrollBehavior;
            list.style.scrollBehavior = 'auto';
            list.innerHTML = '';

            const filtered = projectsData.filter(p => !query || String(p.id).includes(query) || (p.name || '').toLowerCase().includes(query));

            SIDEBAR_GROUPS.forEach(group => {
                const items = filtered.filter(p => parseAppAndEnv(p).env === group.key);
                if (items.length === 0) return;

                if (!config.sidebarCollapsed) {
                    const h = document.createElement('div');
                    h.className = 'px-2 pt-2.5 pb-1 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-gl-muted';
                    h.innerHTML = `<span>${group.label}</span><span>${items.length}</span>`;
                    list.appendChild(h);
                }

                items.forEach(proj => {
                    const isSelected = viewMode === 'detail' && proj.id === selectedProjectId;
                    const tel = getNodeTelemetry(proj);
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.dataset.projectId = String(proj.id);
                    btn.title = `${proj.name_with_namespace} (#${proj.id})`;
                    btn.onclick = async () => {
                        await selectProject(proj.id);
                        if (window.innerWidth < 1024) toggleMobileSidebar();
                    };

                    if (config.sidebarCollapsed) {
                        btn.className = `w-full flex items-center justify-center p-1.5 rounded-md transition relative ${proj._freshReport ? 'report-arrive' : ''} ${isSelected ? 'bg-gl-elevated text-white' : 'text-gl-muted hover:text-white hover:bg-gl-bg'}`;
                        btn.innerHTML = `${renderAvatarMarkup(proj, 'w-7 h-7 text-xs')}<span class="absolute bottom-1 right-1 w-1.5 h-1.5 rounded-full" style="background:${tel.color}"></span>`;
                    } else {
                        btn.className = `w-full flex items-center gap-2.5 px-2 py-1.5 rounded-md text-xs transition relative ${proj._freshReport ? 'report-arrive' : ''} ${isSelected ? 'bg-gl-elevated text-white font-semibold' : 'text-gl-muted hover:text-white hover:bg-gl-bg'}`;
                        btn.innerHTML = `
                            ${isSelected ? '<span class="absolute left-0 top-1.5 bottom-1.5 w-[3px] bg-gl-blue rounded-r"></span>' : ''}
                            ${renderAvatarMarkup(proj, 'w-7 h-7 text-xs')}
                            <div class="min-w-0 flex-1 text-left">
                                <div class="flex items-center justify-between gap-1">
                                    <span class="truncate ${isSelected ? 'text-white' : 'text-gl-text'}">${escapeHtml(proj.name)}</span>
                                    <span class="text-[10px] font-mono text-gl-muted shrink-0">#${proj.id}</span>
                                </div>
                                <div class="flex items-center justify-between gap-1 mt-0.5 text-[10px] text-gl-muted">
                                    <span class="inline-flex items-center gap-1 font-mono truncate">
                                        <span class="w-1.5 h-1.5 rounded-full shrink-0" style="background:${tel.color}"></span>
                                        ${escapeHtml(proj.default_branch || 'main')}
                                    </span>
                                    <span class="shrink-0 flex items-center gap-1.5">
                                        ${tel.copiesCount > 0 ? `<span class="inline-flex items-center gap-0.5 text-gl-orange font-mono"><i data-lucide="copy" class="w-2.5 h-2.5"></i>${tel.copiesCount}</span>` : ''}
                                        <span>${tel.lastDate ? timeAgo(tel.lastDate) : '-'}</span>
                                    </span>
                                </div>
                            </div>`;
                    }
                    list.appendChild(btn);
                });
            });
            list.scrollTop = scrollTop;
            list.style.scrollBehavior = previousScrollBehavior;
            if (focusedProjectId) {
                const focusedButton = Array.from(list.querySelectorAll('button[data-project-id]'))
                    .find(button => button.dataset.projectId === focusedProjectId);
                focusedButton?.focus({ preventScroll: true });
            }
            lucide.createIcons();
        }

        function renderMatrixDashboard() {
            const filterText = (document.getElementById('globalQuickFilter')?.value || '').toLowerCase().trim();
            const filtered = projectsData.filter(p => !filterText || String(p.id).includes(filterText) || (p.name || '').toLowerCase().includes(filterText));

            let healthy = 0, activeCount = 0, totalBytes = 0, totalBinaries = 0, totalCopies = 0, totalSecrets = 0;
            projectsData.forEach(p => {
                const tel = getNodeTelemetry(p);
                if (!tel.isLegacy) { activeCount++; if (tel.pct >= 85) healthy++; }
                totalBytes += p.statistics?.repository_size || 0;
                totalBinaries += tel.binaryCount;
                totalCopies += tel.copiesCount;
                totalSecrets += (getProjectCacheEntry(p).secrets || []).length;
            });

            document.getElementById('statHealthy').textContent = `${healthy}/${activeCount}`;
            document.getElementById('statStorage').textContent = `${formatBytes(totalBytes)} · ${totalBinaries} bin`;
            document.getElementById('statCopies').textContent = totalCopies;
            document.getElementById('statSecrets').textContent = totalSecrets;

            const appMap = {};
            filtered.forEach(proj => {
                const { app, env } = parseAppAndEnv(proj);
                if (env !== 'other') {
                    appMap[app] ||= { app, prod: null, val: null, legacy: null };
                    appMap[app][env] = proj;
                }
            });

            const tbody = document.getElementById('matrixTableBody');
            const appNames = Object.keys(appMap);
            tbody.innerHTML = appNames.length === 0
                ? (isSyncingNow && syncPendingProjectCount > 0 ? renderMatrixSkeletonRows(syncPendingProjectCount) : `<tr><td colspan="4" class="py-8 text-center text-xs text-gl-muted">Sin aplicaciones en la matriz.</td></tr>`)
                : appNames.map(appName => {
                    const row = appMap[appName];
                    const repProj = row.prod || row.val || row.legacy;
                    return `<tr class="hover:bg-white/[0.015] transition">
                        <td class="py-3.5 px-4 border-r border-white/[0.05] align-middle">
                            <div class="flex items-center gap-3">
                                ${repProj ? renderAvatarMarkup(repProj, 'w-9 h-9 text-sm') : ''}
                                <div>
                                    <div class="font-bold text-sm text-white">${escapeHtml(appName)}</div>
                                    <div class="text-[11px] text-gl-muted">${[row.prod, row.val, row.legacy].filter(Boolean).length} entornos</div>
                                </div>
                            </div>
                        </td>
                        <td class="p-3 border-r border-white/[0.05] align-top">${renderMatrixCell(row.prod, 'PROD')}</td>
                        <td class="p-3 border-r border-white/[0.05] align-top">${renderMatrixCell(row.val, 'VAL')}</td>
                        <td class="p-3 align-top">${renderMatrixCell(row.legacy, 'LEGACY')}</td>
                    </tr>`;
                }).join('') + (syncPendingProjectCount > 0 ? renderMatrixSkeletonRows(syncPendingProjectCount) : '');
            lucide.createIcons();
        }

        function renderMatrixLoadingSkeleton() {
            const tbody = document.getElementById('matrixTableBody');
            if (tbody) tbody.innerHTML = renderMatrixSkeletonRows(syncPendingProjectCount || config.projectIds.length);
        }

        function renderMatrixSkeletonRows(pendingCount) {
            const rowCount = Math.max(1, Math.min(pendingCount || 3, 5));
            const skeletonCard = `<div class="matrix-node min-h-[148px] p-3 flex flex-col justify-between gap-3">
                <div class="flex items-center justify-between"><span class="skeleton-line h-3 w-2/3"></span><span class="skeleton-line h-3 w-10"></span></div>
                <div class="flex items-center gap-3"><span class="skeleton-line h-10 w-10 rounded-full"></span><div class="flex-1 space-y-2"><span class="skeleton-line block h-3 w-1/2"></span><span class="skeleton-line block h-3 w-2/3"></span></div><span class="skeleton-line h-7 w-14"></span></div>
                <div class="flex items-center justify-between border-t border-white/[0.05] pt-2"><span class="skeleton-line h-3 w-16"></span><span class="skeleton-line h-3 w-20"></span></div>
            </div>`;
            return Array.from({ length: rowCount }, () => `<tr>
                <td class="py-3.5 px-4 border-r border-white/[0.05]"><div class="space-y-2"><span class="skeleton-line block h-4 w-24"></span><span class="skeleton-line block h-3 w-14"></span></div></td>
                <td class="p-3 border-r border-white/[0.05] align-top">${skeletonCard}</td>
                <td class="p-3 border-r border-white/[0.05] align-top">${skeletonCard}</td>
                <td class="p-3 align-top">${skeletonCard}</td>
            </tr>`).join('');
        }

        function renderMatrixCell(proj, envShortLabel) {
            if (!proj) return `<div class="h-[148px] rounded-lg border border-dashed border-white/[0.06] flex items-center justify-center text-[11px] text-gl-muted/50">Sin entorno ${envShortLabel}</div>`;

            const tel = getNodeTelemetry(proj);
            const lastCommit = proj._commits?.[0];
            const reportPending = proj._reportPending || {};
            const repoSize = proj.statistics?.repository_size ? formatBytes(proj.statistics.repository_size) : '';
            const copiesLabel = tel.copiesCount > 0
                ? `<button type="button" onclick="event.stopPropagation(); showView('copies'); document.getElementById('copiesProjectFilterSelect').value='${proj.id}'; renderCopiesAuditView();" class="inline-flex items-center gap-1 text-[11px] text-gl-orange hover:underline font-medium"><i data-lucide="copy" class="w-3 h-3"></i><span>${tel.copiesCount} ${tel.copiesCount === 1 ? 'copia' : 'copias'}</span></button>`
                : `<span class="inline-flex items-center gap-1 text-[11px] text-gl-muted"><i data-lucide="check" class="w-3 h-3 text-gl-green"></i><span>0 copias</span></span>`;

            return `<div onclick="selectProject(${proj.id})" data-project-id="${proj.id}" class="matrix-node min-h-[148px] p-3 cursor-pointer flex flex-col justify-between gap-2.5 ${proj._freshReport ? 'report-arrive' : ''} ${tel.isLegacy ? 'opacity-80' : ''}">
                <div class="flex items-center justify-between gap-2">
                    <div class="flex items-center gap-2 min-w-0">
                        <span class="w-2 h-2 rounded-full shrink-0 ${tel.isLegacy ? '' : 'led-alive'}" style="background:${tel.color}; box-shadow: 0 0 8px ${tel.color}88;"></span>
                        <span class="text-xs font-bold ${tel.isLegacy ? 'text-zinc-300' : 'text-white'} truncate">${escapeHtml(proj.name)}</span>
                    </div>
                    <span class="text-[10px] font-mono text-gl-muted shrink-0">#${proj.id}</span>
                </div>

                <div class="flex items-center justify-between gap-2.5">
                    <div class="flex items-center gap-2.5 min-w-0">
                        ${renderRadialRingSvg(proj.id, tel.pct, tel.color, tel.glowColor, tel.isLegacy)}
                        <div class="text-[11px] leading-tight min-w-0 space-y-0.5">
                            <div class="text-gl-text font-medium truncate">${tel.lastDate ? timeAgo(tel.lastDate) : 'Sin copias'}</div>
                            <div>${copiesLabel}</div>
                            <div class="text-gl-muted font-mono text-[10px] truncate">${repoSize}${tel.binaryCount > 0 ? ` · ${tel.binaryCount} bin` : ''}</div>
                        </div>
                    </div>
                    <div data-report-field="sparkline" class="w-14 h-7 shrink-0 flex items-center justify-center">${reportPending.commits ? '<span class="skeleton-line block h-7 w-14"></span>' : renderSparklineSvg(proj, tel.color)}</div>
                </div>

                <div class="flex items-center justify-between gap-1.5 pt-1 border-t border-white/[0.05]">
                    <div class="flex items-center gap-1">
                        <span class="text-[9px] font-bold px-1.5 py-0.2 rounded border ${tel.pillClass}">${tel.statusText}</span>
                        <span data-report-field="pipeline" class="inline-flex min-w-[6rem] items-center">${reportPending.pipeline ? '<span class="skeleton-line block h-3 w-20"></span>' : renderPipelinePill(proj._latestPipeline)}</span>
                    </div>
                    <span data-report-field="commit" class="text-[10px] font-mono text-gl-muted shrink-0 min-w-[2.5rem] text-right">${reportPending.commits ? '<span class="skeleton-line inline-block h-3 w-10 align-middle"></span>' : lastCommit ? escapeHtml(lastCommit.short_id) : '—'}</span>
                </div>
            </div>`;
        }

        function updateMatrixProjectReport(proj) {
            const card = document.querySelector(`.matrix-node[data-project-id="${String(proj.id)}"]`);
            if (!card) return;
            const tel = getNodeTelemetry(proj);
            const pending = proj._reportPending || {};

            if (!pending.commits) {
                updateMatrixReportField(card, 'sparkline', renderSparklineSvg(proj, tel.color));
                const shortId = proj._commits?.[0]?.short_id;
                updateMatrixReportField(card, 'commit', shortId ? escapeHtml(shortId) : '—');
            }
            if (!pending.pipeline) {
                updateMatrixReportField(card, 'pipeline', renderPipelinePill(proj._latestPipeline));
            }
        }

        function updateMatrixReportField(card, field, content) {
            const target = card.querySelector(`[data-report-field="${field}"]`);
            if (target) target.innerHTML = `<span class="report-field-content">${content}</span>`;
        }

        function renderSecretsAuditView() {
            const textFilter = (document.getElementById('secretsViewFilterInput')?.value || '').toLowerCase().trim();
            const projFilter = document.getElementById('secretsProjectFilterSelect')?.value || 'all';

            currentSecretsAuditRows = [];
            projectsData.forEach(p => {
                if (projFilter !== 'all' && String(p.id) !== projFilter) return;
                (getProjectCacheEntry(p).secrets || []).forEach(sec => {
                    if (!textFilter || sec.path.toLowerCase().includes(textFilter) || sec.type.toLowerCase().includes(textFilter) || sec.preview.toLowerCase().includes(textFilter) || p.name.toLowerCase().includes(textFilter)) {
                        currentSecretsAuditRows.push({ proj: p, secret: sec });
                    }
                });
            });

            document.getElementById('secretsViewCountLabel').textContent = `${currentSecretsAuditRows.length} hallazgos`;
            document.getElementById('secretsAuditTableBody').innerHTML = currentSecretsAuditRows.length === 0
                ? `<tr><td colspan="5" class="py-8 text-center text-xs text-gl-muted">No hay credenciales hardcodeadas registradas. Pulsa <strong>Escanear credenciales</strong> para analizar el código de los repositorios.</td></tr>`
                : currentSecretsAuditRows.map(({ proj, secret }, idx) => `<tr class="hover:bg-white/[0.03] transition">
                    <td class="py-2.5 px-4 whitespace-nowrap">
                        <button onclick="selectProject(${proj.id})" class="font-semibold text-white hover:text-gl-orange">${escapeHtml(proj.name)}</button>
                        <span class="text-[10px] font-mono text-gl-muted ml-1">#${proj.id}</span>
                    </td>
                    <td class="py-2.5 px-4 font-mono text-gl-text break-all">${escapeHtml(secret.path)} <span class="text-gl-orange">:${secret.line}</span></td>
                    <td class="py-2.5 px-4 whitespace-nowrap"><span class="text-[10px] px-2 py-0.5 rounded bg-gl-red/15 text-red-300 border border-gl-red/35">${escapeHtml(secret.type)}</span></td>
                    <td class="py-2.5 px-4 font-mono text-red-300">${escapeHtml(secret.preview)}</td>
                    <td class="py-2.5 px-4 text-right whitespace-nowrap">
                        <button onclick="inspectSecretByIdx(${idx})" class="px-2.5 py-1 rounded bg-gl-elevated hover:bg-gl-hover border border-white/10 text-xs text-white transition">Ver código</button>
                    </td>
                </tr>`).join('');
            lucide.createIcons();
        }

        function renderOtherProjectsView() {
            const filterText = (document.getElementById('globalQuickFilter')?.value || '').toLowerCase().trim();
            const otherProjects = projectsData.filter(p => parseAppAndEnv(p).env === 'other' && (!filterText || String(p.id).includes(filterText) || (p.name || '').toLowerCase().includes(filterText)));
            const grid = document.getElementById('otherProjectsGrid');

            grid.innerHTML = otherProjects.length === 0
                ? `<div class="col-span-full gl-box p-8 text-center text-xs text-gl-muted">No hay proyectos adicionales fuera de la matriz.</div>`
                : otherProjects.map(proj => {
                    const tel = getNodeTelemetry(proj);
                    const repoSize = proj.statistics?.repository_size ? formatBytes(proj.statistics.repository_size) : 'N/D';
                    return `<div onclick="selectProject(${proj.id})" class="gl-box min-h-[148px] p-4 hover:border-white/15 cursor-pointer transition flex flex-col justify-between gap-3 ${proj._freshReport ? 'report-arrive' : ''}">
                        <div class="flex items-center justify-between gap-2">
                            <div class="flex items-center gap-3 min-w-0">
                                ${renderAvatarMarkup(proj, 'w-10 h-10 text-sm')}
                                <div class="min-w-0">
                                    <div class="font-bold text-sm text-white truncate">${escapeHtml(proj.name)}</div>
                                    <div class="text-[11px] font-mono text-gl-muted truncate">${escapeHtml(proj.name_with_namespace)}</div>
                                </div>
                            </div>
                            <span class="text-[10px] font-mono text-gl-muted">#${proj.id}</span>
                        </div>
                        <div class="flex items-center justify-between">
                            <div class="flex items-center gap-2.5">
                                ${renderRadialRingSvg(proj.id, tel.pct, tel.color, tel.glowColor, false)}
                                <div class="text-[11px] space-y-0.5">
                                    <div class="text-gl-text">${tel.lastDate ? timeAgo(tel.lastDate) : '-'}</div>
                                    <div class="text-gl-muted font-mono text-[10px]">${tel.copiesCount} copias · ${repoSize}</div>
                                </div>
                            </div>
                            ${renderSparklineSvg(proj, tel.color)}
                        </div>
                    </div>`;
                }).join('');
            lucide.createIcons();
        }

        function renderActivityView() {
            const filterText = (document.getElementById('globalQuickFilter')?.value || '').toLowerCase().trim();
            const feedEl = document.getElementById('recentActivityFeed');
            const limitSelect = document.getElementById('activityLimitSelect');
            const limit = Number(limitSelect?.value) || 15;
            const allEvents = [];
            projectsData.filter(p => !filterText || (p.name || '').toLowerCase().includes(filterText)).forEach(proj => {
                (proj._commits || []).slice(0, 5).forEach(c => allEvents.push({ proj, commit: c, date: new Date(c.created_at) }));
            });
            allEvents.sort((a, b) => b.date - a.date);
            const visibleEvents = allEvents.slice(0, limit);
            const countLabel = document.getElementById('activityCountLabel');
            if (countLabel) countLabel.textContent = `${visibleEvents.length} de ${allEvents.length}`;

            feedEl.innerHTML = visibleEvents.length === 0
                ? `<p class="text-xs text-gl-muted py-6 text-center">Sin actividad reciente.</p>`
                : visibleEvents.map(ev => {
                    const crit = ev.commit._criticalFiles || [];
                    return `<div onclick="selectProject(${ev.proj.id})" class="py-3 px-2 hover:bg-white/[0.04] rounded cursor-pointer flex items-start justify-between gap-3 transition ${ev.proj._freshReport ? 'report-arrive' : ''}">
                        <div class="flex items-start gap-3 min-w-0">
                            <i data-lucide="${crit.length > 0 ? 'shield-alert' : 'git-commit'}" class="w-4 h-4 ${crit.length > 0 ? 'text-gl-amber' : 'text-gl-muted'} shrink-0 mt-0.5"></i>
                            <div class="min-w-0 text-xs">
                                <p class="text-gl-text truncate">Pushed to <span class="font-mono text-gl-blue">${escapeHtml(ev.proj.default_branch || 'main')}</span> at <strong class="text-white">${escapeHtml(ev.proj.name_with_namespace)}</strong></p>
                                <p class="text-[11px] text-gl-muted truncate mt-0.5"><span class="font-mono text-gl-blue">${escapeHtml(ev.commit.short_id)}</span> · ${escapeHtml(ev.commit.title)}</p>
                                ${crit.length > 0 ? `<span class="inline-block mt-1 text-[10px] font-mono px-1.5 py-0.2 rounded bg-gl-amber/15 text-gl-amber border border-gl-amber/35">Config crítica: ${escapeHtml(crit.join(', '))}</span>` : ''}
                            </div>
                        </div>
                        <span class="text-[11px] text-gl-muted whitespace-nowrap shrink-0">${timeAgo(ev.date)}</span>
                    </div>`;
                }).join('');
            lucide.createIcons();
        }

        function renderCopiesAuditView() {
            const textFilter = (document.getElementById('copiesViewFilterInput')?.value || '').toLowerCase().trim();
            const projFilter = document.getElementById('copiesProjectFilterSelect')?.value || 'all';

            document.getElementById('copiesSummaryByRepo').innerHTML = projectsData.map(p => {
                const count = (getProjectCacheEntry(p).files || []).length;
                const active = String(p.id) === projFilter;
                return `<button onclick="document.getElementById('copiesProjectFilterSelect').value='${active ? 'all' : p.id}'; renderCopiesAuditView();"
                    class="gl-box p-2.5 text-left transition flex items-center justify-between gap-2 ${active ? 'border-gl-orange bg-gl-elevated' : 'hover:border-white/15'}">
                    <div class="flex items-center gap-2.5 min-w-0">
                        ${renderAvatarMarkup(p, 'w-7 h-7 text-xs')}
                        <div class="min-w-0"><div class="text-xs font-semibold text-white truncate">${escapeHtml(p.name)}</div><div class="text-[10px] font-mono text-gl-muted">#${p.id}</div></div>
                    </div>
                    <span class="text-xs font-mono font-bold px-2 py-0.5 rounded ${count > 0 ? 'bg-gl-orange/15 text-gl-orange border border-gl-orange/35' : 'bg-gl-bg text-gl-muted'}">${count}</span>
                </button>`;
            }).join('');

            currentCopiesAuditRows = [];
            projectsData.forEach(p => {
                if (projFilter !== 'all' && String(p.id) !== projFilter) return;
                (getProjectCacheEntry(p).files || []).forEach(f => {
                    if (!textFilter || f.path.toLowerCase().includes(textFilter) || f.reason.toLowerCase().includes(textFilter) || p.name.toLowerCase().includes(textFilter)) {
                        currentCopiesAuditRows.push({ proj: p, file: f });
                    }
                });
            });

            document.getElementById('copiesViewCountLabel').textContent = `${currentCopiesAuditRows.length} archivos`;
            document.getElementById('copiesAuditTableBody').innerHTML = currentCopiesAuditRows.length === 0
                ? `<tr><td colspan="5" class="py-8 text-center text-xs text-gl-muted">Sin archivos copia detectados con el filtro actual.</td></tr>`
                : currentCopiesAuditRows.map(({ proj, file }, idx) => `<tr class="hover:bg-white/[0.03] transition">
                    <td class="py-2.5 px-4 whitespace-nowrap"><button onclick="selectProject(${proj.id})" class="font-semibold text-white hover:text-gl-orange">${escapeHtml(proj.name)}</button> <span class="text-[10px] font-mono text-gl-muted">#${proj.id}</span></td>
                    <td class="py-2.5 px-4 font-mono text-gl-orange break-all">${escapeHtml(file.path)}</td>
                    <td class="py-2.5 px-4 whitespace-nowrap"><span class="text-[10px] px-2 py-0.5 rounded bg-gl-orange/15 text-gl-orange border border-gl-orange/30">${escapeHtml(file.reason)}</span></td>
                    <td class="py-2.5 px-4 font-mono text-gl-muted hidden md:table-cell">${file.originalPath ? `<span class="text-gl-green">${escapeHtml(file.originalPath)}</span>` : '—'}</td>
                    <td class="py-2.5 px-4 text-right whitespace-nowrap space-x-1.5">
                        ${file.originalPath ? `<button type="button" data-tour-target="compare-code" onclick="openCompareModalByIdx(${idx})" class="px-2.5 py-1 rounded bg-gl-orange/15 hover:bg-gl-orange/25 border border-gl-orange/40 text-xs text-gl-orange font-medium transition">Comparar</button>` : ''}
                        <button type="button" onclick="inspectCopyByIdx(${idx})" class="px-2.5 py-1 rounded bg-gl-elevated hover:bg-gl-hover border border-white/10 text-xs text-white transition">Ver código</button>
                    </td>
                </tr>`).join('');
            lucide.createIcons();
        }

        async function inspectCopyFile(projectId, filePath) {
            const proj = projectsData.find(project => project.id === projectId);
            if (!proj) return;
            const parentFolder = filePath.includes('/') ? filePath.slice(0, filePath.lastIndexOf('/')) : '';
            currentTab = 'files';
            if (viewMode !== 'detail' || selectedProjectId !== projectId) await selectProject(projectId, parentFolder);
            else if (currentPath !== parentFolder) await loadFileTree(proj, parentFolder);
            switchTab('files');
            await openFileViewer(proj, filePath);
        }
