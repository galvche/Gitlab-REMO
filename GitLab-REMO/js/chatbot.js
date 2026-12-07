// =========================================================================
        // 6. CHATBOT CON ÍNDICE CACHÉ INSTANTÁNEO + BARRA DE PORCENTAJE EN VIVO
        // =========================================================================
        let helpBotConversationVersion = 0;
        let helpBotSearchSequence = 0;
        const helpBotSearchResults = new Map();

        function normalizeSearchText(value) {
            return String(value || '')
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .toLowerCase()
                .replace(/[_./\\-]+/g, ' ')
                .replace(/[^a-z0-9\s]/g, ' ')
                .replace(/\s+/g, ' ')
                .trim();
        }

        let globalSearchDebounceTimer = null;
        let globalSearchSequence = 0;
        let globalSearchResultsCache = [];
        let globalSearchAbortController = null;
        const globalSearchCache = new Map();

        async function searchRepositoryCatalog(rawQuery, onProgress = () => {}, signal = undefined, projectScope = null) {
            const query = normalizeSearchText(rawQuery);
            if (!query) return { matches: [], total: 0, errors: [] };
            const terms = query.split(' ').filter(term => term.length > 1);
            const requiredTerms = Math.max(1, Math.ceil(terms.length * 0.6));
            const matchesByKey = new Map();
            const errors = [];
            const scoreText = value => {
                const normalized = normalizeSearchText(value);
                if (normalized.includes(query)) return Math.max(1, terms.length);
                const count = terms.filter(term => normalized.includes(term)).length;
                return count >= requiredTerms ? count : 0;
            };
            const addMatch = (type, project, path, label, score, source = 'ruta') => {
                const key = `${project.id}:${path || 'repository'}`;
                const previous = matchesByKey.get(key);
                if (!previous || score > previous.score || (source === 'código' && previous.source !== 'código')) {
                    matchesByKey.set(key, { type, proj: project, path, label, score, source });
                }
            };

            projectsData.filter(project => !projectScope || String(project.id) === String(projectScope.id)).forEach(project => {
                const repoScore = String(project.id) === query ? Math.max(1, terms.length) : scoreText(project.name);
                if (repoScore) addMatch('repo', project, '', `${project.name} (#${project.id})`, repoScore);

                const indexed = new Map();
                (getProjectCacheEntry(project).quickIndex || []).forEach(item => indexed.set(item.p, item.t));
                (recursiveTreeCache[project.id] || []).forEach(item => indexed.set(item.path, item.type === 'tree' ? 'd' : 'f'));
                (getProjectCacheEntry(project).files || []).forEach(item => indexed.set(item.path, 'f'));
                indexed.forEach((type, path) => {
                    const score = scoreText(path);
                    if (score) addMatch(type === 'd' ? 'folder' : 'file', project, path, path, score);
                });

                if (project.demo) {
                    Object.entries(project.demoFiles || {}).forEach(([path, content]) => {
                        const pathScore = scoreText(path);
                        const contentScore = scoreText(content);
                        if (pathScore || contentScore) {
                            addMatch('file', project, path, path, Math.max(pathScore, contentScore), contentScore ? 'código' : 'ruta');
                        }
                    });
                }
            });

            const remoteProjects = projectsData.filter(project => !project.demo && config.token && (!projectScope || String(project.id) === String(projectScope.id)));
            let cursor = 0, completed = 0;
            const searchWorker = async () => {
                while (cursor < remoteProjects.length) {
                    const project = remoteProjects[cursor++];
                    try {
                        const results = await gitlabFetch(`/projects/${project.id}/search?scope=blobs&search=${encodeURIComponent(rawQuery)}`, false, signal);
                        if (!Array.isArray(results)) throw new Error('GitLab devolvió una respuesta de búsqueda no válida.');
                        results.forEach(result => {
                            const path = result.path || result.filename;
                            if (!path) return;
                            const line = Number(result.startline);
                            addMatch('file', project, path, `${path}${Number.isFinite(line) && line > 0 ? ` · línea ${line}` : ''}`, terms.length + 1, 'código');
                            const parts = path.split('/');
                            for (let index = 1; index < parts.length; index++) {
                                const folderPath = parts.slice(0, index).join('/');
                                const folderScore = scoreText(folderPath);
                                if (folderScore) addMatch('folder', project, folderPath, folderPath, folderScore);
                            }
                        });
                    } catch (error) {
                        errors.push({ project: project.name, message: error.message });
                    }
                    completed++;
                    onProgress(completed, remoteProjects.length, project.name);
                }
            };
            await Promise.all(Array.from({ length: Math.min(3, remoteProjects.length) }, () => searchWorker()));

            const sorted = Array.from(matchesByKey.values()).sort((a, b) => b.score - a.score || a.label.localeCompare(b.label));
            return { matches: sorted.slice(0, 20), total: sorted.length, errors };
        }

        function hideGlobalSearchResults() {
            document.getElementById('globalSearchResults')?.classList.add('hidden');
        }

        function renderGlobalSearchResults(rawQuery, result, statusText = '') {
            const panel = document.getElementById('globalSearchResults');
            if (!panel) return;
            globalSearchResultsCache = result.matches;
            const typeLabel = match => match.source === 'código' ? 'CÓDIGO' : match.type === 'repo' ? 'REPOSITORIO' : match.type === 'folder' ? 'CARPETA' : 'ARCHIVO';
            const rows = result.matches.map((match, index) => {
                const icon = match.type === 'repo' ? 'folder-git-2' : match.type === 'folder' ? 'folder' : 'file-code';
                return `<button type="button" onclick="jumpFromGlobalSearch(${index})" class="global-search-result w-full text-left px-3 py-2 border-b border-white/[0.05] flex items-center gap-2.5">
                    <i data-lucide="${icon}" class="w-4 h-4 text-gl-orange shrink-0"></i>
                    <span class="min-w-0 flex-1"><span class="block text-xs text-white font-mono truncate">${escapeHtml(match.label)}</span><span class="block text-[10px] text-gl-muted truncate">${escapeHtml(match.proj.name)} · ${typeLabel(match)}</span></span>
                    <span class="text-gl-orange text-xs">→</span>
                </button>`;
            }).join('');
            const errors = result.errors.length
                ? `<div class="px-3 py-2 text-[10px] text-gl-amber border-t border-white/[0.05]">Búsqueda de código no disponible en ${result.errors.length} repositorio(s): ${escapeHtml(result.errors.slice(0, 2).map(error => `${error.project} (${error.message})`).join(', '))}${result.errors.length > 2 ? '…' : ''}</div>`
                : '';
            panel.innerHTML = `<div class="px-3 py-2 bg-black/20 text-[10px] uppercase tracking-wide text-gl-muted flex justify-between gap-2"><span>${statusText || `${result.total} coincidencia(s) para “${escapeHtml(rawQuery)}”`}</span><button type="button" onclick="hideGlobalSearchResults()" aria-label="Cerrar resultados" class="text-gl-muted hover:text-white">✕</button></div>
                ${rows || `<div class="px-3 py-4 text-xs text-gl-muted">${statusText || 'No se encontraron coincidencias.'}</div>`}${errors}`;
            panel.classList.remove('hidden');
            lucide.createIcons();
        }

        function scheduleGlobalSearch(rawQuery) {
            clearTimeout(globalSearchDebounceTimer);
            globalSearchAbortController?.abort();
            globalSearchAbortController = null;
            const sequence = ++globalSearchSequence;
            const query = String(rawQuery || '').trim();
            const panel = document.getElementById('globalSearchResults');
            if (query.length < 2) {
                hideGlobalSearchResults();
                globalSearchResultsCache = [];
                return;
            }
            const cached = globalSearchCache.get(normalizeSearchText(query));
            if (cached && Date.now() - cached.timestamp < 30000) {
                renderGlobalSearchResults(query, cached.result);
                return;
            }
            renderGlobalSearchResults(query, { matches: [], total: 0, errors: [] }, 'Buscando nombres, rutas y contenido…');
            globalSearchDebounceTimer = setTimeout(async () => {
                const controller = new AbortController();
                globalSearchAbortController = controller;
                try {
                    const result = await searchRepositoryCatalog(query, () => {}, controller.signal);
                    if (sequence !== globalSearchSequence) return;
                    globalSearchCache.set(normalizeSearchText(query), { timestamp: Date.now(), result });
                    if (globalSearchCache.size > 30) globalSearchCache.delete(globalSearchCache.keys().next().value);
                    renderGlobalSearchResults(query, result);
                } catch (error) {
                    if (sequence !== globalSearchSequence) return;
                    renderGlobalSearchResults(query, { matches: [], total: 0, errors: [] }, `No se pudo completar la búsqueda: ${error.message}`);
                }
            }, 500);
        }

        async function openRepositorySearchResult(match) {
            if (!match) return;
            if (match.type === 'repo') {
                await selectProject(match.proj.id);
            } else if (match.type === 'folder') {
                currentTab = 'files';
                await selectProject(match.proj.id, match.path);
                switchTab('files');
            } else {
                await inspectCopyFile(match.proj.id, match.path);
            }
        }

        async function jumpFromGlobalSearch(index) {
            const match = globalSearchResultsCache[index];
            hideGlobalSearchResults();
            await openRepositorySearchResult(match);
        }

        function isGitLabDocsQuestion(query) {
            return /\b(gitlab|runner|runners|pipeline|pipelines|merge request|merge requests|issues|incidencias|ci cd|deploy|deployment|variables|permisos|permissions|webhook|registry|kubernetes|read api|api v4|branch|branches|ramas)\b/.test(query);
        }

        function toggleHelpBot(forceOpen = null) {
            const panel = document.getElementById('helpBotPanel');
            const button = document.getElementById('helpBotLauncherButton');
            const isOpen = panel.classList.contains('panel-open');
            const shouldOpen = forceOpen !== null ? forceOpen : !isOpen;
            if (!shouldOpen && panel.contains(document.activeElement)) button?.focus({ preventScroll: true });
            panel.classList.toggle('panel-open', shouldOpen);
            panel.classList.toggle('panel-closed', !shouldOpen);
            panel.setAttribute('aria-hidden', String(!shouldOpen));
            button?.setAttribute('aria-expanded', String(shouldOpen));
            if (!shouldOpen) closeHelpBotTopics();
            if (shouldOpen) setTimeout(() => document.getElementById('helpBotInput')?.focus(), 120);
        }

        function toggleHelpBotTopics(forceOpen = null) {
            const menu = document.getElementById('helpBotTopicsMenu');
            const button = document.getElementById('helpBotTopicsToggle');
            if (!menu || !button) return;
            const shouldOpen = forceOpen !== null ? forceOpen : menu.classList.contains('panel-closed');
            menu.classList.toggle('panel-open', shouldOpen);
            menu.classList.toggle('panel-closed', !shouldOpen);
            button.setAttribute('aria-expanded', String(shouldOpen));
        }

        function closeHelpBotTopics() {
            toggleHelpBotTopics(false);
        }

        function selectHelpBotTopic(topic) {
            closeHelpBotTopics();
            helpBotConversationVersion++;
            askHelpBotTopic(topic);
        }

        function selectHelpBotPrompt(prompt) {
            closeHelpBotTopics();
            askHelpBotPrompt(prompt);
        }

        function renderHelpBotWelcome() {
            helpBotConversationVersion++;
            helpBotSearchResults.clear();
            const box = document.getElementById('helpBotMessages');
            box.innerHTML = `
                <div class="flex items-start gap-2">
                    <div class="w-6 h-6 rounded-full bg-gl-elevated border border-white/10 flex items-center justify-center shrink-0 mt-0.5 text-[10px] font-bold text-gl-orange">GL</div>
                    <div class="w-fit max-w-[85%] bg-gl-bg border border-white/[0.07] rounded-2xl rounded-tl-sm px-3 py-2 text-gl-text leading-relaxed shadow-xs">
                        Hola, soy la guía de REMO. Puedo orientarte por el panel, resumir lo que muestran tus repositorios y ayudarte a encontrar archivos o código. Para dudas generales de GitLab, te enlazo su documentación.
                    </div>
                </div>
                <div id="helpBotWelcome" class="rounded-xl border border-white/[0.07] bg-gl-bg/70 p-3 space-y-2">
                    <div class="text-[10px] font-semibold uppercase tracking-wide text-gl-muted">¿Por dónde empezamos?</div>
                    <div class="grid grid-cols-2 gap-2">
                        <button onclick="selectHelpBotTopic('que_hace')" class="help-bot-prompt">¿Qué puedes hacer?</button>
                        <button onclick="selectHelpBotTopic('salud')" class="help-bot-prompt">¿Qué significa la salud?</button>
                        <button onclick="selectHelpBotTopic('resumen')" class="help-bot-prompt">Resumen de mis repos</button>
                        <button onclick="selectHelpBotTopic('copias')" class="help-bot-prompt">Revisar archivos copia</button>
                        <button onclick="selectHelpBotTopic('secretos')" class="help-bot-prompt">Detector de secretos</button>
                        <button onclick="selectHelpBotPrompt('¿Cómo configuro un pipeline CI/CD en GitLab?')" class="help-bot-prompt">GitLab CI/CD</button>
                    </div>
                </div>`;
            lucide.createIcons();
        }

        function closeHelpBot() {
            closeHelpBotTopics();
            document.getElementById('helpBotInput').value = '';
            renderHelpBotWelcome();
            toggleHelpBot(false);
        }

        function appendUserBubble(text) {
            const box = document.getElementById('helpBotMessages');
            box.querySelector('#helpBotWelcome')?.remove();
            const userInit = (currentUser?.name || currentUser?.username || 'TÚ').substring(0, 2).toUpperCase();
            const wrap = document.createElement('div');
            wrap.className = 'flex items-end justify-end gap-2';
            wrap.innerHTML = `<div class="w-fit max-w-[82%] bg-gl-orange/20 border border-gl-orange/35 text-white rounded-2xl rounded-br-sm px-3.5 py-2 leading-relaxed shadow-xs">${escapeHtml(text)}</div>
                <div class="w-6 h-6 rounded-full bg-gl-orange/30 border border-gl-orange/40 text-[9px] font-bold text-white flex items-center justify-center shrink-0">${escapeHtml(userInit)}</div>`;
            box.appendChild(wrap);
            box.scrollTop = box.scrollHeight;
        }

        function createBotProgressBubble() {
            const box = document.getElementById('helpBotMessages');
            const wrap = document.createElement('div');
            wrap.className = 'flex items-start gap-2';
            wrap.setAttribute('role', 'status');
            wrap.setAttribute('aria-live', 'polite');
            wrap.innerHTML = `
                <div class="w-6 h-6 rounded-full bg-gl-elevated border border-white/10 flex items-center justify-center shrink-0 mt-0.5 text-[10px] font-bold text-gl-orange">GL</div>
                <div class="w-full max-w-[85%] bg-gl-bg border border-white/[0.07] rounded-2xl rounded-tl-sm px-3.5 py-2.5 space-y-1.5">
                    <div class="flex items-center justify-between text-[11px]">
                        <span class="bot-prog-label text-gl-muted font-mono truncate">Consultando índice...</span>
                        <span class="bot-prog-pct text-gl-orange font-mono font-bold">0%</span>
                    </div>
                    <div class="w-full h-1 bg-gl-surface rounded-full overflow-hidden">
                        <div class="bot-prog-bar h-full bg-gl-orange transition-all duration-150" style="width: 0%"></div>
                    </div>
                </div>`;
            box.appendChild(wrap);
            box.scrollTop = box.scrollHeight;
            return {
                update(pct, label) {
                    wrap.querySelector('.bot-prog-pct').textContent = `${pct}%`;
                    wrap.querySelector('.bot-prog-bar').style.width = `${pct}%`;
                    wrap.querySelector('.bot-prog-label').textContent = label;
                },
                remove() { wrap.remove(); }
            };
        }

        async function streamBotBubble(plainText, extraHtmlAfter = '', conversationVersion = helpBotConversationVersion) {
            if (conversationVersion !== helpBotConversationVersion) return;
            const box = document.getElementById('helpBotMessages');
            const wrap = document.createElement('div');
            wrap.className = 'flex items-start gap-2';
            wrap.innerHTML = `
                <div class="w-6 h-6 rounded-full bg-gl-elevated border border-white/10 flex items-center justify-center shrink-0 mt-0.5 text-[10px] font-bold text-gl-orange">GL</div>
                <div class="w-fit max-w-[88%] bg-gl-bg border border-white/[0.07] rounded-2xl rounded-tl-sm px-3.5 py-2 text-gl-text leading-relaxed shadow-xs space-y-2">
                    <div class="bot-stream-text"></div>
                    <div class="bot-extra-slot hidden"></div>
                </div>`;
            box.appendChild(wrap);
            const textTarget = wrap.querySelector('.bot-stream-text'), extraTarget = wrap.querySelector('.bot-extra-slot');

            const tokens = plainText.split(/(\s+)/);
            let current = '';
            for (let i = 0; i < tokens.length; i++) {
                if (conversationVersion !== helpBotConversationVersion) {
                    wrap.remove();
                    return;
                }
                current += tokens[i];
                textTarget.textContent = current;
                box.scrollTop = box.scrollHeight;
                if (tokens[i].trim()) await new Promise(r => setTimeout(r, 8));
            }
            if (conversationVersion !== helpBotConversationVersion) {
                wrap.remove();
                return;
            }
            if (extraHtmlAfter) {
                extraTarget.innerHTML = extraHtmlAfter;
                extraTarget.classList.remove('hidden');
                lucide.createIcons();
                box.scrollTop = box.scrollHeight;
            }
        }

        const HELP_BOT_SEARCH_STOP_WORDS = new Set([
            'busca', 'buscar', 'busco', 'encuentra', 'encontrar', 'localiza', 'localizar',
            'archivo', 'archivos', 'carpeta', 'carpetas', 'directorio', 'codigo', 'repo', 'repos',
            'repositorio', 'repositorios', 'contiene', 'donde', 'esta', 'estan', 'hay',
            'puedes', 'podrias', 'quiero', 'necesito', 'por', 'favor', 'muestra', 'dime',
            'cual', 'cuales', 'que', 'como', 'del', 'de', 'la', 'el', 'los', 'las',
            'un', 'una', 'en', 'para', 'con', 'me', 'mi', 'este', 'esta', 'ese', 'esa',
            'where', 'is', 'are', 'find', 'search', 'show', 'please', 'the', 'a', 'an',
            'in', 'on', 'for', 'my', 'this', 'can', 'you', 'file', 'folder', 'code',
            'repository', 'how', 'what', 'which', 'current'
        ]);

        const HELP_BOT_ACTIONS = {
            matrix: { label: 'Abrir matriz', view: 'matrix' },
            copies: { label: 'Ver archivos copia', view: 'copies' },
            secrets: { label: 'Abrir detector de secretos', view: 'secrets' },
            activity: { label: 'Ver actividad', view: 'activity' },
            other: { label: 'Ver otros proyectos', view: 'other' },
            connection: { label: 'Configurar conexión', modal: 'connection' }
        };

        function renderHelpBotActions(actions = []) {
            const buttons = actions
                .filter(action => HELP_BOT_ACTIONS[action])
                .map(action => `<button type="button" onclick="runHelpBotAction('${action}')" class="help-bot-action">${escapeHtml(HELP_BOT_ACTIONS[action].label)}<span aria-hidden="true">→</span></button>`)
                .join('');
            return buttons ? `<div class="flex flex-wrap gap-1.5 pt-1">${buttons}</div>` : '';
        }

        function runHelpBotAction(action) {
            const target = HELP_BOT_ACTIONS[action];
            if (!target) return;
            toggleHelpBot(false);
            if (target.modal) openConfigModal(target.modal);
            else showView(target.view);
        }

        function getHelpBotCurrentProject() {
            return viewMode === 'detail'
                ? projectsData.find(project => String(project.id) === String(selectedProjectId)) || null
                : null;
        }

        function getHelpBotProjectSummary(project) {
            const telemetry = getNodeTelemetry(project);
            const cache = getProjectCacheEntry(project);
            const lastCommit = project._commits?.[0];
            const environment = parseAppAndEnv(project).env.toUpperCase();
            const activity = telemetry.lastDate ? timeAgo(telemetry.lastDate) : 'sin actividad registrada';
            const latestCommit = lastCommit ? `\nÚltimo commit: ${lastCommit.title || lastCommit.short_id || 'sin título'}` : '';
            return `${project.name} (#${project.id})\nEntorno: ${environment} · rama: ${project.default_branch || 'main'}\nIndicador REMO: ${telemetry.pct}% · ${telemetry.statusText} · actividad ${activity}\nArchivos candidatos a copia: ${(cache.files || []).length} · hallazgos de secretos en caché: ${(cache.secrets || []).length}${latestCommit}\n\nLa salud es una señal orientativa de REMO basada en actividad y archivos detectados; no comprueba por sí sola que la aplicación esté disponible.`;
        }

        function getHelpBotOverview() {
            if (!projectsData.length) {
                return {
                    text: 'Todavía no hay repositorios cargados, así que no puedo resumir el estado. Configura la conexión con GitLab o carga un archivo JSON desde las opciones.',
                    actions: ['connection']
                };
            }

            const active = projectsData.filter(project => !getNodeTelemetry(project).isLegacy);
            const healthy = active.filter(project => getNodeTelemetry(project).pct >= 85).length;
            const copies = projectsData.reduce((total, project) => total + (getProjectCacheEntry(project).files || []).length, 0);
            const secrets = projectsData.reduce((total, project) => total + (getProjectCacheEntry(project).secrets || []).length, 0);
            return {
                text: `Ahora mismo hay ${projectsData.length} repositorio(s) cargado(s), ${active.length} en entornos activos y ${healthy} con indicador REMO igual o superior al 85%.\nLa caché registra ${copies} archivo(s) candidato(s) a copia y ${secrets} hallazgo(s) de secretos.\n\nEstos datos reflejan lo que REMO tiene cargado; si acabas de cambiar algo en GitLab, sincroniza o vuelve a analizar para actualizar los resultados.`,
                actions: ['matrix', 'copies', 'secrets']
            };
        }

        function findHelpBotProjectMention(query) {
            const normalizedQuery = normalizeSearchText(query);
            return projectsData
                .map(project => ({ project, name: normalizeSearchText(project.name || '') }))
                .filter(item => item.name.length > 2 && normalizedQuery.includes(item.name))
                .sort((a, b) => b.name.length - a.name.length)[0]?.project || null;
        }

        function extractHelpBotSearchQuery(rawQuery, projectScope = null) {
            const projectTerms = new Set(normalizeSearchText(projectScope?.name || '').split(' ').filter(Boolean));
            return normalizeSearchText(rawQuery)
                .split(' ')
                .filter(term => term.length > 1 && !HELP_BOT_SEARCH_STOP_WORDS.has(term) && !projectTerms.has(term))
                .join(' ')
                .trim();
        }

        function isConcreteRepositorySearch(rawQuery) {
            const normalized = normalizeSearchText(rawQuery);
            const searchTerms = extractHelpBotSearchQuery(rawQuery);
            const hasFileExtension = /(?:^|[\s"'`])(?:[\w.-]+\/)*[\w.-]*\.(?:js|ts|jsx|tsx|py|cs|vb|json|ya?ml|xml|md|txt|env|config|sql|sh|bat|ps1|ini|asp|aspx|asa)(?=$|[\s"'`])/i.test(rawQuery);
            const hasPath = /(?:^|\s)[\w.-]+(?:\/|\\)[\w./\\-]+/.test(rawQuery);
            const hasSearchVerb = /\b(busca|buscar|busco|encuentra|encontrar|localiza|localizar|donde esta|en que archivo)\b/.test(normalized);
            return hasFileExtension || hasPath || (hasSearchVerb && searchTerms.length > 0);
        }

        function classifyHelpBotQuestion(query) {
            if (/^(hola|buenas(?: tardes| noches)?|buenos dias|hey|que tal|como estas|hi|hello|hey there)$/.test(query)) return 'saludo';
            if (/\b(quien eres|eres una ia|eres ia|eres inteligencia artificial|como funcionas|eres un chatbot|who are you|are you ai|what are you)\b/.test(query)) return 'identidad';
            if (/\b(que puedes hacer|que haces|para que sirve|que es remo|ayuda del panel|funciones del panel|what can you do|how can you help|what does remo do)\b/.test(query)) return 'que_hace';
            if (/\b(resumen|estado general|cuantos repos|cuantos proyectos|mis repos|mis proyectos|como va todo|summary|overall status|how many repos|my repositories)\b/.test(query)) return 'resumen';
            if (/\b(salud|healthy|stable|frozen|cleanup|indicador|porcentaje|health|what does health mean)\b/.test(query)) return 'salud';
            if (/\b(secretos|passwords?|contrasenas?|claves|credenciales|tokens hardcodeados|secrets?|credentials?)\b/.test(query)) return 'secretos';
            if (/\b(copias|duplicados?|backups?|archivos repetidos|archivos copia|copies|duplicates?)\b/.test(query)) return 'copias';
            if (/\b(actividad|commits?|historial|cambios recientes|activity|recent changes|commit history)\b/.test(query)) return 'actividad';
            if (/\b(token|conectar|conexion|instancia|configurar gitlab|url de gitlab|connect|connection|instance)\b/.test(query)) return 'conexion';
            if (/\b(json|cache|datos|informacion|exportar|importar|data|import|export)\b/.test(query)) return 'datos';
            if (/\b(como busco|buscar archivos|encontrar archivos|buscador global|buscar codigo|how do i search|find a file|search for code)\b/.test(query)) return 'archivos';
            if (/\b(este repo|este proyecto|repositorio actual|proyecto actual|rama actual|branch actual|this repo|current project|current branch)\b/.test(query)) return 'proyecto';
            return null;
        }

        function isHelpBotProjectSummaryQuestion(query) {
            return /\b(estado|resumen|salud|como va|informacion|detalles|actividad|rama|branch|copias|secretos|que hay en|cuentame)\b/.test(query);
        }

        async function askHelpBotTopic(topic, appendQuestion = true) {
            const conversationVersion = helpBotConversationVersion;
            const currentProject = getHelpBotCurrentProject();
            const overview = getHelpBotOverview();
            const topics = {
                saludo: {
                    q: 'Hola',
                    a: '¡Hola! Puedo explicarte las vistas, resumir los datos cargados o buscar un repositorio, archivo o texto de código. ¿Qué necesitas revisar?',
                    actions: ['matrix', 'copies', 'secrets']
                },
                identidad: {
                    q: '¿Qué eres?',
                    a: 'Soy una guía contextual de REMO, no una IA generativa. Reconozco preguntas habituales, uso los datos que la aplicación ya tiene cargados y puedo buscar rutas o contenido accesible de tus repositorios. Para preguntas generales sobre GitLab, te llevo a la documentación oficial.',
                    actions: ['que_hace', 'connection']
                },
                que_hace: {
                    q: '¿Qué puedes hacer?',
                    a: 'Puedo ayudarte a orientarte por REMO y entender sus datos:\n• Matriz: compara los entornos y muestra indicadores de actividad.\n• Archivos copia: revisa nombres que podrían ser variantes o copias; conviene validar cada resultado.\n• Secretos: muestra posibles credenciales encontradas en los archivos analizados; puede haber falsos positivos.\n• Actividad: consulta commits recientes.\n\nTambién busco repositorios, rutas y texto indexado. No hago cambios en GitLab por ti.',
                    actions: ['matrix', 'copies', 'secrets', 'activity']
                },
                conexion: {
                    q: '¿Cómo configuro la conexión?',
                    a: 'Abre la configuración desde el menú superior. Introduce la URL de tu instancia GitLab, un token personal y los IDs de los proyectos; después guarda y sincroniza.\n\nNo pegues el token en este chat. REMO lo maneja mediante la configuración local del servidor y no lo incluye en los JSON exportados.',
                    actions: ['connection']
                },
                datos: {
                    q: '¿De dónde salen los datos?',
                    a: 'REMO combina los proyectos cargados con la información que obtiene de GitLab (por ejemplo, actividad, ramas y árboles de archivos) y con las cachés locales de copias y secretos.\n\nLos JSON permiten guardar o volver a cargar datos y cachés. El contenido visible puede estar desactualizado hasta que sincronices o vuelvas a analizar.',
                    actions: ['matrix', 'copies', 'secrets', 'connection']
                },
                secretos: {
                    q: '¿Cómo funciona el detector de secretos?',
                    a: 'El detector analiza tipos de archivo compatibles en los repositorios seleccionados y busca patrones que podrían ser credenciales. Los resultados se muestran con una vista previa enmascarada.\n\nTómalo como una revisión asistida, no como una auditoría exhaustiva: puede haber falsos positivos o secretos que no reconozca. No copies credenciales aquí; valida el archivo y rota cualquier secreto expuesto.',
                    actions: ['secrets']
                },
                copias: {
                    q: '¿Cómo reviso los archivos copia?',
                    a: 'En la auditoría puedes elegir los repositorios y volver a analizar el árbol de archivos. REMO marca nombres que parecen variantes o copias; no compara necesariamente el contenido byte a byte, así que revisa el motivo y usa «Comparar» cuando esté disponible.',
                    actions: ['copies']
                },
                salud: {
                    q: '¿Qué significa la salud?',
                    a: 'El porcentaje es un indicador interno de REMO: considera cuánto tiempo ha pasado desde la actividad reciente y resta puntuación por archivos candidatos a copia.\n\nNo es un health check del servicio, no valida el estado de producción ni sustituye al estado de los pipelines. En entornos Legacy se muestra como obsoleto.',
                    actions: ['matrix', 'activity']
                },
                actividad: {
                    q: '¿Dónde veo la actividad reciente?',
                    a: 'La vista Actividad reúne commits recientes de los proyectos cargados. Al abrir uno puedes revisar más detalle en su pestaña de modificaciones. Si falta actividad, sincroniza para actualizar la caché.',
                    actions: ['activity', 'matrix']
                },
                archivos: {
                    q: '¿Cómo encuentro un archivo o código?',
                    a: 'Escribe el nombre del archivo, una carpeta o una frase distintiva del código. La búsqueda combina el índice local con la búsqueda de GitLab cuando hay conexión.\n\nPrueba con algo concreto, por ejemplo «web.config», «src/auth» o «validar token». Al elegir un resultado, REMO abre el repositorio o el archivo.',
                    actions: ['matrix']
                },
                proyecto: {
                    q: '¿Qué puedes contarme de este proyecto?',
                    a: currentProject
                        ? getHelpBotProjectSummary(currentProject)
                        : 'No tienes abierto un proyecto ahora mismo. Abre uno desde la matriz o la lista lateral y vuelve a preguntarme para que pueda resumir su actividad, rama, indicador y resultados en caché.',
                    actions: currentProject ? ['copies', 'secrets', 'activity'] : ['matrix']
                },
                resumen: {
                    q: 'Dame un resumen del estado',
                    a: overview.text,
                    actions: overview.actions
                }
            };
            const item = topics[topic];
            if (!item) return;
            if (appendQuestion) appendUserBubble(item.q);
            await streamBotBubble(item.a, renderHelpBotActions(item.actions), conversationVersion);
        }

        async function askHelpBotPrompt(question) {
            const input = document.getElementById('helpBotInput');
            input.value = question;
            await submitHelpBotQuery();
        }

        async function submitHelpBotQuery() {
            const inp = document.getElementById('helpBotInput');
            const raw = inp.value.trim();
            if (!raw) return;
            inp.value = '';
            const conversationVersion = ++helpBotConversationVersion;
            appendUserBubble(raw);

            const q = normalizeSearchText(raw);
            const mentionedProject = findHelpBotProjectMention(raw);
            const isRepositorySearch = isConcreteRepositorySearch(raw);
            if (mentionedProject && !isRepositorySearch && isHelpBotProjectSummaryQuestion(q)) {
                await streamBotBubble(
                    getHelpBotProjectSummary(mentionedProject),
                    renderHelpBotActions(['matrix', 'copies', 'secrets', 'activity']),
                    conversationVersion
                );
                return;
            }

            const intent = isRepositorySearch ? null : classifyHelpBotQuestion(q);
            if (intent) {
                await askHelpBotTopic(intent, false);
                return;
            }

            if (isGitLabDocsQuestion(q) && !isRepositorySearch) {
                const docsUrl = `https://docs.gitlab.com/search/?q=${encodeURIComponent(raw)}`;
                await streamBotBubble(
                    'Esto parece una duda general sobre GitLab, fuera de lo que REMO puede interpretar con sus datos. Te dejo la búsqueda en la documentación oficial:',
                    `<a href="${escapeHtml(docsUrl)}" target="_blank" rel="noopener noreferrer" class="help-bot-action">Buscar en docs.gitlab.com ↗</a>`,
                    conversationVersion
                );
                return;
            }

            const searchQuery = extractHelpBotSearchQuery(raw, mentionedProject);
            if (!searchQuery) {
                await streamBotBubble(
                    'No he encontrado una acción concreta en esa frase. Puedo orientarte por el panel o buscar un nombre de repositorio, archivo, carpeta o texto de código. Prueba a reformularla con un término específico.',
                    renderHelpBotActions(['que_hace', 'matrix', 'copies', 'secrets']),
                    conversationVersion
                );
                return;
            }

            const prog = createBotProgressBubble();
            let searchResult;
            try {
                searchResult = await searchRepositoryCatalog(searchQuery, (completed, total, projectName) => {
                    if (conversationVersion !== helpBotConversationVersion) return;
                    prog.update(total ? Math.round((completed / total) * 100) : 100, total ? `Buscando en GitLab · ${projectName}` : 'Buscando en el índice local…');
                }, undefined, mentionedProject);
            } catch (error) {
                prog.remove();
                if (conversationVersion === helpBotConversationVersion) {
                    await streamBotBubble(`No se pudo completar la búsqueda: ${error.message}`, '', conversationVersion);
                }
                return;
            }
            prog.remove();
            if (conversationVersion !== helpBotConversationVersion) return;

            const matches = searchResult.matches;
            if (matches.length === 0) {
                const detail = searchResult.errors.length
                    ? `La búsqueda en código no estuvo disponible en ${searchResult.errors.length} repositorio(s); el índice local no devolvió resultados.`
                    : 'Prueba con una parte del nombre, una ruta o una palabra distintiva del código.';
                await streamBotBubble(`No encontré coincidencias para «${raw}». ${detail}`, renderHelpBotActions(['matrix', 'copies', 'secrets']), conversationVersion);
                return;
            }

            const searchId = ++helpBotSearchSequence;
            helpBotSearchResults.set(searchId, matches.slice(0, 10));
            while (helpBotSearchResults.size > 8) helpBotSearchResults.delete(helpBotSearchResults.keys().next().value);
            const listHtml = matches.slice(0, 10).map((m, idx) => {
                const iconName = m.type === 'repo' ? 'folder-git-2' : m.type === 'folder' ? 'folder' : 'file-code';
                return `<button type="button" onclick="jumpFromHelpBot(${searchId}, ${idx})"
                    class="w-full text-left px-2.5 py-1.5 rounded-lg bg-gl-surface hover:bg-gl-elevated border border-white/[0.07] flex items-center justify-between gap-2 transition">
                    <div class="flex items-center gap-2 min-w-0">
                        <i data-lucide="${iconName}" class="w-3.5 h-3.5 text-gl-orange shrink-0"></i>
                        <div class="min-w-0">
                            <div class="text-[11px] font-mono text-white truncate">${escapeHtml(m.label)}</div>
                            <div class="text-[10px] text-gl-muted">${escapeHtml(m.proj.name)} · ${m.source === 'código' ? 'contenido de código' : m.type === 'repo' ? 'repositorio' : m.type === 'folder' ? 'carpeta' : 'archivo'}</div>
                        </div>
                    </div>
                    <span class="text-gl-orange text-xs shrink-0">→</span>
                </button>`;
            }).join('');
            const errorsHtml = searchResult.errors.length
                ? `<p class="pt-1 text-[10px] text-gl-amber">No se pudo consultar el código de ${searchResult.errors.length} repositorio(s); se muestran los resultados accesibles.</p>`
                : '';
            await streamBotBubble(
                `He encontrado ${searchResult.total} coincidencia(s) para «${searchQuery}»${mentionedProject ? ` en ${mentionedProject.name}` : ''}. Elige un resultado para abrirlo:`,
                `<div class="space-y-1.5 pt-1">${listHtml}${errorsHtml}${renderHelpBotActions(['matrix'])}</div>`,
                conversationVersion
            );
        }

        async function jumpFromHelpBot(searchId, idx) {
            const m = helpBotSearchResults.get(searchId)?.[idx];
            if (!m) return;
            toggleHelpBot(false);
            await openRepositorySearchResult(m);
        }
