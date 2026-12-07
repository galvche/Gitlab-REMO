// =========================================================================
        // 9. INSPECTOR DE PROYECTO Y EXPLORADOR
        // =========================================================================
        function setProjectLoading(visible, projectName = '') {
            const screen = document.getElementById('projectLoadingScreen');
            const name = document.getElementById('projectLoadingName');
            if (!screen) return;
            if (visible) {
                screen.parentElement.scrollTop = 0;
                name.textContent = `Abriendo ${projectName}`;
                screen.setAttribute('aria-hidden', 'false');
                screen.classList.remove('is-visible', 'is-leaving');
                requestAnimationFrame(() => screen.classList.add('is-visible'));
            } else {
                const selection = projectSelectionSequence;
                screen.classList.add('is-leaving');
                setTimeout(() => {
                    if (selection !== projectSelectionSequence) return;
                    screen.classList.remove('is-visible', 'is-leaving');
                    screen.setAttribute('aria-hidden', 'true');
                }, 400);
            }
        }

        async function selectProject(id, initialFolderPath = '') {
            const proj = projectsData.find(p => p.id === id);
            if (!proj) return;
                    const selection = ++projectSelectionSequence;
                    const loadingStartedAt = Date.now();
                    showView('detail');
                    selectedProjectId = id;
                    renderSidebarRepos();
                    setProjectLoading(true, proj.name);

            const cloneButton = document.getElementById('cloneProjectButton');
            cloneButton.disabled = Boolean(proj.demo);
            cloneButton.title = proj.demo ? 'Los proyectos de demostración no tienen un remoto Git.' : 'Clonar este repositorio con Git';
            cloneButton.classList.toggle('opacity-50', Boolean(proj.demo));

            const { env } = parseAppAndEnv(proj);
            const envColors = { prod: 'bg-gl-green/15 text-gl-green border-gl-green/40', val: 'bg-gl-blue/15 text-gl-blue border-gl-blue/40', legacy: 'bg-zinc-500/15 text-zinc-300 border-zinc-500/35', other: 'bg-gl-elevated text-gl-text border-white/10' };

            document.getElementById('pageBreadcrumb').textContent = `${proj.name_with_namespace} (#${proj.id})`;
            document.getElementById('inspAvatar').innerHTML = renderAvatarMarkup(proj, 'w-12 h-12 text-lg');
            document.getElementById('inspNamespace').textContent = proj.name_with_namespace.replace(proj.name, '');
            document.getElementById('inspName').textContent = proj.name;

            const envBadge = document.getElementById('inspEnvBadge');
            envBadge.textContent = env.toUpperCase();
            envBadge.className = `text-[10px] font-semibold uppercase px-2 py-0.5 rounded border ${envColors[env]}`;

            document.getElementById('inspIdBadge').textContent = `ID: ${proj.id}`;
            document.getElementById('inspBranchBadge').innerHTML = `<i data-lucide="git-branch" class="w-3 h-3 text-gl-orange"></i><span>${escapeHtml(proj.default_branch || 'main')}</span>`;
            document.getElementById('inspSizeBadge').innerHTML = `<i data-lucide="hard-drive" class="w-3 h-3"></i><span>${proj.statistics?.repository_size ? formatBytes(proj.statistics.repository_size) : 'N/D'}</span>`;
            document.getElementById('inspPipelineBadge').innerHTML = renderPipelinePill(proj._latestPipeline);
            document.getElementById('inspDescription').textContent = proj.description || 'Repositorio de copia de seguridad';
            document.getElementById('inspExternalLink').href = proj.demo ? 'https://gitlab.com' : (proj.web_url || 'https://gitlab.com');

            document.getElementById('fileSearchInput').value = '';
            document.getElementById('clearFileSearchBtn').classList.add('hidden');
            document.getElementById('fileSearchStatusBar').classList.add('hidden');

            lucide.createIcons();
            updateTabIndicator(currentTab);

            currentPath = initialFolderPath;
            try {
                await Promise.all([loadReadmeAndDocs(proj), loadCommitsHistory(proj), loadFileTree(proj, initialFolderPath), loadProjectCopiesTab(proj), loadTagsList(proj)]);
                if (selection === projectSelectionSequence) updateTabIndicator(currentTab);
            } finally {
                if (selection === projectSelectionSequence) {
                    const minimumDisplayMs = 5500;
                    const waitMs = Math.max(0, minimumDisplayMs - (Date.now() - loadingStartedAt));
                    if (waitMs) await new Promise(resolve => setTimeout(resolve, waitMs));
                    if (selection === projectSelectionSequence) setProjectLoading(false);
                }
            }
        }

        function loadProjectCopiesTab(proj) {
            const copies = getProjectCacheEntry(proj).files || [];
            document.getElementById('badgeCopiesCount').textContent = copies.length;
            currentCopiesAuditRows = copies.map(file => ({ proj, file }));
            document.getElementById('projectCopiesList').innerHTML = copies.length === 0
                ? `<div class="bg-gl-bg border border-white/[0.06] rounded-lg p-6 text-center text-xs text-gl-muted">No se han detectado archivos copia en este proyecto.</div>`
                : copies.map((c, idx) => `<div class="bg-gl-bg border border-white/[0.06] rounded-lg p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div class="min-w-0 space-y-1">
                        <div class="flex flex-wrap items-center gap-2">
                            <span class="font-mono text-xs font-bold text-gl-orange">${escapeHtml(c.path)}</span>
                            <span class="text-[10px] px-2 py-0.5 rounded bg-gl-orange/15 text-gl-orange border border-gl-orange/30">${escapeHtml(c.reason)}</span>
                        </div>
                        ${c.originalPath ? `<p class="text-xs text-gl-muted font-mono">Original: <span class="text-gl-green">${escapeHtml(c.originalPath)}</span></p>` : ''}
                    </div>
                    <div class="flex items-center gap-2 shrink-0">
                        ${c.originalPath ? `<button type="button" onclick="openCompareModalByIdx(${idx})" class="px-2.5 py-1 rounded bg-gl-orange/15 hover:bg-gl-orange/25 border border-gl-orange/40 text-xs text-gl-orange font-medium">Comparar</button>` : ''}
                        <button type="button" onclick="inspectCopyByIdx(${idx})" class="px-2.5 py-1 rounded bg-gl-elevated border border-white/10 text-xs text-white">Ver código</button>
                    </div>
                </div>`).join('');
        }

        function updateTabIndicator(tabName) {
            const btn = document.getElementById(`tab-${tabName}`), ind = document.getElementById('tabIndicator');
            if (btn && ind) { ind.style.width = `${btn.offsetWidth}px`; ind.style.transform = `translateX(${btn.offsetLeft}px)`; }
        }

        function switchTab(tabName) {
            const tabChanged = currentTab !== tabName;
            currentTab = tabName;
            document.querySelectorAll('.tab-btn').forEach(b => { b.classList.remove('text-white'); b.classList.add('text-gl-muted'); });
            const active = document.getElementById(`tab-${tabName}`);
            active.classList.remove('text-gl-muted'); active.classList.add('text-white');
            updateTabIndicator(tabName);
            document.querySelectorAll('.tab-view').forEach(v => v.classList.add('hidden'));
            const view = document.getElementById(`view-${tabName}`);
            view.classList.remove('hidden');
            if (tabChanged) animateInterfaceEntry(view);
        }

        function toggleRecursiveSearchMode() {
            isRecursiveSearch = !isRecursiveSearch;
            document.getElementById('recursiveModeLabel').textContent = isRecursiveSearch ? 'Todo el repo' : 'Carpeta actual';
            handleFileSearchInput();
        }

        function clearFileSearch() {
            document.getElementById('fileSearchInput').value = '';
            document.getElementById('clearFileSearchBtn').classList.add('hidden');
            document.getElementById('fileSearchStatusBar').classList.add('hidden');
            const proj = projectsData.find(p => p.id === selectedProjectId);
            if (proj) renderFileTableRows(proj, currentFolderItems, currentPath, false);
        }

        let searchDeb = null;
        function handleFileSearchInput() {
            const q = document.getElementById('fileSearchInput').value.trim();
            document.getElementById('clearFileSearchBtn').classList.toggle('hidden', !q);
            if (!q) { clearFileSearch(); return; }
            clearTimeout(searchDeb);
            searchDeb = setTimeout(() => executeFileSearch(q), 200);
        }

        async function executeFileSearch(rawQuery) {
            const proj = projectsData.find(p => p.id === selectedProjectId);
            if (!proj) return;
            closeFileViewer();
            const q = rawQuery.toLowerCase();
            const bar = document.getElementById('fileSearchStatusBar'), txt = document.getElementById('fileSearchStatusText');
            bar.classList.remove('hidden');

            if (!isRecursiveSearch) {
                const matches = currentFolderItems.filter(i => i.name.toLowerCase().includes(q));
                txt.textContent = `${matches.length} coincidencia(s) en la carpeta actual`;
                renderFileTableRows(proj, matches, currentPath, false);
                return;
            }
            txt.textContent = 'Buscando en todo el repositorio...';
            let fullTree = recursiveTreeCache[proj.id];
            if (!fullTree) {
                fullTree = proj.demo ? getDemoTree(proj, '', true) : await fetchDeepRepositoryTree(proj.id, proj.default_branch || 'main');
                recursiveTreeCache[proj.id] = fullTree;
            }
            const matches = fullTree.filter(i => i.path.toLowerCase().includes(q));
            txt.innerHTML = `Encontrados <strong class="text-white">${matches.length}</strong> resultado(s) para "<span class="font-mono text-gl-orange">${escapeHtml(rawQuery)}</span>"`;
            renderFileTableRows(proj, matches, '', true);
        }

        async function loadFileTree(proj, path) {
            currentPath = path; closeFileViewer(); renderBreadcrumbs(proj, path);
            const tbody = document.getElementById('fileTreeBody');
            tbody.innerHTML = '<tr><td colspan="3" class="py-6 text-center text-xs text-gl-muted">Cargando directorio...</td></tr>';
            try {
                let items;
                if (proj.demo) {
                    items = getDemoTree(proj, path);
                } else {
                    const branch = encodeURIComponent(proj.default_branch || 'main');
                    items = await gitlabFetch(`/projects/${proj.id}/repository/tree?ref=${branch}&per_page=100${path ? `&path=${encodeURIComponent(path)}` : ''}`);
                }
                items.sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : a.type === 'tree' ? -1 : 1));
                currentFolderItems = items;
                renderFileTableRows(proj, items, path, false);
            } catch (err) { tbody.innerHTML = `<tr><td colspan="3" class="py-4 px-4 text-xs text-gl-red">${escapeHtml(err.message)}</td></tr>`; }
        }

        function renderFileTableRows(proj, items, path, isSearch) {
            const tbody = document.getElementById('fileTreeBody');
            tbody.innerHTML = '';
            if (!isSearch && path) {
                const parent = path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : '';
                const tr = document.createElement('tr');
                tr.className = 'hover:bg-white/[0.04] cursor-pointer';
                tr.onclick = () => loadFileTree(proj, parent);
                tr.innerHTML = `<td class="py-2.5 px-4 font-mono text-xs text-gl-blue flex items-center gap-2"><i data-lucide="corner-left-up" class="w-4 h-4"></i><span>.. (Subir nivel)</span></td><td class="hidden sm:table-cell"></td><td></td>`;
                tbody.appendChild(tr);
            }
            if (items.length === 0) {
                tbody.innerHTML += `<tr><td colspan="3" class="py-6 text-center text-xs text-gl-muted">${isSearch ? 'Sin coincidencias.' : 'Carpeta vacía.'}</td></tr>`;
                lucide.createIcons(); return;
            }
            items.forEach(item => {
                const isFolder = item.type === 'tree', copyMatch = detectCopyFileReason(item), isBin = !isFolder && BINARY_HEAVY_EXT_REGEX.test(item.name);
                const tr = document.createElement('tr');
                tr.className = 'hover:bg-white/[0.04] cursor-pointer transition';
                tr.onclick = () => isFolder ? (clearFileSearch(), loadFileTree(proj, item.path)) : openFileViewer(proj, item.path);
                tr.innerHTML = `<td class="py-2.5 px-4 font-mono text-xs text-white flex items-center gap-2.5">
                    <i data-lucide="${isFolder ? 'folder' : isBin ? 'package' : 'file-text'}" class="w-4 h-4 shrink-0 ${isFolder ? 'text-gl-blue fill-gl-blue/20' : copyMatch ? 'text-gl-orange' : isBin ? 'text-gl-amber' : 'text-gl-muted'}"></i>
                    <span class="truncate">${escapeHtml(isSearch ? item.path : item.name)}</span>
                    ${copyMatch ? `<span class="text-[10px] font-sans px-1.5 py-0.2 rounded bg-gl-orange/15 text-gl-orange border border-gl-orange/30 shrink-0">${escapeHtml(copyMatch.reason)}</span>` : ''}
                    ${isBin ? `<span class="text-[10px] font-sans px-1.5 py-0.2 rounded bg-gl-amber/15 text-gl-amber border border-gl-amber/30 shrink-0">Binario</span>` : ''}
                </td>
                <td class="py-2.5 px-4 text-xs text-gl-muted hidden sm:table-cell">${isFolder ? 'Carpeta' : 'Archivo'}</td>
                <td class="py-2.5 px-4 text-right text-xs text-gl-muted">${isFolder ? 'Abrir →' : 'Ver código'}</td>`;
                tbody.appendChild(tr);
            });
            lucide.createIcons();
        }

        function renderBreadcrumbs(proj, path) {
            const c = document.getElementById('fileBreadcrumbs');
            c.innerHTML = '';
            const root = document.createElement('button');
            root.className = 'text-gl-blue hover:underline font-semibold'; root.textContent = proj.name;
            root.onclick = () => { clearFileSearch(); loadFileTree(proj, ''); };
            c.appendChild(root);
            if (!path) return;
            let acc = '';
            path.split('/').forEach((part, idx, arr) => {
                acc = acc ? `${acc}/${part}` : part;
                const t = acc;
                c.insertAdjacentHTML('beforeend', '<span class="text-gl-muted mx-1">/</span>');
                const b = document.createElement('button');
                b.className = idx === arr.length - 1 ? 'text-white font-semibold' : 'text-gl-blue hover:underline';
                b.textContent = part; b.onclick = () => { clearFileSearch(); loadFileTree(proj, t); };
                c.appendChild(b);
            });
        }

        async function fetchProjectFileContent(proj, filePath) {
            if (proj.demo) {
                const content = proj.demoFiles?.[filePath];
                if (typeof content !== 'string') throw new Error('No se encontró el archivo de demostración.');
                return content;
            }
            const branch = encodeURIComponent(proj.default_branch || 'main');
            return gitlabFetch(`/projects/${proj.id}/repository/files/${encodeURIComponent(filePath)}/raw?ref=${branch}`, true);
        }

        async function openFileViewer(proj, filePath) {
            if (!proj) return;
            document.getElementById('viewerFileName').textContent = filePath;
            document.getElementById('fileTreeContainer').classList.add('hidden');
            const viewer = document.getElementById('fileViewerContainer');
            viewer.classList.remove('hidden');
            animateInterfaceEntry(viewer);
            const codeEl = document.getElementById('viewerFileContent');
            codeEl.textContent = 'Cargando...';
            try {
                const content = await fetchProjectFileContent(proj, filePath);
                currentViewerText = content; codeEl.textContent = content;
            } catch (err) { codeEl.textContent = `Error: ${err.message}`; }
        }

        function closeFileViewer() {
            document.getElementById('fileViewerContainer').classList.add('hidden');
            const tree = document.getElementById('fileTreeContainer');
            tree.classList.remove('hidden');
            animateInterfaceEntry(tree);
        }

        function copyFileContent() { if (currentViewerText) navigator.clipboard?.writeText(currentViewerText).then(() => showToast('Copiado')); }

        async function loadReadmeAndDocs(proj) {
            const container = document.getElementById('readmeContainer'), bar = document.getElementById('docsSelectorBar'), btns = document.getElementById('docsButtons');
            bar.classList.add('hidden'); btns.innerHTML = '';
            const branch = encodeURIComponent(proj.default_branch || 'main');
            let md = proj.readme || '';
            if (!md) {
                try {
                    md = proj.demo
                        ? (proj.demoFiles?.['README.md'] || '')
                        : await gitlabFetch(`/projects/${proj.id}/repository/files/README.md/raw?ref=${branch}`, true);
                }
                catch (e) { md = `> Sin archivo \`README.md\` en **${proj.default_branch || 'main'}**.`; }
            }
            container.innerHTML = enhanceMarkdownHtml(md);
            if (proj.demo) {
                const docs = Object.keys(proj.demoFiles || {}).filter(path => path.startsWith('docs/') && path.toLowerCase().endsWith('.md'));
                if (docs.length) {
                    bar.classList.remove('hidden');
                    docs.forEach(path => {
                        const button = document.createElement('button');
                        button.className = 'px-2.5 py-1 rounded text-xs font-mono border bg-gl-bg text-gl-text border-white/10';
                        button.textContent = path;
                        button.onclick = () => { container.innerHTML = enhanceMarkdownHtml(proj.demoFiles[path]); };
                        btns.appendChild(button);
                    });
                }
                return;
            }
            try {
                const docsTree = await gitlabFetch(`/projects/${proj.id}/repository/tree?path=docs&ref=${branch}`);
                const mdFiles = docsTree.filter(i => i.type === 'blob' && i.name.toLowerCase().endsWith('.md'));
                if (mdFiles.length > 0) {
                    bar.classList.remove('hidden');
                    [{ name: 'README.md', path: 'README.md' }, ...mdFiles].forEach((doc, idx) => {
                        const b = document.createElement('button');
                        b.className = `px-2.5 py-1 rounded text-xs font-mono border ${idx === 0 ? 'bg-gl-orange text-white border-gl-orange' : 'bg-gl-bg text-gl-text border-white/10'}`;
                        b.textContent = doc.path;
                        b.onclick = async () => {
                            const rawMd = await gitlabFetch(`/projects/${proj.id}/repository/files/${encodeURIComponent(doc.path)}/raw?ref=${branch}`, true);
                            container.innerHTML = enhanceMarkdownHtml(rawMd);
                        };
                        btns.appendChild(b);
                    });
                }
            } catch (e) { }
        }

        async function loadCommitsHistory(proj) {
            const commits = proj._commits || [];
            document.getElementById('badgeCommitsCount').textContent = commits.length;
            document.getElementById('commitsList').innerHTML = commits.length === 0
                ? '<p class="text-xs text-gl-muted py-4">Sin commits registrados.</p>'
                : commits.map(c => {
                    const crit = c._criticalFiles || [];
                    return `<div class="bg-gl-bg/85 border border-white/[0.06] rounded-lg p-3.5 space-y-2">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <p class="text-sm font-semibold text-white">${escapeHtml(c.title)}</p>
                                <p class="text-xs text-gl-muted">${escapeHtml(c.author_name)} · ${timeAgo(new Date(c.created_at))}</p>
                                ${crit.length > 0 ? `<span class="inline-block mt-1 text-[10px] font-mono px-2 py-0.5 rounded bg-gl-amber/15 text-gl-amber border border-gl-amber/35">Modificó config crítica: ${escapeHtml(crit.join(', '))}</span>` : ''}
                            </div>
                            <div class="flex items-center gap-2">
                                <span class="px-2 py-0.5 rounded bg-gl-elevated text-xs font-mono text-gl-muted">${escapeHtml(c.short_id)}</span>
                                <button onclick="toggleCommitDiff('${proj.id}', '${c.id}')" class="px-2.5 py-1 rounded bg-gl-elevated hover:bg-gl-hover text-xs text-gl-text">Ver cambios</button>
                            </div>
                        </div>
                        <div id="diff-${c.id}" class="diff-drawer"><div id="diff-inner-${c.id}" class="diff-drawer-inner space-y-2"></div></div>
                    </div>`;
                }).join('');
        }

        async function toggleCommitDiff(projectId, sha) {
            const drawer = document.getElementById(`diff-${sha}`), inner = document.getElementById(`diff-inner-${sha}`);
            if (drawer.classList.contains('open')) { drawer.classList.remove('open'); return; }
            drawer.classList.add('open');
            inner.innerHTML = '<div class="pt-2 text-xs text-gl-muted">Cargando diff...</div>';
            try {
                const diffs = await gitlabFetch(`/projects/${projectId}/repository/commits/${sha}/diff`);
                inner.innerHTML = diffs.length === 0 ? '<p class="text-xs text-gl-muted pt-2">Sin cambios de texto.</p>'
                    : diffs.map(d => `<div class="mt-2 border border-white/[0.07] rounded bg-gl-surface"><div class="px-3 py-1 bg-gl-base text-xs font-mono">${escapeHtml(d.new_path)}</div><pre class="p-2 text-[11px] font-mono overflow-x-auto">${escapeHtml(d.diff || '')}</pre></div>`).join('');
            } catch (err) { inner.innerHTML = `<p class="text-xs text-gl-red pt-2">${escapeHtml(err.message)}</p>`; }
        }

        async function loadTagsList(proj) {
            if (proj.demo) {
                document.getElementById('tagsList').innerHTML = '<p class="col-span-full text-xs text-gl-muted py-4">Sin etiquetas (Tags) creadas.</p>';
                return;
            }
            try {
                const tags = await gitlabFetch(`/projects/${proj.id}/repository/tags?per_page=30`);
                document.getElementById('badgeTagsCount').textContent = tags.length;
                document.getElementById('tagsList').innerHTML = tags.length === 0
                    ? '<p class="col-span-full text-xs text-gl-muted py-4">Sin etiquetas (Tags) creadas.</p>'
                    : tags.map(t => `<div class="bg-gl-bg border border-white/[0.06] rounded-lg p-3.5 flex items-center justify-between"><div><div class="font-mono text-xs font-bold text-white">${escapeHtml(t.name)}</div><div class="text-xs text-gl-muted">${escapeHtml(t.message || 'Sin notas')}</div></div><button data-project-id="${proj.id}" data-ref="${escapeHtml(t.name)}" onclick="cloneProjectWithGit(Number(this.dataset.projectId), this.dataset.ref)" class="px-2.5 py-1 rounded bg-gl-elevated text-xs text-white">Clonar tag</button></div>`).join('');
            } catch (e) { }
        }
