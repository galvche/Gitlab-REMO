const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const HOST = '127.0.0.1';
const PORT = Number(process.env.PORT) || 8765;
const ROOT = __dirname;
const CLONES_ROOT = path.join(ROOT, 'clones');
const CREDENTIALS_FILE = path.join(ROOT, 'gitlab-monitor-secrets.json');
const MAX_BODY_BYTES = 16 * 1024;
const MAX_API_BODY_BYTES = 1024 * 1024;
const API_TIMEOUT_MS = 30 * 1000;
const MIME_TYPES = {
    '.css': 'text/css; charset=utf-8',
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.txt': 'text/plain; charset=utf-8'
};

function sendJson(res, status, payload) {
    res.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff'
    });
    res.end(JSON.stringify(payload));
}

function readJsonBody(req, maxBytes = MAX_BODY_BYTES) {
    return new Promise((resolve, reject) => {
        let body = '';
        req.on('data', chunk => {
            body += chunk;
            if (Buffer.byteLength(body) > maxBytes) {
                reject(new Error('La solicitud excede el tamaño permitido.'));
                req.destroy();
            }
        });
        req.on('end', () => {
            try {
                resolve(JSON.parse(body));
            } catch {
                reject(new Error('El cuerpo de la solicitud no es JSON válido.'));
            }
        });
        req.on('error', reject);
    });
}

function validateCredentials(payload) {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
        throw new Error('El cuerpo debe ser un objeto JSON.');
    }
    if (typeof payload.gitlabUrl !== 'string' || typeof payload.token !== 'string') {
        throw new Error('La URL y el token deben ser texto.');
    }

    const gitlabUrl = payload.gitlabUrl.trim().replace(/\/+$/, '');
    const token = payload.token.trim();
    let parsedUrl;
    try {
        parsedUrl = new URL(gitlabUrl);
    } catch {
        throw new Error('La URL de GitLab no es válida.');
    }
    if (!['http:', 'https:'].includes(parsedUrl.protocol) || parsedUrl.username || parsedUrl.password) {
        throw new Error('La URL debe usar HTTP o HTTPS y no incluir credenciales.');
    }
    if (token.length > 4096 || /[\u0000-\u001f]/.test(token)) {
        throw new Error('El token no tiene un formato válido.');
    }
    return { gitlabUrl, token };
}

async function loadCredentials(req, res) {
    if (!isAllowedLocalRequest(req)) return sendJson(res, 403, { error: 'Origen de solicitud no permitido.' });
    try {
        const content = await fs.promises.readFile(CREDENTIALS_FILE, 'utf8').catch(error => {
            if (error.code === 'ENOENT') return null;
            throw error;
        });
        if (content === null) return sendJson(res, 200, { configured: false });
        const stored = JSON.parse(content);
        const credentials = validateCredentials(stored);
        return sendJson(res, 200, { configured: true, ...credentials });
    } catch (error) {
        return sendJson(res, 500, { error: `No se pudieron leer las credenciales locales: ${error.message}` });
    }
}

async function saveCredentials(req, res) {
    if (!isAllowedLocalRequest(req)) return sendJson(res, 403, { error: 'Origen de solicitud no permitido.' });

    let credentials;
    try {
        credentials = validateCredentials(await readJsonBody(req));
    } catch (error) {
        return sendJson(res, 400, { error: error.message });
    }

    const stored = { version: 1, ...credentials, updatedAt: new Date().toISOString() };
    const tempFile = `${CREDENTIALS_FILE}.${process.pid}.${Date.now()}.tmp`;
    try {
        await fs.promises.writeFile(tempFile, JSON.stringify(stored, null, 2), { flag: 'wx' });
        await fs.promises.rename(tempFile, CREDENTIALS_FILE);
        return sendJson(res, 200, { saved: true });
    } catch (error) {
        await fs.promises.unlink(tempFile).catch(() => {});
        return sendJson(res, 500, { error: `No se pudieron guardar las credenciales locales: ${error.message}` });
    }
}

function isAllowedLocalRequest(req) {
    const host = req.headers.host;
    if (host !== `${HOST}:${PORT}` && host !== `localhost:${PORT}`) return false;
    const origin = req.headers.origin;
    return !origin || origin === `http://${host}`;
}

