// =========================================================================
        // 4. REVALIDACIÓN RÁPIDA DE CACHÉ + ESCANEO DE SECRETOS / PASSWORDS
        // =========================================================================
const selectedAnalysisProjectIds = { copies: null, secrets: null };
const analysisSelectorIds = {
    copies: { options: 'copiesScanProjectOptions', label: 'copiesScanSelectorLabel', count: 'copiesScanSelectionCount', all: 'copiesScanSelectAll', menu: 'copiesScanSelectorMenu', button: 'copiesScanSelectorToggle' },
    secrets: { options: 'secretsScanProjectOptions', label: 'secretsScanSelectorLabel', count: 'secretsScanSelectionCount', all: 'secretsScanSelectAll', menu: 'secretsScanSelectorMenu', button: 'secretsScanSelectorToggle' }
};

function populateAnalysisProjectSelectors() {
    renderAnalysisProjectSelector('copies');
    renderAnalysisProjectSelector('secrets');
}

function renderAnalysisProjectSelector(kind) {
    const ids = analysisSelectorIds[kind];
    const options = document.getElementById(ids.options);
    if (!options) return;
    const availableIds = new Set(projectsData.map(project => String(project.id)));
    if (selectedAnalysisProjectIds[kind] === null) {
        selectedAnalysisProjectIds[kind] = new Set(availableIds);
    } else {
        selectedAnalysisProjectIds[kind] = new Set(Array.from(selectedAnalysisProjectIds[kind]).filter(id => availableIds.has(id)));
    }

    options.innerHTML = projectsData.map(project => {
        const id = String(project.id);
        const checked = selectedAnalysisProjectIds[kind].has(id);
        return `<label class="flex items-center gap-2.5 px-2 py-1.5 rounded-md text-xs text-gl-text hover:bg-gl-elevated cursor-pointer">
            <input type="checkbox" value="${escapeHtml(id)}" ${checked ? 'checked' : ''} onchange="setAnalysisProject('${kind}', this.value, this.checked)" class="accent-gl-orange shrink-0">
            <span class="truncate">${escapeHtml(project.name)}</span><span class="ml-auto text-[10px] font-mono text-gl-muted">#${escapeHtml(id)}</span>
        </label>`;
    }).join('');
    updateAnalysisSelectionUI(kind);
}

function updateAnalysisSelectionUI(kind) {
    const ids = analysisSelectorIds[kind];
    const selectedCount = selectedAnalysisProjectIds[kind]?.size || 0;
    const allSelected = projectsData.length > 0 && selectedCount === projectsData.length;
    const label = document.getElementById(ids.label);
    const count = document.getElementById(ids.count);
    const selectAll = document.getElementById(ids.all);
    if (label) label.textContent = allSelected ? `Todos los repositorios (${projectsData.length})` : `${selectedCount} seleccionados`;
    if (count) count.textContent = `${selectedCount}/${projectsData.length}`;
    if (selectAll) {
        selectAll.checked = allSelected;
        selectAll.indeterminate = selectedCount > 0 && !allSelected;
    }
}

function toggleAnalysisProjectSelector(kind, forceOpen = null) {
    const ids = analysisSelectorIds[kind];
    const menu = document.getElementById(ids.menu);
    const button = document.getElementById(ids.button);
    if (!menu || !button) return;
    const shouldOpen = forceOpen !== null ? forceOpen : menu.classList.contains('panel-closed');
    menu.classList.toggle('panel-open', shouldOpen);
    menu.classList.toggle('panel-closed', !shouldOpen);
    button.setAttribute('aria-expanded', String(shouldOpen));
}

function setAnalysisProject(kind, projectId, checked) {
    if (!selectedAnalysisProjectIds[kind]) selectedAnalysisProjectIds[kind] = new Set(projectsData.map(project => String(project.id)));
    if (checked) selectedAnalysisProjectIds[kind].add(String(projectId));
    else selectedAnalysisProjectIds[kind].delete(String(projectId));
    updateAnalysisSelectionUI(kind);
}

function toggleAllAnalysisProjects(kind, checked) {
    selectedAnalysisProjectIds[kind] = checked ? new Set(projectsData.map(project => String(project.id))) : new Set();
    renderAnalysisProjectSelector(kind);
}

