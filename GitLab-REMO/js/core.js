// =========================================================================
        // 2. LOGOS LOCALES FLEXIBLES, DETECTOR DE COPIAS Y SECRETOS HARDCODEADOS
        // =========================================================================
        function renderAvatarMarkup(proj, cls = 'w-7 h-7 text-xs') {
            const { app, env } = parseAppAndEnv(proj);
            const hash = Array.from(app).reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0, 7);
            const hue = hash % 360;
            const stage = {
                prod: { label: 'PROD', color: '#2da160' },
                val: { label: 'VAL', color: '#428fdc' },
                legacy: { label: 'LEGACY', color: '#a1a1aa' },
                other: { label: 'APP', color: '#fc6d26' }
            }[env];
            const distinctLogoIndices = {
                'Prism-Archive': 0,
                'Orbit-Works': 1,
                'Pulse-Deploy': 2,
                'Ledger-Flow': 3,
                'Signal-Harbor': 4
            };
            const marks = [
                `<path d="M24 7 39 15.5v17L24 41 9 32.5v-17L24 7Z" fill="none" stroke="hsl(${hue} 76% 69%)" stroke-width="2.4"/><path d="m18 25 4 4 9-10" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`,
                `<ellipse cx="24" cy="24" rx="16" ry="7.5" transform="rotate(-35 24 24)" fill="none" stroke="hsl(${hue} 76% 69%)" stroke-width="2.2"/><circle cx="24" cy="24" r="5" fill="#fff"/><circle cx="36.5" cy="14" r="2.6" fill="hsl(${hue} 85% 72%)"/>`,
                `<path d="M9 34V24m10 10V14m10 20V20m10 14V10" stroke="hsl(${hue} 78% 72%)" stroke-width="4" stroke-linecap="round"/><path d="m8 18 9-6 10 5 13-9" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
                `<path d="m24 7 16 9v17l-16 9-16-9V16l16-9Z" fill="none" stroke="hsl(${hue} 76% 69%)" stroke-width="2.2"/><path d="m8 16 16 9 16-9M24 25v17" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>`,
                `<path d="M9 17h20a7 7 0 0 1 0 14H19a7 7 0 0 1 0-14h20" fill="none" stroke="hsl(${hue} 76% 69%)" stroke-width="3" stroke-linecap="round"/><circle cx="13" cy="17" r="3" fill="#fff"/><circle cx="35" cy="31" r="3" fill="#fff"/>`,
                `<path d="M24 8 28 18l11 1-8 7 2.5 11L24 31l-9.5 6L17 26l-8-7 11-1 4-10Z" fill="hsl(${hue} 75% 62%)"/><circle cx="24" cy="24" r="4" fill="#fff"/>`
            ];
            const logoIndex = distinctLogoIndices[app] ?? hash % marks.length;
            const mark = marks[logoIndex];
            const backdrops = [
                `<rect x="3" y="3" width="42" height="42" rx="14" fill="hsl(${hue} 42% 17%)"/>`,
                `<circle cx="24" cy="24" r="21" fill="hsl(${hue} 42% 17%)"/>`,
                `<rect x="4" y="4" width="40" height="40" rx="6" fill="hsl(${hue} 42% 17%)"/>`,
                `<path d="M24 3 45 15v18L24 45 3 33V15L24 3Z" fill="hsl(${hue} 42% 17%)"/>`,
                `<rect x="3" y="8" width="42" height="32" rx="16" fill="hsl(${hue} 42% 17%)"/>`,
                `<path d="M24 3 45 24 24 45 3 24 24 3Z" fill="hsl(${hue} 42% 17%)"/>`
            ];
            return `<div title="${escapeHtml(app)} · ${stage.label}" class="relative ${cls} rounded-lg shrink-0 flex items-center justify-center border border-white/15 overflow-visible shadow-xs">
                <svg class="absolute inset-0 w-full h-full rounded-lg" viewBox="0 0 48 48" aria-hidden="true">
                    ${backdrops[logoIndex]}
                    <g>${mark}</g>
                </svg>
                <span class="absolute -bottom-1 -right-1 z-10 rounded px-1 text-[6px] leading-3 font-bold text-white border border-black/40" style="background:${stage.color}">${stage.label}</span>
            </div>`;
        }

        function getDemoTree(proj, folderPath = '', recursive = false) {
            const prefix = folderPath ? `${folderPath.replace(/\/+$/, '')}/` : '';
            const entries = new Map();
            Object.keys(proj.demoFiles || {}).forEach(filePath => {
                if (!filePath.startsWith(prefix)) return;
                const remainder = filePath.slice(prefix.length);
                const slashIndex = remainder.indexOf('/');
                if (recursive) {
                    const segments = filePath.split('/');
                    for (let index = 1; index < segments.length; index++) {
                        const path = segments.slice(0, index).join('/');
                        const name = segments[index - 1];
                        entries.set(path, { id: path, name, path, type: 'tree', mode: '040000' });
                    }
                    const name = filePath.split('/').pop();
                    entries.set(filePath, { id: filePath, name, path: filePath, type: 'blob', mode: '100644' });
                    return;
                }
                if (slashIndex >= 0) {
                    const name = remainder.slice(0, slashIndex);
                    const path = `${prefix}${name}`;
                    entries.set(path, { id: path, name, path, type: 'tree', mode: '040000' });
                } else {
                    entries.set(filePath, { id: filePath, name: remainder, path: filePath, type: 'blob', mode: '100644' });
                }
            });
            return Array.from(entries.values()).sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : a.type === 'tree' ? -1 : 1));
        }

        // Detector de credenciales/passwords hardcodeados en el contenido de un archivo
        function scanContentForHardcodedSecrets(content, filePath) {
            if (!content || typeof content !== 'string') return [];
            const lines = content.split(/\r?\n/);
            const findings = [];

            const maskSecret = (val) => {
                const clean = String(val || '').trim();
                if (clean.length <= 4) return '****';
                return clean.slice(0, 2) + '****' + clean.slice(-2);
            };

            lines.forEach((rawLine, idx) => {
                const line = rawLine.trim();
                if (!line || line.startsWith('//') || line.startsWith('#') || line.startsWith("'") || line.startsWith('<!--')) return;

                // 1. Cadenas de conexión SQL / OLEDB (User ID=...; Password=... o Pwd=...)
                const connMatch = line.match(/(?:Password|Pwd)\s*=\s*([^;'"\s>]{3,})/i);
                if (connMatch && !/^(?:\$\{|%|\{|your_|example|changeme|null|true|false)/i.test(connMatch[1])) {
                    const userMatch = line.match(/(?:User\s*ID|Uid|User)\s*=\s*([^;'"\s>]+)/i);
                    findings.push({
                        path: filePath,
                        line: idx + 1,
                        type: 'Connection String',
                        preview: `${userMatch ? `User=${userMatch[1]}; ` : ''}Password=${maskSecret(connMatch[1])}`
                    });
                    return;
                }

                // 2. Asignaciones explícitas en código o config: password = "...", clave: "...", secret = "...", token = "..."
                const assignMatch = line.match(/\b(password|passwd|pwd|clave|contrasena|contraseña|secret|token|api_?key|access_?token|private_?token)\b\s*[:=]\s*["']([^"'\s]{4,})["']/i);
                if (assignMatch && !/^(?:\$\{|%|\{|your_|example|changeme|placeholder|admin123\?|null|none|\*+)/i.test(assignMatch[2])) {
                    findings.push({
                        path: filePath,
                        line: idx + 1,
                        type: `Variable (${assignMatch[1]})`,
                        preview: `${assignMatch[1]} = "${maskSecret(assignMatch[2])}"`
                    });
                    return;
                }

                // 3. Tokens explícitos de GitLab (glpat-...) o credenciales en URL (http://user:pass@host)
                const glpatMatch = line.match(/(glpat-[A-Za-z0-9_\-]{10,})/);
                if (glpatMatch) {
                    findings.push({ path: filePath, line: idx + 1, type: 'GitLab Token', preview: maskSecret(glpatMatch[1]) });
                    return;
                }

                const urlCredMatch = line.match(/https?:\/\/([^:@\s]+):([^@\s]{3,})@[^\s"']+/i);
                if (urlCredMatch) {
                    findings.push({ path: filePath, line: idx + 1, type: 'URL con credenciales', preview: `${urlCredMatch[1]}:${maskSecret(urlCredMatch[2])}@...` });
                }
            });

            return findings;
        }

        function detectCopyFileReason(item) {
            if (!item || item.type !== 'blob') return null;
            const fileName = item.name || '';
            const lastDot = fileName.lastIndexOf('.');
            const base = lastDot > 0 ? fileName.slice(0, lastDot) : fileName;
            const ext = lastDot > 0 ? fileName.slice(lastDot) : '';

            if (/^(copia[\s_-]+de|copy[\s_-]+of|backup[\s_-]+de|respaldo[\s_-]+de|bkp[\s_-]+|old[\s_-]+)/i.test(base)) {
                return { reason: 'Prefijo copia', originalGuess: base.replace(/^(copia[\s_-]+de|copy[\s_-]+of|backup[\s_-]+de|respaldo[\s_-]+de|bkp[\s_-]+|old[\s_-]+)/i, '') + ext };
            }
            const dateMatch = base.match(/^(.+?)[_\-\s.(]+(\d{6}|\d{8}|\d{4}[-_]\d{2}[-_]\d{2}|\d{2}[-_]\d{2}[-_]\d{4})[)\s]*$/);
            if (dateMatch) {
                return { reason: `Fecha (${dateMatch[2]})`, originalGuess: dateMatch[1] + ext };
            }
            const suffixMatch = base.match(/^(.+?)(?:[_\-\s]+(?:copia\d*|copy\d*|bak\d*|backup\d*|old\d*|orig(?:inal)?|tmp|temp|anterior|bkp\d*|ant|bueno|ok|def(?:initivo)?|final|prueba\d*|test\d*|v\d+)|\s*\(\d+\)|\s*-\s*copia\d*)$/i);
            if (suffixMatch) {
                return { reason: 'Sufijo variante', originalGuess: suffixMatch[1] + ext };
            }
            return null;
        }

        function scanTreeMetrics(treeItems) {
            if (!Array.isArray(treeItems)) return { copies: [], binaryCount: 0, quickIndex: [] };
            const allBlobs = treeItems.filter(i => i.type === 'blob');
            const allPathsSet = new Set(allBlobs.map(i => i.path.toLowerCase()));
            const seenPaths = new Set();
            const copies = [];
            const quickIndex = [];
            let binaryCount = 0;

            treeItems.filter(i => i.type === 'tree' && !i.path.toLowerCase().includes('_vti_cnf')).forEach(folder => {
                quickIndex.push({ t: 'd', p: folder.path });
            });

            const byDir = {};
            allBlobs.forEach(b => {
                if (BINARY_HEAVY_EXT_REGEX.test(b.name)) binaryCount++;
                const dir = b.path.includes('/') ? b.path.slice(0, b.path.lastIndexOf('/')) : '';
                (byDir[dir] ||= []).push(b);
                if (!b.path.toLowerCase().includes('_vti_cnf') && INDEXABLE_SEARCH_REGEX.test(b.name)) {
                    quickIndex.push({ t: 'f', p: b.path });
                }
            });

            for (const item of allBlobs) {
                if (item.path.toLowerCase().includes('_vti_cnf')) continue;
                const match = detectCopyFileReason(item);
                if (match) {
                    const dir = item.path.includes('/') ? item.path.slice(0, item.path.lastIndexOf('/') + 1) : '';
                    const candidate = dir + match.originalGuess;
                    seenPaths.add(item.path.toLowerCase());
                    copies.push({ name: item.name, path: item.path, reason: match.reason, originalPath: allPathsSet.has(candidate.toLowerCase()) ? candidate : null });
                    continue;
                }
                const lastDot = item.name.lastIndexOf('.');
                if (lastDot > 3) {
                    const base = item.name.slice(0, lastDot);
                    const ext = item.name.slice(lastDot).toLowerCase();
                    const dirKey = item.path.includes('/') ? item.path.slice(0, item.path.lastIndexOf('/')) : '';
                    const parent = (byDir[dirKey] || []).find(s => {
                        if (s.path === item.path) return false;
                        const sDot = s.name.lastIndexOf('.');
                        return sDot > 3 && s.name.slice(sDot).toLowerCase() === ext && base.toLowerCase().startsWith(s.name.slice(0, sDot).toLowerCase() + '_') && base.length > sDot + 2;
                    });
                    if (parent && !seenPaths.has(item.path.toLowerCase())) {
                        seenPaths.add(item.path.toLowerCase());
                        copies.push({ name: item.name, path: item.path, reason: 'Variante base', originalPath: parent.path });
                    }
                }
            }
            return { copies, binaryCount, quickIndex };
        }

        function getProjectCacheEntry(proj) {
            return copiesCacheByProject[proj?.id] || { files: [], binaryCount: 0, quickIndex: [], secrets: [] };
        }

        function parseAppAndEnv(proj) {
            const name = (proj?.name || '').trim();
            const lower = name.toLowerCase();
            if (lower.endsWith('_production')) return { app: name.slice(0, -11), env: 'prod' };
            if (lower.endsWith('_validation')) return { app: name.slice(0, -11), env: 'val' };
            if (lower.endsWith('_legacy')) return { app: name.slice(0, -7), env: 'legacy' };
            return { app: name, env: 'other' };
        }

        function getNodeTelemetry(proj) {
            const { env } = parseAppAndEnv(proj);
            const commits = proj._commits || [];
            const lastDate = new Date(commits[0]?.created_at || proj.last_activity_at);
            const cacheEntry = getProjectCacheEntry(proj);
            const copiesCount = (cacheEntry.files || []).length;
            const binaryCount = cacheEntry.binaryCount || 0;

            if (env === 'legacy') {
                return {
                    isLegacy: true, pct: 0, color: '#a1a1aa', glowColor: '#d4d4d8',
                    statusText: 'OBSOLETO', pillClass: 'bg-zinc-500/15 text-zinc-300 border-zinc-500/30',
                    lastDate: isNaN(lastDate) ? null : lastDate, copiesCount, binaryCount
                };
            }

            if (!lastDate || isNaN(lastDate)) {
                return { isLegacy: false, pct: 20, color: '#64748b', glowColor: '#94a3b8', statusText: 'SIN DATOS', pillClass: 'bg-gl-elevated text-gl-muted border-white/10', lastDate: null, copiesCount, binaryCount };
            }

            const hours = (Date.now() - lastDate.getTime()) / 3600000;
            let baseScore = hours <= 48 ? 100 : hours <= 336 ? 88 : hours <= 1440 ? 65 : 45;
            const finalPct = Math.max(15, baseScore - Math.min(35, copiesCount * 2));

            let color = '#2da160', glowColor = '#6ee7b7', statusText = 'HEALTHY', pillClass = 'bg-gl-green/15 text-gl-green border-gl-green/35';
            if (finalPct < 65) {
                color = '#fca326'; glowColor = '#fde68a'; statusText = copiesCount >= 5 ? 'CLEANUP' : 'FROZEN'; pillClass = 'bg-gl-amber/15 text-gl-amber border-gl-amber/35';
            } else if (finalPct < 85) {
                color = '#428fdc'; glowColor = '#93c5fd'; statusText = copiesCount > 0 ? 'REVIEW' : 'STABLE'; pillClass = 'bg-gl-blue/15 text-gl-blue border-gl-blue/35';
            }
            return { isLegacy: false, pct: finalPct, color, glowColor, statusText, pillClass, lastDate, copiesCount, binaryCount };
        }

        function renderPipelinePill(pipeline) {
            if (!pipeline || !pipeline.status || pipeline.status === 'failed' || pipeline.status === 'skipped') {
                return `<span class="text-[9px] font-mono px-1.5 py-0.2 rounded border bg-zinc-500/10 text-zinc-400 border-zinc-500/25">CI: no configurated</span>`;
            }
            const st = pipeline.status.toLowerCase();
            const map = { success: 'bg-gl-green/15 text-gl-green border-gl-green/35', running: 'bg-gl-blue/15 text-gl-blue border-gl-blue/40', pending: 'bg-gl-amber/15 text-gl-amber border-gl-amber/35' };
            return `<span class="text-[9px] font-mono uppercase px-1.5 py-0.2 rounded border ${map[st] || 'bg-zinc-500/10 text-zinc-400 border-zinc-500/25'}">CI: ${escapeHtml(st)}</span>`;
        }

        function renderRadialRingSvg(projId, pct, color, glowColor, isLegacy = false) {
            const r = 17, c = 2 * Math.PI * r, drawPct = isLegacy ? 100 : pct, offset = c - (drawPct / 100) * c, gradId = `ringGrad_${projId}`;
            const ringAnimationDelay = isLegacy ? '' : `style="animation-delay: -${((performance.now() % 3400) / 1000).toFixed(3)}s"`;
            return `<div class="relative w-11 h-11 flex items-center justify-center shrink-0">
                <svg class="w-11 h-11" viewBox="0 0 42 42">
                    <defs><linearGradient id="${gradId}" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stop-color="${color}" stop-opacity="0.35" /><stop offset="55%" stop-color="${color}" stop-opacity="0.9" /><stop offset="100%" stop-color="${glowColor}" stop-opacity="1" />
                    </linearGradient></defs>
                    <circle cx="21" cy="21" r="${r}" fill="none" stroke="#2d2c35" stroke-width="3.5" />
                    <circle cx="21" cy="21" r="${r}" fill="none" stroke="url(#${gradId})" stroke-width="3.5" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}" stroke-linecap="round" class="${isLegacy ? '-rotate-90 origin-center opacity-55' : 'ring-alive-glow'}" ${ringAnimationDelay} />
                </svg>
                <span class="absolute text-[10px] font-mono font-bold ${isLegacy ? 'text-zinc-400' : 'text-white'}">${pct}%</span>
            </div>`;
        }

        function renderSparklineSvg(proj, color) {
            const commits = proj._commits || [];
            const points = [18, 22, 19, 25, 21, 28, 24, 26, 22, commits.length > 0 ? 30 : 14];
            if (commits.length > 1) commits.slice(0, 10).reverse().forEach((c, i) => points[i] = 10 + ((c.title?.length || 12) % 20));
            const stepX = 56 / (points.length - 1);
            const pathD = points.map((y, idx) => `${idx === 0 ? 'M' : 'L'} ${(idx * stepX).toFixed(1)} ${(34 - y).toFixed(1)}`).join(' ');
            return `<svg class="w-14 h-7 shrink-0 overflow-visible" viewBox="0 0 56 32"><path d="${pathD}" fill="none" stroke="${color}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" /></svg>`;
        }