async function proxyGitLabRequest(req, res, requestUrl) {
    if (!isAllowedLocalRequest(req)) return sendJson(res, 403, { error: 'Origen de solicitud no permitido.' });
    if (!['GET', 'HEAD', 'POST', 'PUT'].includes(req.method)) {
        res.writeHead(405, { Allow: 'GET, HEAD, POST, PUT' });
        return res.end();
    }

    let credentials;
    try {
        const content = await fs.promises.readFile(CREDENTIALS_FILE, 'utf8');
        credentials = validateCredentials(JSON.parse(content));
    } catch (error) {
        if (error.code === 'ENOENT') return sendJson(res, 401, { error: 'No hay credenciales de GitLab guardadas localmente.' });
        return sendJson(res, 500, { error: `No se pudieron leer las credenciales locales: ${error.message}` });
    }
    if (!credentials.token) return sendJson(res, 401, { error: 'Guarda un token de GitLab antes de continuar.' });

    const endpoint = requestUrl.pathname.slice('/api/gitlab'.length);
    if (!endpoint.startsWith('/') || /[\u0000-\u001f]/.test(endpoint)) {
        return sendJson(res, 400, { error: 'La ruta de GitLab no es válida.' });
    }
    if (req.method === 'PUT' && !/^\/projects\/\d+$/.test(endpoint)) {
        return sendJson(res, 405, { error: 'Solo se permiten actualizaciones de metadatos de proyectos.' });
    }

    let body;
    if (req.method === 'POST' || req.method === 'PUT') {
        try {
            body = await readJsonBody(req, MAX_API_BODY_BYTES);
        } catch (error) {
            return sendJson(res, 400, { error: error.message });
        }
    }
    const upstreamUrl = `${credentials.gitlabUrl}/api/v4${endpoint}${requestUrl.search}`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
    try {
        const upstream = await fetch(upstreamUrl, {
            method: req.method,
            headers: {
                'PRIVATE-TOKEN': credentials.token,
                ...(body === undefined ? {} : { 'Content-Type': 'application/json' })
            },
            body: body === undefined ? undefined : JSON.stringify(body),
            redirect: 'manual',
            signal: controller.signal
        });
        if (upstream.status >= 300 && upstream.status < 400) {
            return sendJson(res, 502, { error: 'GitLab redirigió la solicitud; comprueba la URL de instancia configurada.' });
        }
        const responseBody = Buffer.from(await upstream.arrayBuffer());
        res.writeHead(upstream.status, {
            'Content-Type': upstream.headers.get('content-type') || 'application/json; charset=utf-8',
            'Cache-Control': 'no-store',
            'X-Content-Type-Options': 'nosniff'
        });
        return res.end(responseBody);
    } catch (error) {
        const status = controller.signal.aborted ? 504 : 502;
        return sendJson(res, status, {
            error: controller.signal.aborted
                ? 'La solicitud a GitLab superó el tiempo de espera.'
                : `No se pudo contactar con GitLab: ${error.message}`
        });
    } finally {
        clearTimeout(timeout);
    }
}