function getAnalysisProjects(kind) {
    return projectsData.filter(project => selectedAnalysisProjectIds[kind]?.has(String(project.id)));
}

        async function checkFileExistsInGitLab(projectId, branch, filePath) {
            const url = `/api/gitlab/projects/${projectId}/repository/files/${encodeURIComponent(filePath)}?ref=${encodeURIComponent(branch)}`;
            const res = await fetch(url, { method: 'HEAD', cache: 'no-store' });
            return res.ok;
        }

        async function quickVerifyAndPruneCopiesCache() {
            if (isScanningCopies || projectsData.length === 0 || !config.token) return;
            isScanningCopies = true; userForcedSearchView = false;

            try {
                const cachedProjects = projectsData.filter(p => copiesCacheByProject[p.id] && Array.isArray(copiesCacheByProject[p.id].files));
                const uncachedProjects = projectsData.filter(p => !copiesCacheByProject[p.id] || !Array.isArray(copiesCacheByProject[p.id].quickIndex));
                const totalSteps = cachedProjects.length + uncachedProjects.length;
                let step = 0, purgedCount = 0;

                for (const proj of cachedProjects) {
                    const entry = copiesCacheByProject[proj.id];
                    const branch = proj.default_branch || 'main';
                    updateTopCenterScanBar(step, totalSteps, `Verificando caché: ${proj.name}...`);

                    if (entry.files.length > 0) {
                        const validFiles = [];
                        for (const f of entry.files) {
                            try {
                                if (await checkFileExistsInGitLab(proj.id, branch, f.path)) validFiles.push(f);
                                else purgedCount++;
                            } catch (e) { validFiles.push(f); }
                        }
                        entry.files = validFiles;
                        entry.updatedAt = new Date().toISOString();
                    }
                    step++;
                }

                if (purgedCount > 0) {
                    saveToLocalStorage(); renderAllViews();
                    if (copiesCacheFileHandle) await writeCopiesCacheToHandle();
                    showToast(`Caché limpiada: ${purgedCount} archivo(s) borrado(s).`);
                }

                for (const proj of uncachedProjects) {
                    updateTopCenterScanBar(step, totalSteps, `Indexando ${proj.name}...`);
                    try {
                        const fullTree = await fetchDeepRepositoryTree(proj.id, proj.default_branch || 'main', (c, s) => updateTopCenterScanBar(step, totalSteps, `${proj.name} · ${s} (${c})`));
                        recursiveTreeCache[proj.id] = fullTree;
                        const { copies, binaryCount, quickIndex } = scanTreeMetrics(fullTree);
                        const prevSecrets = copiesCacheByProject[proj.id]?.secrets || [];
                        copiesCacheByProject[proj.id] = { projectName: proj.name, updatedAt: new Date().toISOString(), binaryCount, files: copies, quickIndex, secrets: prevSecrets };
                        saveToLocalStorage(); renderAllViews();
                    } catch (e) { }
                    step++;
                }

                updateTopCenterScanBar(totalSteps || 1, totalSteps || 1, 'Caché e índice listos');
                updateCopiesCacheStatusUI();
                if (copiesCacheFileHandle && (purgedCount > 0 || uncachedProjects.length > 0)) await writeCopiesCacheToHandle();
            } finally {
                hideTopCenterScanBar();
            }
        }

        async function fetchDeepRepositoryTree(projectId, branch, onProgress = null) {
            const project = projectsData.find(item => item.id === projectId);
            if (project?.demo) return getDemoTree(project, '', true);

            const collectedMap = new Map();
            let page = 1, truncated = false;
            while (page <= 150) {
                const chunk = await gitlabFetch(`/projects/${projectId}/repository/tree?ref=${encodeURIComponent(branch)}&recursive=true&per_page=100&page=${page}`);
                chunk.forEach(item => collectedMap.set(item.path, item));
                if (onProgress) onProgress(collectedMap.size, `pág ${page}`);
                if (chunk.length < 100) break;
                if (page === 150) truncated = true;
                page++;
            }
            if (truncated || collectedMap.size === 0) {
                const queue = [''], visited = new Set();
                collectedMap.forEach(it => { if (it.type === 'tree') queue.push(it.path); });
                while (queue.length > 0) {
                    const dir = queue.shift();
                    if (visited.has(dir)) continue;
                    visited.add(dir);
                    let fPage = 1;
                    while (fPage <= 50) {
                        const items = await gitlabFetch(`/projects/${projectId}/repository/tree?ref=${encodeURIComponent(branch)}&per_page=100&page=${fPage}${dir ? `&path=${encodeURIComponent(dir)}` : ''}`);
                        items.forEach(it => { collectedMap.set(it.path, it); if (it.type === 'tree' && !visited.has(it.path)) queue.push(it.path); });
                        if (onProgress) onProgress(collectedMap.size, dir || 'raíz');
                        if (items.length < 100) break;
                        fPage++;
                    }
                }
            }
            return Array.from(collectedMap.values());
        }

        async function runFullCopiesScan() {
            if (isScanningCopies || projectsData.length === 0) return;
            const scanProjects = getAnalysisProjects('copies');
            if (scanProjects.length === 0) {
                showToast('Selecciona al menos un repositorio para analizar.');
                return;
            }
            if (scanProjects.some(project => !project.demo) && !config.token) {
                showToast('Configura un token de GitLab para analizar repositorios remotos.');
                openConfigModal('connection');
                return;
            }
            toggleAnalysisProjectSelector('copies', false);
            isScanningCopies = true; userForcedSearchView = false;
            const failures = [];
            try {
                for (let i = 0; i < scanProjects.length; i++) {
                    const proj = scanProjects[i];
                    updateTopCenterScanBar(i, scanProjects.length, `Re-analizando ${proj.name} (${i + 1}/${scanProjects.length})...`);
                    try {
                        const fullTree = await fetchDeepRepositoryTree(proj.id, proj.default_branch || 'main', (c, s) => updateTopCenterScanBar(i, scanProjects.length, `${proj.name} · ${s} (${c})`));
                        recursiveTreeCache[proj.id] = fullTree;
                        const { copies, binaryCount, quickIndex } = scanTreeMetrics(fullTree);
                        const prevSecrets = copiesCacheByProject[proj.id]?.secrets || [];
                        copiesCacheByProject[proj.id] = { projectName: proj.name, updatedAt: new Date().toISOString(), binaryCount, files: copies, quickIndex, secrets: prevSecrets };
                        saveToLocalStorage(); renderAllViews();
                    } catch (error) {
                        failures.push(`${proj.name}: ${error.message}`);
                        console.error(`No se pudo analizar ${proj.name}:`, error);
                    }
                }
                updateTopCenterScanBar(scanProjects.length, scanProjects.length, 'Análisis completado');
                updateCopiesCacheStatusUI();
                if (copiesCacheFileHandle) await writeCopiesCacheToHandle();
                showToast(failures.length ? `Análisis terminado con ${failures.length} error(es). Revisa la consola.` : 'Escaneo profundo e índice actualizados.');
            } finally {
                hideTopCenterScanBar();
            }
        }

        // Escaneo de usuarios y contraseñas hardcodeados en los repositorios seleccionados
        async function runSecretsScan() {
            if (isScanningCopies || projectsData.length === 0) return;
            const scanProjects = getAnalysisProjects('secrets');
            if (scanProjects.length === 0) {
                showToast('Selecciona al menos un repositorio para escanear credenciales.');
                return;
            }
            if (scanProjects.some(project => !project.demo) && !config.token) {
                showToast('Configura un token de GitLab para analizar repositorios remotos.');
                openConfigModal('connection');
                return;
            }
            toggleAnalysisProjectSelector('secrets', false);
            isScanningCopies = true; userForcedSearchView = false;
            let totalFindings = 0, failedFiles = 0;

            try {
                for (let i = 0; i < scanProjects.length; i++) {
                    const proj = scanProjects[i];
                    const branch = encodeURIComponent(proj.default_branch || 'main');
                    updateTopCenterScanBar(i, scanProjects.length, `Buscando secretos en ${proj.name}...`);

                    // Asegurar índice de archivos del proyecto
                    let entry = getProjectCacheEntry(proj);
                    if (!entry.quickIndex || entry.quickIndex.length === 0) {
                        const fullTree = await fetchDeepRepositoryTree(proj.id, proj.default_branch || 'main');
                        recursiveTreeCache[proj.id] = fullTree;
                        const scanned = scanTreeMetrics(fullTree);
                        entry = { projectName: proj.name, updatedAt: new Date().toISOString(), binaryCount: scanned.binaryCount, files: scanned.copies, quickIndex: scanned.quickIndex, secrets: [] };
                    }

                    const candidateFiles = (entry.quickIndex || []).filter(item => item.t === 'f' && SECRET_SCAN_EXT_REGEX.test(item.p));
                    const projectSecrets = [];

                    for (let fIdx = 0; fIdx < candidateFiles.length; fIdx++) {
                        const filePath = candidateFiles[fIdx].p;
                        if (fIdx % 5 === 0) {
                            updateTopCenterScanBar(i, scanProjects.length, `${proj.name} (${fIdx + 1}/${candidateFiles.length} arch.)`);
                        }
                        try {
                            const rawText = proj.demo
                                ? proj.demoFiles?.[filePath] || ''
                                : await gitlabFetch(`/projects/${proj.id}/repository/files/${encodeURIComponent(filePath)}/raw?ref=${branch}`, true);
                            const hits = scanContentForHardcodedSecrets(rawText, filePath);
                            projectSecrets.push(...hits);
                        } catch (error) {
                            failedFiles++;
                            console.error(`No se pudo leer ${proj.name}/${filePath}:`, error);
                        }
                    }

                    entry.secrets = projectSecrets;
                    totalFindings += projectSecrets.length;
                    copiesCacheByProject[proj.id] = entry;
                    saveToLocalStorage();
                    renderAllViews();
                }

                updateTopCenterScanBar(scanProjects.length, scanProjects.length, `Escaneo finalizado (${totalFindings} hallazgos)`);
                if (copiesCacheFileHandle) await writeCopiesCacheToHandle();
                showToast(failedFiles
                    ? `Escaneo: ${totalFindings} hallazgo(s), ${failedFiles} archivo(s) con error. Revisa la consola.`
                    : `Escaneo de credenciales completado: ${totalFindings} hallazgo(s).`);
            } finally {
                hideTopCenterScanBar();
            }
        }
