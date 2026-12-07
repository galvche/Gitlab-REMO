// =========================================================================
        // 7. COMPARADOR DIFF LADO A LADO
        // =========================================================================
        async function openCompareModalByIdx(idx) {
            const row = currentCopiesAuditRows[idx];
            if (!row || !row.file.originalPath) return;
            await openCompareModal(row.proj.id, row.file.path, row.file.originalPath);
        }

        async function inspectCopyByIdx(idx) {
            const row = currentCopiesAuditRows[idx];
            if (!row) return;
            await inspectCopyFile(row.proj.id, row.file.path);
        }

        async function inspectSecretByIdx(idx) {
            const row = currentSecretsAuditRows[idx];
            if (!row) return;
            await inspectCopyFile(row.proj.id, row.secret.path);
        }

        async function openCompareModal(projectId, copyPath, originalPath) {
            const proj = projectsData.find(p => p.id === projectId);
            if (!proj) return;

            document.getElementById('compareModalTitle').textContent = `Comparar: ${copyPath.split('/').pop()} vs ${originalPath.split('/').pop()}`;
            document.getElementById('compareModalSubtitle').textContent = `${proj.name_with_namespace} (${proj.default_branch || 'main'})`;
            document.getElementById('compareLeftHeader').textContent = originalPath;
            document.getElementById('compareRightHeader').textContent = copyPath;
            document.getElementById('compareLeftBody').textContent = 'Descargando archivo original...';
            document.getElementById('compareRightBody').textContent = 'Descargando archivo copia...';
            document.getElementById('compareSummaryBadge').textContent = 'Analizando líneas...';

            const bd = document.getElementById('compareModalBackdrop');
            bd.classList.remove('panel-closed'); bd.classList.add('panel-open');

            try {
                const [origText, copyText] = await Promise.all([
                    fetchProjectFileContent(proj, originalPath),
                    fetchProjectFileContent(proj, copyPath)
                ]);

                const origLines = origText.split(/\r?\n/), copyLines = copyText.split(/\r?\n/);
                const maxLen = Math.max(origLines.length, copyLines.length);
                let diffCount = 0, leftHtml = '', rightHtml = '';

                for (let i = 0; i < maxLen; i++) {
                    const l1 = origLines[i] ?? '', l2 = copyLines[i] ?? '', isDiff = l1 !== l2;
                    if (isDiff) diffCount++;
                    const num = String(i + 1).padStart(4, ' ');
                    leftHtml += `<div class="${isDiff ? 'bg-gl-red/15 text-red-200' : 'text-gl-muted'} px-1"><span class="opacity-40 select-none mr-2">${num}</span>${escapeHtml(l1)}</div>`;
                    rightHtml += `<div class="${isDiff ? 'bg-gl-green/15 text-green-200' : 'text-gl-muted'} px-1"><span class="opacity-40 select-none mr-2">${num}</span>${escapeHtml(l2)}</div>`;
                }

                document.getElementById('compareLeftBody').innerHTML = leftHtml;
                document.getElementById('compareRightBody').innerHTML = rightHtml;
                const badge = document.getElementById('compareSummaryBadge');
                badge.textContent = diffCount === 0 ? '100% Idénticos (Copia segura de borrar)' : `${diffCount} línea(s) diferentes`;
                badge.className = diffCount === 0
                    ? 'text-xs font-mono px-2.5 py-1 rounded bg-gl-green/15 border border-gl-green/40 text-gl-green'
                    : 'text-xs font-mono px-2.5 py-1 rounded bg-gl-amber/15 border border-gl-amber/40 text-gl-amber';
            } catch (err) {
                document.getElementById('compareSummaryBadge').textContent = 'Error al comparar';
                document.getElementById('compareLeftBody').textContent = `Error: ${err.message}`;
                document.getElementById('compareRightBody').textContent = `Error: ${err.message}`;
            }
        }

        function closeCompareModal() {
            const bd = document.getElementById('compareModalBackdrop');
            bd.classList.remove('panel-open'); bd.classList.add('panel-closed');
        }