async function cloneRepository(req, res) {
    if (!isAllowedLocalRequest(req)) return sendJson(res, 403, { error: 'Origen de solicitud no permitido.' });

    let payload;
    try {
        payload = await readJsonBody(req);
    } catch (error) {
        return sendJson(res, 400, { error: error.message });
    }

    if (!/^\d+$/.test(String(payload.projectId || ''))) {
        return sendJson(res, 400, { error: 'El ID de proyecto no es válido.' });
    }

    let instanceUrl, repositoryUrl;
    try {
        instanceUrl = new URL(payload.gitlabUrl);
        repositoryUrl = new URL(payload.repoUrl);
    } catch {
        return sendJson(res, 400, { error: 'La URL del proyecto o de GitLab no es válida.' });
    }
    if (instanceUrl.protocol !== 'https:' || repositoryUrl.protocol !== 'https:' ||
        instanceUrl.origin !== repositoryUrl.origin || repositoryUrl.username || repositoryUrl.password) {
        return sendJson(res, 400, { error: 'La URL de clonación debe usar HTTPS en la misma instancia GitLab y no incluir credenciales.' });
    }

    const ref = String(payload.ref || '').trim();
    if (ref.length > 200 || ref.startsWith('-') || /[\u0000-\u001f]/.test(ref)) {
        return sendJson(res, 400, { error: 'La rama o etiqueta no es válida.' });
    }
    const name = String(payload.projectName || 'repository')
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z0-9._-]+/g, '-')
        .replace(/^[.-]+|[.-]+$/g, '')
        .slice(0, 80) || 'repository';
    const targetName = `${payload.projectId}-${name}${ref ? `-${ref}` : ''}`
        .replace(/[^a-zA-Z0-9._-]+/g, '-')
        .slice(0, 140);
    const targetPath = path.resolve(CLONES_ROOT, targetName);
    if (!targetPath.startsWith(`${path.resolve(CLONES_ROOT)}${path.sep}`)) {
        return sendJson(res, 400, { error: 'La ruta de clonación no es válida.' });
    }
    if (fs.existsSync(targetPath)) return sendJson(res, 409, { error: `Ya existe la carpeta clones/${targetName}.` });

    try {
        fs.mkdirSync(CLONES_ROOT, { recursive: true });
    } catch (error) {
        return sendJson(res, 500, { error: `No se pudo preparar la carpeta de clones: ${error.message}` });
    }

    const args = ['clone', '--depth', '1'];
    if (ref) args.push('--branch', ref);
    args.push('--', repositoryUrl.href, targetPath);
    const child = spawn('git', args, {
        cwd: CLONES_ROOT,
        windowsHide: true,
        env: { ...process.env, GIT_TERMINAL_PROMPT: '0' },
        stdio: ['ignore', 'pipe', 'pipe']
    });
    let output = '';
    const capture = chunk => { output = (output + chunk.toString()).slice(-6000); };
    child.stdout.on('data', capture);
    child.stderr.on('data', capture);

    const timeout = setTimeout(() => child.kill(), 10 * 60 * 1000);
    let responseSent = false;
    child.once('error', error => {
        responseSent = true;
        clearTimeout(timeout);
        sendJson(res, 500, { error: `No se pudo ejecutar Git: ${error.message}` });
    });
    child.once('close', code => {
        clearTimeout(timeout);
        if (responseSent) return;
        responseSent = true;
        if (code === 0) {
            return sendJson(res, 200, { path: path.relative(ROOT, targetPath).replace(/\\/g, '/') });
        }
        sendJson(res, 500, {
            error: `git clone terminó con código ${code}. Si el repositorio es privado, configura Git Credential Manager para esta instancia.`,
            output: output.trim()
        });
    });
}

const server = http.createServer((req, res) => {
    const requestUrl = new URL(req.url, `http://${HOST}:${PORT}`);
    if (requestUrl.pathname.startsWith('/api/gitlab/')) {
        proxyGitLabRequest(req, res, requestUrl);
        return;
    }
    if (req.method === 'GET' && requestUrl.pathname === '/api/credentials') {
        loadCredentials(req, res);
        return;
    }
    if (req.method === 'PUT' && requestUrl.pathname === '/api/credentials') {
        saveCredentials(req, res);
        return;
    }
    if (req.method === 'POST' && requestUrl.pathname === '/api/clone') {
        cloneRepository(req, res).catch(error => {
            if (!res.headersSent) sendJson(res, 500, { error: error.message });
        });
        return;
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') {
        res.writeHead(405, { Allow: 'GET, HEAD, POST, PUT' });
        return res.end('Method not allowed');
    }

    let pathname;
    try {
        pathname = decodeURIComponent(requestUrl.pathname);
    } catch {
        res.writeHead(400);
        return res.end('Invalid path');
    }
    const requestedPath = pathname === '/' ? 'index.HTML' : pathname.replace(/^[/\\]+/, '');
    const filePath = path.resolve(ROOT, requestedPath);
    if (!filePath.startsWith(`${ROOT}${path.sep}`) || filePath.startsWith(`${CLONES_ROOT}${path.sep}`) ||
        path.basename(filePath).startsWith('gitlab-monitor-secrets.json')) {
        res.writeHead(403);
        return res.end('Forbidden');
    }

    fs.stat(filePath, (error, stat) => {
        if (error || !stat.isFile()) {
            res.writeHead(404);
            return res.end('Not found');
        }
        const headers = {
            'Content-Type': MIME_TYPES[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
            'Content-Length': stat.size,
            'X-Content-Type-Options': 'nosniff',
            'Referrer-Policy': 'no-referrer'
        };
        res.writeHead(200, headers);
        if (req.method === 'HEAD') return res.end();
        fs.createReadStream(filePath).pipe(res);
    });
});

server.listen(PORT, HOST, () => {
    console.log(`GitLab REMO disponible en http://${HOST}:${PORT}`);
    console.log('La función de clonación usa Git y guarda los repositorios en ./clones/.');
    console.log('Las credenciales se guardan en un JSON local excluido de las rutas HTTP estáticas.');
});
