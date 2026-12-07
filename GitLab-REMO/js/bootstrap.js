(async function bootstrapApp() {
    const mount = document.getElementById('app');
    try {
        const response = await fetch('./pages/dashboard.html');
        if (!response.ok) throw new Error(`No se pudo cargar la interfaz (HTTP ${response.status}).`);
        mount.innerHTML = await response.text();

        const scripts = [
            'state.js',
            'preferences.js',
            'core.js',
            'init.js',
            'audit.js',
            'gitlab.js',
            'chatbot.js',
            'compare.js',
            'navigation.js',
            'project.js',
            'storage.js',
            'tour.js'
        ];

        for (const file of scripts) {
            await new Promise((resolve, reject) => {
                const script = document.createElement('script');
                script.src = `./js/${file}`;
                script.onload = resolve;
                script.onerror = () => reject(new Error(`No se pudo cargar ${file}.`));
                document.body.appendChild(script);
            });
        }

        await initializeApp();
    } catch (error) {
        console.error('Error al iniciar GitLab Monitor:', error);
        mount.textContent = `No se pudo iniciar GitLab Monitor: ${error.message} Comprueba que lo estás ejecutando desde un servidor local.`;
    }
})();
