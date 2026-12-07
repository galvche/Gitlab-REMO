const APP_PREFERENCES_KEY = 'gitlab_remo_preferences_v1';
const APP_LANGUAGES = ['es', 'en', 'fr', 'de', 'hi'];

const APP_TRANSLATIONS = {
    en: {
        'Opciones': 'Options', 'Conexión y repositorios': 'Connection and repositories',
        'Archivos JSON Locales': 'Local JSON files', 'Sincronizar': 'Sync now', 'Sincronizado': 'Synced',
        'Continuar tour': 'Continue tour',
        'Resumen de sincronización': 'Sync summary', 'Iniciar tour guiado': 'Start guided tour',
        'Repetir desde el inicio': 'Restart tour', 'Idioma': 'Language', 'Tema de color': 'Color theme',
        'Cambiar a tema claro': 'Switch to light theme', 'Cambiar a tema oscuro': 'Switch to dark theme',
        'Abrir opciones': 'Open options', 'Opciones de GitLab REMO': 'GitLab REMO options',
        'Preferencias': 'Preferences', 'Herramientas': 'Tools', 'Oscuro / Claro': 'DARK / LIGHT',
        'Su trabajo': 'Your workspace',
        'Matriz de Entornos': 'Environment matrix', 'Matriz de entornos': 'Environment matrix',
        'Salud activa de entornos productivos, almacenamiento, binarios y auditoría de código': 'Live health of production environments, storage, binaries, and code audits',
        'Auditoría de Archivos Copia y Comparador Diff': 'Backup file audit and diff comparison',
        'Caché local con índice rápido de búsqueda y auto-limpieza de archivos eliminados.': 'Local cache with a fast search index and automatic cleanup of deleted files.',
        'Escanea cadenas de conexión (': 'Scans connection strings (',
        'Repositorios auxiliares, archivados anuales y herramientas fuera de la matriz principal': 'Auxiliary repositories, annual archives, and tools outside the main matrix',
        'Historial cronológico de backups y alertas por modificación de archivos sensibles': 'Chronological backup history and alerts for changes to sensitive files',
        'Configuración de Conexión y Archivos JSON': 'Connection and JSON file settings',
        'Cargando repositorios de GitLab...': 'Loading GitLab repositories...',
        'Cargando proyectos': 'Loading projects', 'Cargando repositorio': 'Loading repository',
        'Preparando tu espacio de trabajo...': 'Preparing your workspace...',
        'Generando el mapa de ramas del repositorio': 'Building the repository branch map',
        'Abriendo repositorio': 'Opening repository', 'Sin conectar': 'Not connected',
        'Sin descripción': 'No description', 'Cargando directorio...': 'Loading directory...',
        'Sin cambios de texto.': 'No text changes.', 'Sin etiquetas (Tags) creadas.': 'No tags created.',
        'Archivos Copia': 'Backup files', 'Secretos / Passwords': 'Secrets / passwords',
        'Otros Proyectos': 'Other projects', 'Actividad reciente': 'Recent activity',
        'Acceso rápido por entorno': 'Quick access by environment', 'Filtrar...': 'Filter...',
        'Salud ≥85%': 'Health ≥85%', 'Obsoleto': 'Legacy', 'Revisión pendiente': 'Pending review',
        'Asignadas a usted': 'Assigned to you', 'Incidencias / Tareas': 'Issues / tasks',
        'Abiertas en repos': 'Open in repositories', 'Activos al día:': 'Healthy environments:',
        'Peso / Binarios:': 'Size / binaries:', 'Copias:': 'Copies:', 'Passwords:': 'Passwords:',
        'Aplicación': 'Application', 'PROD (_Production)': 'PROD (_Production)',
        'VAL (_Validation)': 'VAL (_Validation)', 'LEGACY (Obsoletos)': 'LEGACY (Retired)',
        'Sin aplicaciones en la matriz.': 'No applications in the matrix.',
        'Todos los repositorios': 'All repositories', 'Cancelar': 'Cancel',
        'Analizar selección': 'Scan selection', 'Elegir / Vincular caché': 'Choose / link cache',
        'Guardar caché': 'Save cache', 'Caché: vacía': 'Cache: empty',
        'Filtrar por archivo, patrón o repositorio...': 'Filter by file, pattern, or repository...',
        'Repositorio': 'Repository', 'Archivo Copia Detectado': 'Detected backup file',
        'Patrón': 'Pattern', 'Archivo Base Original': 'Original source file', 'Acciones': 'Actions',
        'Detector de Usuarios y Contraseñas Hardcodeados': 'Hardcoded users and passwords detector',
        'Escanear credenciales': 'Scan for credentials', 'Guardar en caché JSON': 'Save to JSON cache',
        'Filtrar por archivo, tipo o usuario...': 'Filter by file, type, or user...',
        'Archivo y Línea': 'File and line', 'Tipo Detectado': 'Detected type',
        'Fragmento (Enmascarado)': 'Snippet (masked)', 'Acción': 'Action',
        'Otros Proyectos / Utilidades': 'Other projects / utilities',
        'Actividad Reciente y Vigilancia Crítica': 'Recent activity and critical monitoring',
        'Mostrar últimos': 'Show latest', 'Pendiente': 'Pending',
        'Volver a Matriz de Entornos': 'Back to environment matrix', 'Clonar con Git': 'Clone with Git',
        'Abrir en GitLab': 'Open in GitLab', 'README y Docs': 'README and docs',
        'Modificaciones': 'Changes', 'Archivos': 'Files', 'Tags': 'Tags',
        'Documentos:': 'Documents:', 'Buscar archivo...': 'Search files...',
        'Todo el repo': 'Entire repository', 'Carpeta actual': 'Current folder',
        'Limpiar': 'Clear', 'Nombre / Ruta': 'Name / path', 'Tipo': 'Type',
        'Copiar': 'Copy', 'Volver a la carpeta': 'Back to folder',
        'Conexión GitLab': 'GitLab connection', 'Cerrar información': 'Close information',
        'Guardar y Sincronizar': 'Save and sync',
        'API y Repositorios': 'API and repositories', 'URL de instancia GitLab': 'GitLab instance URL',
        'IDs de Proyectos Monitoreados': 'Monitored project IDs', '+ Añadir ID': '+ Add ID',
        'Crear proyectos demo en GitLab': 'Create demo projects in GitLab',
        'Elegir y Vincular': 'Choose and link', 'Crear nuevo JSON': 'Create new JSON',
        'Descargar copia': 'Download a copy', 'Sin vincular': 'Not linked',
        'Elegir y Vincular Caché': 'Choose and link cache', 'Crear / Guardar Caché': 'Create / save cache',
        'Asistente GitLab & Buscador': 'GitLab assistant & search',
        'En línea · Índice caché + búsqueda en vivo': 'Online · Cache index + live search',
        'Puedes empezar por aquí': 'You can start here', '¿Qué puedo hacer?': 'What can I do?',
        'Conexión y token': 'Connection and token', 'Buscar secretos': 'Find secrets',
        'Encontrar archivos': 'Find files', 'Analizar repos': 'Scan repositories',
        'Escribe una duda o busca un archivo...': 'Ask a question or search for a file...',
        'Pausar': 'Pause', 'Volver': 'Previous', 'Siguiente': 'Next', 'Finalizar': 'Finish',
        'Cerrar tour': 'Close tour', 'Error': 'Error',
        'Sin entorno PROD': 'No PROD environment', 'Sin entorno VAL': 'No VAL environment',
        'Sin entorno LEGACY': 'No LEGACY environment', '0 copias': '0 copies',
        'copia': 'copy', 'copias': 'copies', 'hallazgos': 'findings', 'archivos': 'files',
        'entornos': 'environments', 'Paso': 'Step', 'de': 'of',
        'Información de conexión GitLab': 'GitLab connection information',
        'Usuario conectado en GitLab': 'GitLab user', 'Asistente y Buscador Global': 'Assistant and global search',
        'Minimizar chat': 'Minimize chat', 'Cerrar y limpiar conversación': 'Close and clear conversation',
        'Buscar repos, archivos o texto de código...': 'Search repositories, files, or code...',
        'Ver progreso del análisis': 'View scan progress', 'Abrir vista de Auditoría': 'Open audit view',
        'Buscar mientras analiza': 'Search while scanning', 'Contraer / Expandir': 'Collapse / expand',
        'Añadir ID': 'Add ID', 'Selecciona un idioma': 'Choose a language'
    },
    fr: {
        'Opciones': 'Options', 'Conexión y repositorios': 'Connexion et dépôts',
        'Archivos JSON Locales': 'Fichiers JSON locaux', 'Sincronizar': 'Synchroniser', 'Sincronizado': 'Synchronisé',
        'Continuar tour': 'Continuer la visite',
        'Resumen de sincronización': 'Résumé de synchronisation', 'Iniciar tour guiado': 'Démarrer la visite guidée',
        'Repetir desde el inicio': 'Recommencer la visite', 'Idioma': 'Langue', 'Tema de color': 'Thème de couleur',
        'Cambiar a tema claro': 'Passer au thème clair', 'Cambiar a tema oscuro': 'Passer au thème sombre',
        'Abrir opciones': 'Ouvrir les options', 'Opciones de GitLab REMO': 'Options de GitLab REMO',
        'Preferencias': 'Préférences', 'Herramientas': 'Outils', 'Oscuro / Claro': 'CLAIR / SOMBRE',
        'Su trabajo': 'Votre espace',
        'Matriz de Entornos': 'Matrice des environnements', 'Matriz de entornos': 'Matrice des environnements',
        'Salud activa de entornos productivos, almacenamiento, binarios y auditoría de código': 'État des environnements de production, du stockage, des binaires et des audits de code',
        'Auditoría de Archivos Copia y Comparador Diff': 'Audit des fichiers de sauvegarde et comparaison des différences',
        'Caché local con índice rápido de búsqueda y auto-limpieza de archivos eliminados.': 'Cache local avec index de recherche rapide et nettoyage automatique des fichiers supprimés.',
        'Escanea cadenas de conexión (': 'Analyse les chaînes de connexion (',
        'Repositorios auxiliares, archivados anuales y herramientas fuera de la matriz principal': 'Dépôts auxiliaires, archives annuelles et outils hors de la matrice principale',
        'Historial cronológico de backups y alertas por modificación de archivos sensibles': 'Historique chronologique des sauvegardes et alertes de modification des fichiers sensibles',
        'Configuración de Conexión y Archivos JSON': 'Configuration de la connexion et des fichiers JSON',
        'Cargando repositorios de GitLab...': 'Chargement des dépôts GitLab...',
        'Cargando proyectos': 'Chargement des projets', 'Cargando repositorio': 'Chargement du dépôt',
        'Preparando tu espacio de trabajo...': 'Préparation de votre espace de travail...',
        'Generando el mapa de ramas del repositorio': 'Création de la carte des branches du dépôt',
        'Abriendo repositorio': 'Ouverture du dépôt', 'Sin conectar': 'Non connecté',
        'Sin descripción': 'Aucune description', 'Cargando directorio...': 'Chargement du répertoire...',
        'Sin cambios de texto.': 'Aucun changement de texte.', 'Sin etiquetas (Tags) creadas.': 'Aucun tag créé.',
        'Archivos Copia': 'Fichiers de sauvegarde', 'Secretos / Passwords': 'Secrets / mots de passe',
        'Otros Proyectos': 'Autres projets', 'Actividad reciente': 'Activité récente',
        'Acceso rápido por entorno': 'Accès rapide par environnement', 'Filtrar...': 'Filtrer...',
        'Salud ≥85%': 'Santé ≥85%', 'Obsoleto': 'Obsolète', 'Revisión pendiente': 'Revue en attente',
        'Asignadas a usted': 'Assignées à vous', 'Incidencias / Tareas': 'Incidents / tâches',
        'Abiertas en repos': 'Ouvertes dans les dépôts', 'Activos al día:': 'Environnements sains :',
        'Peso / Binarios:': 'Taille / binaires :', 'Copias:': 'Copies :', 'Passwords:': 'Mots de passe :',
        'Aplicación': 'Application', 'PROD (_Production)': 'PROD (_Production)',
        'VAL (_Validation)': 'VAL (_Validation)', 'LEGACY (Obsoletos)': 'LEGACY (Obsolètes)',
        'Sin aplicaciones en la matriz.': 'Aucune application dans la matrice.',
        'Todos los repositorios': 'Tous les dépôts', 'Cancelar': 'Annuler',
        'Analizar selección': 'Analyser la sélection', 'Elegir / Vincular caché': 'Choisir / lier le cache',
        'Guardar caché': 'Enregistrer le cache', 'Caché: vacía': 'Cache : vide',
        'Filtrar por archivo, patrón o repositorio...': 'Filtrer par fichier, motif ou dépôt...',
        'Repositorio': 'Dépôt', 'Archivo Copia Detectado': 'Fichier de sauvegarde détecté',
        'Patrón': 'Motif', 'Archivo Base Original': 'Fichier source original', 'Acciones': 'Actions',
        'Detector de Usuarios y Contraseñas Hardcodeados': 'Détecteur d’identifiants codés en dur',
        'Escanear credenciales': 'Rechercher des identifiants', 'Guardar en caché JSON': 'Enregistrer dans le cache JSON',
        'Filtrar por archivo, tipo o usuario...': 'Filtrer par fichier, type ou utilisateur...',
        'Archivo y Línea': 'Fichier et ligne', 'Tipo Detectado': 'Type détecté',
        'Fragmento (Enmascarado)': 'Extrait (masqué)', 'Acción': 'Action',
        'Otros Proyectos / Utilidades': 'Autres projets / utilitaires',
        'Actividad Reciente y Vigilancia Crítica': 'Activité récente et surveillance critique',
        'Mostrar últimos': 'Afficher les derniers', 'Pendiente': 'En attente',
        'Volver a Matriz de Entornos': 'Retour à la matrice', 'Clonar con Git': 'Cloner avec Git',
        'Abrir en GitLab': 'Ouvrir dans GitLab', 'README y Docs': 'README et documentation',
        'Modificaciones': 'Modifications', 'Archivos': 'Fichiers', 'Tags': 'Tags',
        'Documentos:': 'Documents :', 'Buscar archivo...': 'Rechercher un fichier...',
        'Todo el repo': 'Tout le dépôt', 'Carpeta actual': 'Dossier actuel',
        'Limpiar': 'Effacer', 'Nombre / Ruta': 'Nom / chemin', 'Tipo': 'Type',
        'Copiar': 'Copier', 'Volver a la carpeta': 'Retour au dossier',
        'Conexión GitLab': 'Connexion GitLab', 'Cerrar información': 'Fermer les informations',
        'Guardar y Sincronizar': 'Enregistrer et synchroniser', 'API y Repositorios': 'API et dépôts',
        'URL de instancia GitLab': 'URL de l’instance GitLab',
        'IDs de Proyectos Monitoreados': 'IDs des projets surveillés', '+ Añadir ID': '+ Ajouter un ID',
        'Crear proyectos demo en GitLab': 'Créer des projets de démonstration dans GitLab',
        'Elegir y Vincular': 'Choisir et lier', 'Crear nuevo JSON': 'Créer un nouveau JSON',
        'Descargar copia': 'Télécharger une copie', 'Sin vincular': 'Non lié',
        'Elegir y Vincular Caché': 'Choisir et lier le cache', 'Crear / Guardar Caché': 'Créer / enregistrer le cache',
        'Asistente GitLab & Buscador': 'Assistant GitLab et recherche',
        'En línea · Índice caché + búsqueda en vivo': 'En ligne · Index du cache + recherche en direct',
        'Puedes empezar por aquí': 'Vous pouvez commencer ici', '¿Qué puedo hacer?': 'Que puis-je faire ?',
        'Conexión y token': 'Connexion et jeton', 'Buscar secretos': 'Rechercher des secrets',
        'Encontrar archivos': 'Trouver des fichiers', 'Analizar repos': 'Analyser les dépôts',
        'Escribe una duda o busca un archivo...': 'Posez une question ou recherchez un fichier...',
        'Pausar': 'Pause', 'Volver': 'Précédent', 'Siguiente': 'Suivant', 'Finalizar': 'Terminer',
        'Cerrar tour': 'Fermer la visite', 'Error': 'Erreur',
        'copia': 'copie', 'copias': 'copies', 'hallazgos': 'résultats', 'archivos': 'fichiers',
        'entornos': 'environnements', 'Paso': 'Étape', 'de': 'sur',
        'Información de conexión GitLab': 'Informations de connexion GitLab',
        'Usuario conectado en GitLab': 'Utilisateur connecté à GitLab',
        'Asistente y Buscador Global': 'Assistant et recherche globale',
        'Minimizar chat': 'Réduire le chat', 'Cerrar y limpiar conversación': 'Fermer et effacer la conversation',
        'Buscar repos, archivos o texto de código...': 'Rechercher des dépôts, fichiers ou du code...',
        'Ver progreso del análisis': 'Voir la progression de l’analyse',
        'Abrir vista de Auditoría': 'Ouvrir la vue d’audit', 'Buscar mientras analiza': 'Rechercher pendant l’analyse',
        'Contraer / Expandir': 'Réduire / développer', 'Añadir ID': 'Ajouter un ID',
        'Selecciona un idioma': 'Choisir une langue'
    },
    de: {
        'Opciones': 'Optionen', 'Conexión y repositorios': 'Verbindung und Repositories',
        'Archivos JSON Locales': 'Lokale JSON-Dateien', 'Sincronizar': 'Jetzt synchronisieren', 'Sincronizado': 'Synchronisiert',
        'Continuar tour': 'Tour fortsetzen',
        'Resumen de sincronización': 'Synchronisierungsübersicht', 'Iniciar tour guiado': 'Geführte Tour starten',
        'Repetir desde el inicio': 'Tour neu starten', 'Idioma': 'Sprache', 'Tema de color': 'Farbschema',
        'Cambiar a tema claro': 'Zum hellen Design wechseln', 'Cambiar a tema oscuro': 'Zum dunklen Design wechseln',
        'Abrir opciones': 'Optionen öffnen', 'Opciones de GitLab REMO': 'GitLab REMO Optionen',
        'Preferencias': 'Einstellungen', 'Herramientas': 'Werkzeuge', 'Oscuro / Claro': 'HELL / DUNKEL',
        'Su trabajo': 'Ihr Arbeitsbereich',
        'Matriz de Entornos': 'Umgebungsmatrix', 'Matriz de entornos': 'Umgebungsmatrix',
        'Salud activa de entornos productivos, almacenamiento, binarios y auditoría de código': 'Aktueller Zustand der Produktionsumgebungen, des Speichers, der Binärdateien und der Codeprüfungen',
        'Auditoría de Archivos Copia y Comparador Diff': 'Sicherungsdatei-Prüfung und Diff-Vergleich',
        'Caché local con índice rápido de búsqueda y auto-limpieza de archivos eliminados.': 'Lokaler Cache mit schnellem Suchindex und automatischer Bereinigung gelöschter Dateien.',
        'Escanea cadenas de conexión (': 'Durchsucht Verbindungszeichenfolgen (',
        'Repositorios auxiliares, archivados anuales y herramientas fuera de la matriz principal': 'Zusätzliche Repositories, Jahresarchive und Werkzeuge außerhalb der Hauptmatrix',
        'Historial cronológico de backups y alertas por modificación de archivos sensibles': 'Chronologischer Sicherungsverlauf und Warnungen bei Änderungen an sensiblen Dateien',
        'Configuración de Conexión y Archivos JSON': 'Einstellungen für Verbindung und JSON-Dateien',
        'Cargando repositorios de GitLab...': 'GitLab-Repositories werden geladen...',
        'Cargando proyectos': 'Projekte werden geladen', 'Cargando repositorio': 'Repository wird geladen',
        'Preparando tu espacio de trabajo...': 'Arbeitsbereich wird vorbereitet...',
        'Generando el mapa de ramas del repositorio': 'Repository-Zweigkarte wird erstellt',
        'Abriendo repositorio': 'Repository wird geöffnet', 'Sin conectar': 'Nicht verbunden',
        'Sin descripción': 'Keine Beschreibung', 'Cargando directorio...': 'Verzeichnis wird geladen...',
        'Sin cambios de texto.': 'Keine Textänderungen.', 'Sin etiquetas (Tags) creadas.': 'Keine Tags erstellt.',
        'Archivos Copia': 'Sicherungsdateien', 'Secretos / Passwords': 'Geheimnisse / Passwörter',
        'Otros Proyectos': 'Weitere Projekte', 'Actividad reciente': 'Letzte Aktivitäten',
        'Acceso rápido por entorno': 'Schnellzugriff nach Umgebung', 'Filtrar...': 'Filtern...',
        'Salud ≥85%': 'Zustand ≥85%', 'Obsoleto': 'Veraltet', 'Revisión pendiente': 'Ausstehende Überprüfung',
        'Asignadas a usted': 'Ihnen zugewiesen', 'Incidencias / Tareas': 'Probleme / Aufgaben',
        'Abiertas en repos': 'In Repositories offen', 'Activos al día:': 'Aktuelle Umgebungen:',
        'Peso / Binarios:': 'Größe / Binärdateien:', 'Copias:': 'Kopien:', 'Passwords:': 'Passwörter:',
        'Aplicación': 'Anwendung', 'PROD (_Production)': 'PROD (_Production)',
        'VAL (_Validation)': 'VAL (_Validation)', 'LEGACY (Obsoletos)': 'LEGACY (Veraltet)',
        'Sin aplicaciones en la matriz.': 'Keine Anwendungen in der Matrix.',
        'Todos los repositorios': 'Alle Repositories', 'Cancelar': 'Abbrechen',
        'Analizar selección': 'Auswahl analysieren', 'Elegir / Vincular caché': 'Cache auswählen / verknüpfen',
        'Guardar caché': 'Cache speichern', 'Caché: vacía': 'Cache: leer',
        'Filtrar por archivo, patrón o repositorio...': 'Nach Datei, Muster oder Repository filtern...',
        'Repositorio': 'Repository', 'Archivo Copia Detectado': 'Erkannte Sicherungsdatei',
        'Patrón': 'Muster', 'Archivo Base Original': 'Originale Quelldatei', 'Acciones': 'Aktionen',
        'Detector de Usuarios y Contraseñas Hardcodeados': 'Erkennung fest codierter Benutzer und Passwörter',
        'Escanear credenciales': 'Anmeldedaten suchen', 'Guardar en caché JSON': 'Im JSON-Cache speichern',
        'Filtrar por archivo, tipo o usuario...': 'Nach Datei, Typ oder Benutzer filtern...',
        'Archivo y Línea': 'Datei und Zeile', 'Tipo Detectado': 'Erkannter Typ',
        'Fragmento (Enmascarado)': 'Auszug (maskiert)', 'Acción': 'Aktion',
        'Otros Proyectos / Utilidades': 'Weitere Projekte / Dienstprogramme',
        'Actividad Reciente y Vigilancia Crítica': 'Letzte Aktivitäten und kritische Überwachung',
        'Mostrar últimos': 'Letzte anzeigen', 'Pendiente': 'Ausstehend',
        'Volver a Matriz de Entornos': 'Zurück zur Umgebungsmatrix', 'Clonar con Git': 'Mit Git klonen',
        'Abrir en GitLab': 'In GitLab öffnen', 'README y Docs': 'README und Dokumentation',
        'Modificaciones': 'Änderungen', 'Archivos': 'Dateien', 'Tags': 'Tags',
        'Documentos:': 'Dokumente:', 'Buscar archivo...': 'Datei suchen...',
        'Todo el repo': 'Gesamtes Repository', 'Carpeta actual': 'Aktueller Ordner',
        'Limpiar': 'Leeren', 'Nombre / Ruta': 'Name / Pfad', 'Tipo': 'Typ',
        'Copiar': 'Kopieren', 'Volver a la carpeta': 'Zurück zum Ordner',
        'Conexión GitLab': 'GitLab-Verbindung', 'Cerrar información': 'Informationen schließen',
        'Guardar y Sincronizar': 'Speichern und synchronisieren', 'API y Repositorios': 'API und Repositories',
        'URL de instancia GitLab': 'GitLab-Instanz-URL',
        'IDs de Proyectos Monitoreados': 'IDs überwachter Projekte', '+ Añadir ID': '+ ID hinzufügen',
        'Crear proyectos demo en GitLab': 'Demo-Projekte in GitLab erstellen',
        'Elegir y Vincular': 'Auswählen und verknüpfen', 'Crear nuevo JSON': 'Neues JSON erstellen',
        'Descargar copia': 'Kopie herunterladen', 'Sin vincular': 'Nicht verknüpft',
        'Elegir y Vincular Caché': 'Cache auswählen und verknüpfen', 'Crear / Guardar Caché': 'Cache erstellen / speichern',
        'Asistente GitLab & Buscador': 'GitLab-Assistent und Suche',
        'En línea · Índice caché + búsqueda en vivo': 'Online · Cache-Index + Live-Suche',
        'Puedes empezar por aquí': 'Hier können Sie beginnen', '¿Qué puedo hacer?': 'Was kann ich tun?',
        'Conexión y token': 'Verbindung und Token', 'Buscar secretos': 'Geheimnisse suchen',
        'Encontrar archivos': 'Dateien finden', 'Analizar repos': 'Repositories analysieren',
        'Escribe una duda o busca un archivo...': 'Frage stellen oder Datei suchen...',
        'Pausar': 'Pause', 'Volver': 'Zurück', 'Siguiente': 'Weiter', 'Finalizar': 'Beenden',
        'Cerrar tour': 'Tour schließen', 'Error': 'Fehler',
        'copia': 'Kopie', 'copias': 'Kopien', 'hallazgos': 'Fundstellen', 'archivos': 'Dateien',
        'entornos': 'Umgebungen', 'Paso': 'Schritt', 'de': 'von',
        'Información de conexión GitLab': 'GitLab-Verbindungsinformationen',
        'Usuario conectado en GitLab': 'Bei GitLab angemeldeter Benutzer',
        'Asistente y Buscador Global': 'Assistent und globale Suche',
        'Minimizar chat': 'Chat minimieren', 'Cerrar y limpiar conversación': 'Chat schließen und Verlauf löschen',
        'Buscar repos, archivos o texto de código...': 'Repositories, Dateien oder Code durchsuchen...',
        'Ver progreso del análisis': 'Analysefortschritt anzeigen',
        'Abrir vista de Auditoría': 'Prüfansicht öffnen', 'Buscar mientras analiza': 'Während der Analyse suchen',
        'Contraer / Expandir': 'Einklappen / ausklappen', 'Añadir ID': 'ID hinzufügen',
        'Selecciona un idioma': 'Sprache auswählen'
    },
    hi: {
        'Opciones': 'विकल्प', 'Conexión y repositorios': 'कनेक्शन और रिपॉज़िटरी',
        'Archivos JSON Locales': 'स्थानीय JSON फ़ाइलें', 'Sincronizar': 'अभी सिंक करें', 'Sincronizado': 'सिंक पूरा',
        'Continuar tour': 'टूर जारी रखें',
        'Resumen de sincronización': 'सिंक सारांश', 'Iniciar tour guiado': 'निर्देशित टूर शुरू करें',
        'Repetir desde el inicio': 'टूर फिर से शुरू करें', 'Idioma': 'भाषा', 'Tema de color': 'रंग थीम',
        'Cambiar a tema claro': 'लाइट थीम पर जाएँ', 'Cambiar a tema oscuro': 'डार्क थीम पर जाएँ',
        'Abrir opciones': 'विकल्प खोलें', 'Opciones de GitLab REMO': 'GitLab REMO विकल्प',
        'Preferencias': 'प्राथमिकताएँ', 'Herramientas': 'टूल', 'Oscuro / Claro': 'लाइट / डार्क',
        'Su trabajo': 'आपका कार्यक्षेत्र',
        'Matriz de Entornos': 'एनवायरनमेंट मैट्रिक्स', 'Matriz de entornos': 'एनवायरनमेंट मैट्रिक्स',
        'Salud activa de entornos productivos, almacenamiento, binarios y auditoría de código': 'प्रोडक्शन एनवायरनमेंट, स्टोरेज, बाइनरी और कोड ऑडिट की स्थिति',
        'Auditoría de Archivos Copia y Comparador Diff': 'बैकअप फ़ाइल ऑडिट और डिफ़ तुलना',
        'Caché local con índice rápido de búsqueda y auto-limpieza de archivos eliminados.': 'तेज़ खोज इंडेक्स और हटाई गई फ़ाइलों की स्वचालित सफ़ाई वाला स्थानीय कैश।',
        'Escanea cadenas de conexión (': 'कनेक्शन स्ट्रिंग स्कैन करता है (',
        'Repositorios auxiliares, archivados anuales y herramientas fuera de la matriz principal': 'मुख्य मैट्रिक्स से बाहर सहायक रिपॉज़िटरी, वार्षिक संग्रह और टूल',
        'Historial cronológico de backups y alertas por modificación de archivos sensibles': 'बैकअप का क्रमवार इतिहास और संवेदनशील फ़ाइलों में बदलाव की चेतावनी',
        'Configuración de Conexión y Archivos JSON': 'कनेक्शन और JSON फ़ाइल सेटिंग',
        'Cargando repositorios de GitLab...': 'GitLab रिपॉज़िटरी लोड हो रही हैं...',
        'Cargando proyectos': 'प्रोजेक्ट लोड हो रहे हैं', 'Cargando repositorio': 'रिपॉज़िटरी लोड हो रही है',
        'Preparando tu espacio de trabajo...': 'आपका कार्यक्षेत्र तैयार हो रहा है...',
        'Generando el mapa de ramas del repositorio': 'रिपॉज़िटरी ब्रांच मैप बनाया जा रहा है',
        'Abriendo repositorio': 'रिपॉज़िटरी खुल रही है', 'Sin conectar': 'कनेक्ट नहीं है',
        'Sin descripción': 'कोई विवरण नहीं', 'Cargando directorio...': 'डायरेक्टरी लोड हो रही है...',
        'Sin cambios de texto.': 'कोई टेक्स्ट बदलाव नहीं।', 'Sin etiquetas (Tags) creadas.': 'कोई टैग नहीं बनाया गया।',
        'Archivos Copia': 'बैकअप फ़ाइलें', 'Secretos / Passwords': 'सीक्रेट / पासवर्ड',
        'Otros Proyectos': 'अन्य प्रोजेक्ट', 'Actividad reciente': 'हाल की गतिविधि',
        'Acceso rápido por entorno': 'एनवायरनमेंट के अनुसार त्वरित पहुँच', 'Filtrar...': 'फ़िल्टर करें...',
        'Salud ≥85%': 'स्वास्थ्य ≥85%', 'Obsoleto': 'पुराना', 'Revisión pendiente': 'समीक्षा लंबित',
        'Asignadas a usted': 'आपको असाइन किए गए', 'Incidencias / Tareas': 'समस्याएँ / कार्य',
        'Abiertas en repos': 'रिपॉज़िटरी में खुले', 'Activos al día:': 'स्वस्थ एनवायरनमेंट:',
        'Peso / Binarios:': 'आकार / बाइनरी:', 'Copias:': 'प्रतियाँ:', 'Passwords:': 'पासवर्ड:',
        'Aplicación': 'एप्लिकेशन', 'PROD (_Production)': 'PROD (_Production)',
        'VAL (_Validation)': 'VAL (_Validation)', 'LEGACY (Obsoletos)': 'LEGACY (पुराने)',
        'Sin aplicaciones en la matriz.': 'मैट्रिक्स में कोई एप्लिकेशन नहीं है।',
        'Todos los repositorios': 'सभी रिपॉज़िटरी', 'Cancelar': 'रद्द करें',
        'Analizar selección': 'चयन स्कैन करें', 'Elegir / Vincular caché': 'कैश चुनें / लिंक करें',
        'Guardar caché': 'कैश सेव करें', 'Caché: vacía': 'कैश: खाली',
        'Filtrar por archivo, patrón o repositorio...': 'फ़ाइल, पैटर्न या रिपॉज़िटरी से फ़िल्टर करें...',
        'Repositorio': 'रिपॉज़िटरी', 'Archivo Copia Detectado': 'बैकअप फ़ाइल मिली',
        'Patrón': 'पैटर्न', 'Archivo Base Original': 'मूल स्रोत फ़ाइल', 'Acciones': 'कार्रवाइयाँ',
        'Detector de Usuarios y Contraseñas Hardcodeados': 'हार्डकोड किए गए उपयोगकर्ता और पासवर्ड डिटेक्टर',
        'Escanear credenciales': 'क्रेडेंशियल स्कैन करें', 'Guardar en caché JSON': 'JSON कैश में सेव करें',
        'Filtrar por archivo, tipo o usuario...': 'फ़ाइल, प्रकार या उपयोगकर्ता से फ़िल्टर करें...',
        'Archivo y Línea': 'फ़ाइल और पंक्ति', 'Tipo Detectado': 'पहचाना गया प्रकार',
        'Fragmento (Enmascarado)': 'अंश (छिपाया गया)', 'Acción': 'कार्रवाई',
        'Otros Proyectos / Utilidades': 'अन्य प्रोजेक्ट / उपयोगिताएँ',
        'Actividad Reciente y Vigilancia Crítica': 'हाल की गतिविधि और महत्वपूर्ण निगरानी',
        'Mostrar últimos': 'हाल के दिखाएँ', 'Pendiente': 'लंबित',
        'Volver a Matriz de Entornos': 'एनवायरनमेंट मैट्रिक्स पर वापस जाएँ', 'Clonar con Git': 'Git से क्लोन करें',
        'Abrir en GitLab': 'GitLab में खोलें', 'README y Docs': 'README और दस्तावेज़',
        'Modificaciones': 'बदलाव', 'Archivos': 'फ़ाइलें', 'Tags': 'टैग',
        'Documentos:': 'दस्तावेज़:', 'Buscar archivo...': 'फ़ाइल खोजें...',
        'Todo el repo': 'पूरी रिपॉज़िटरी', 'Carpeta actual': 'वर्तमान फ़ोल्डर',
        'Limpiar': 'साफ़ करें', 'Nombre / Ruta': 'नाम / पथ', 'Tipo': 'प्रकार',
        'Copiar': 'कॉपी करें', 'Volver a la carpeta': 'फ़ोल्डर पर वापस जाएँ',
        'Conexión GitLab': 'GitLab कनेक्शन', 'Cerrar información': 'जानकारी बंद करें',
        'Guardar y Sincronizar': 'सेव और सिंक करें', 'API y Repositorios': 'API और रिपॉज़िटरी',
        'URL de instancia GitLab': 'GitLab इंस्टेंस URL',
        'IDs de Proyectos Monitoreados': 'मॉनिटर किए गए प्रोजेक्ट IDs', '+ Añadir ID': '+ ID जोड़ें',
        'Crear proyectos demo en GitLab': 'GitLab में डेमो प्रोजेक्ट बनाएँ',
        'Elegir y Vincular': 'चुनें और लिंक करें', 'Crear nuevo JSON': 'नया JSON बनाएँ',
        'Descargar copia': 'कॉपी डाउनलोड करें', 'Sin vincular': 'लिंक नहीं है',
        'Elegir y Vincular Caché': 'कैश चुनें और लिंक करें', 'Crear / Guardar Caché': 'कैश बनाएँ / सेव करें',
        'Asistente GitLab & Buscador': 'GitLab सहायक और खोज',
        'En línea · Índice caché + búsqueda en vivo': 'ऑनलाइन · कैश इंडेक्स + लाइव खोज',
        'Puedes empezar por aquí': 'यहाँ से शुरू करें', '¿Qué puedo hacer?': 'मैं क्या कर सकता हूँ?',
        'Conexión y token': 'कनेक्शन और टोकन', 'Buscar secretos': 'सीक्रेट खोजें',
        'Encontrar archivos': 'फ़ाइलें खोजें', 'Analizar repos': 'रिपॉज़िटरी स्कैन करें',
        'Escribe una duda o busca un archivo...': 'सवाल पूछें या फ़ाइल खोजें...',
        'Pausar': 'रोकें', 'Volver': 'पिछला', 'Siguiente': 'अगला', 'Finalizar': 'समाप्त करें',
        'Cerrar tour': 'टूर बंद करें', 'Error': 'त्रुटि',
        'copia': 'कॉपी', 'copias': 'प्रतियाँ', 'hallazgos': 'खोजें', 'archivos': 'फ़ाइलें',
        'entornos': 'एनवायरनमेंट', 'Paso': 'चरण', 'de': 'में से',
        'Información de conexión GitLab': 'GitLab कनेक्शन जानकारी',
        'Usuario conectado en GitLab': 'GitLab में लॉग इन उपयोगकर्ता',
        'Asistente y Buscador Global': 'सहायक और वैश्विक खोज',
        'Minimizar chat': 'चैट छोटा करें', 'Cerrar y limpiar conversación': 'चैट बंद करें और बातचीत मिटाएँ',
        'Buscar repos, archivos o texto de código...': 'रिपॉज़िटरी, फ़ाइलें या कोड खोजें...',
        'Ver progreso del análisis': 'स्कैन प्रगति देखें',
        'Abrir vista de Auditoría': 'ऑडिट दृश्य खोलें', 'Buscar mientras analiza': 'स्कैन के दौरान खोजें',
        'Contraer / Expandir': 'समेटें / फैलाएँ', 'Añadir ID': 'ID जोड़ें',
        'Selecciona un idioma': 'भाषा चुनें'
    }
};

let currentAppLanguage = 'es';
let currentAppTheme = 'dark';
let appLanguageObserver = null;
const translatedTextNodes = new WeakMap();
const translatedAttributes = new WeakMap();
const APP_LANGUAGE_LABELS = {
    es: { name: 'Español', flag: '<svg viewBox="0 0 24 16"><path fill="#AA151B" d="M0 0h24v16H0z"/><path fill="#F1BF00" d="M0 4h24v8H0z"/></svg>' },
    en: { name: 'English', flag: '<svg viewBox="0 0 24 16"><path fill="#012169" d="M0 0h24v16H0z"/><path stroke="#fff" stroke-width="4" d="m0 0 24 16M24 0 0 16"/><path stroke="#C8102E" stroke-width="1.5" d="m0 0 24 16M24 0 0 16"/><path stroke="#fff" stroke-width="7" d="M12 0v16M0 8h24"/><path stroke="#C8102E" stroke-width="3" d="M12 0v16M0 8h24"/></svg>' },
    fr: { name: 'Français', flag: '<svg viewBox="0 0 24 16"><path fill="#002395" d="M0 0h8v16H0z"/><path fill="#fff" d="M8 0h8v16H8z"/><path fill="#ED2939" d="M16 0h8v16h-8z"/></svg>' },
    de: { name: 'Deutsch', flag: '<svg viewBox="0 0 24 16"><path d="M0 0h24v5.34H0z"/><path fill="#DD0000" d="M0 5.33h24v5.34H0z"/><path fill="#FFCE00" d="M0 10.66h24V16H0z"/></svg>' },
    hi: { name: 'हिन्दी', flag: '<svg viewBox="0 0 24 16"><path fill="#FF9933" d="M0 0h24v5.34H0z"/><path fill="#fff" d="M0 5.33h24v5.34H0z"/><path fill="#138808" d="M0 10.66h24V16H0z"/><circle cx="12" cy="8" r="1.65" fill="none" stroke="#000080" stroke-width=".45"/><path stroke="#000080" stroke-width=".25" d="M12 6.35v3.3m-1.65-1.65h3.3m-2.82-1.17 2.34 2.34m0-2.34-2.34 2.34"/></svg>' }
};
const APP_DYNAMIC_CONTENT_SELECTOR = [
    '#sidebarRepoList', '#matrixTableBody', '#copiesSummaryByRepo', '#copiesAuditTableBody',
    '#secretsAuditTableBody', '#otherProjectsGrid', '#recentActivityFeed', '#fileTreeBody',
    '#projectCopiesList', '#commitsList', '#tagsList', '#readmeContainer', '#viewerFileContent',
    '#fileBreadcrumbs', '#inspName', '#inspNamespace', '#inspDescription', '#currentUserName',
    '#viewerFileName', '#helpBotMessages'
].join(',');

function isAppContentDynamic(node) {
    const element = node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
    return Boolean(element && element.closest(APP_DYNAMIC_CONTENT_SELECTOR));
}

function getAppTranslation(source) {
    const dictionary = APP_TRANSLATIONS[currentAppLanguage] || {};
    if (dictionary[source]) return dictionary[source];

    let match = source.match(/^Todos los repositorios \((\d+)\)$/);
    if (match) return `${dictionary['Todos los repositorios'] || 'Todos los repositorios'} (${match[1]})`;
    match = source.match(/^(\d+) (archivos|hallazgos|entornos|copias|copia)$/);
    if (match) return `${match[1]} ${dictionary[match[2]] || match[2]}`;
    match = source.match(/^Paso (\d+) de (\d+)$/);
    if (match) return `${dictionary.Paso || 'Paso'} ${match[1]} ${dictionary.de || 'de'} ${match[2]}`;
    match = source.match(/^(\d+) de (\d+)$/);
    if (match) return `${match[1]} ${dictionary.de || 'de'} ${match[2]}`;
    match = source.match(/^Cargando repositorio (\d+) de (\d+)(…|\.{3})$/);
    if (match) return `${dictionary['Cargando repositorio'] || 'Cargando repositorio'} ${match[1]} ${dictionary.de || 'de'} ${match[2]}${match[3]}`;
    return source;
}

function translateAppNode(node) {
    if (isAppContentDynamic(node)) return;
    const previous = translatedTextNodes.get(node);
    const source = previous && node.nodeValue === previous.translated
        ? previous.source
        : node.nodeValue;
    if (!source.trim()) return;
    const leading = source.match(/^\s*/)[0];
    const trailing = source.match(/\s*$/)[0];
    const translated = `${leading}${getAppTranslation(source.trim())}${trailing}`;
    translatedTextNodes.set(node, { source, translated });
    if (node.nodeValue !== translated) node.nodeValue = translated;
}

function translateAppAttribute(element, attribute) {
    if (isAppContentDynamic(element)) return;
    const previous = translatedAttributes.get(element) || {};
    const state = previous[attribute];
    const value = element.getAttribute(attribute);
    const source = state && value === state.translated ? state.source : value;
    const translated = getAppTranslation(source);
    previous[attribute] = { source, translated };
    translatedAttributes.set(element, previous);
    if (value !== translated) element.setAttribute(attribute, translated);
}

function translateAppTree(root) {
    if (root.nodeType === Node.TEXT_NODE) {
        translateAppNode(root);
        return;
    }
    const elements = [];
    if (root.nodeType === Node.ELEMENT_NODE) elements.push(root);
    if (root.querySelectorAll) elements.push(...root.querySelectorAll('[placeholder], [title], [aria-label]'));
    elements.filter(element => !isAppContentDynamic(element)).forEach(element => {
        ['placeholder', 'title', 'aria-label'].forEach(attribute => {
            if (element.hasAttribute(attribute)) translateAppAttribute(element, attribute);
        });
    });

    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let textNode;
    while ((textNode = walker.nextNode())) translateAppNode(textNode);
}

function persistAppPreferences() {
    try {
        localStorage.setItem(APP_PREFERENCES_KEY, JSON.stringify({
            language: currentAppLanguage,
            theme: currentAppTheme
        }));
    } catch (error) {
        console.error('No se pudieron guardar las preferencias de idioma y tema:', error);
        if (typeof showToast === 'function') showToast('No se pudieron guardar las preferencias de idioma y tema.');
    }
}

function updateThemeToggleLabel() {
    const button = document.getElementById('themeToggleButton');
    const label = document.getElementById('themeToggleLabel');
    const icon = document.getElementById('themeToggleIcon');
    if (!button || !label || !icon) return;
    const key = currentAppTheme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro';
    const text = getAppTranslation(key);
    label.textContent = text;
    if (label.firstChild) translatedTextNodes.set(label.firstChild, { source: key, translated: text });
    button.title = text;
    button.setAttribute('aria-label', text);
    const attributes = translatedAttributes.get(button) || {};
    attributes.title = { source: key, translated: text };
    attributes['aria-label'] = { source: key, translated: text };
    translatedAttributes.set(button, attributes);
    icon.setAttribute('data-lucide', currentAppTheme === 'dark' ? 'sun' : 'moon');
    if (window.lucide) lucide.createIcons();
}

function updateAppLanguageSelector() {
    const language = APP_LANGUAGE_LABELS[currentAppLanguage];
    const name = document.getElementById('appLanguageName');
    const flag = document.getElementById('appLanguageFlag');
    const control = document.getElementById('appLanguageToggle');
    if (!language || !name || !flag || !control) return;
    name.textContent = language.name;
    flag.innerHTML = language.flag;
    control.setAttribute('aria-label', getAppTranslation('Selecciona un idioma'));
    document.querySelectorAll('#appLanguageMenu [data-language]').forEach(option => {
        const selected = option.dataset.language === currentAppLanguage;
        option.setAttribute('aria-selected', String(selected));
        option.classList.toggle('is-selected', selected);
    });
    document.querySelectorAll('#appLanguageMenu [data-flag-language]').forEach(flagIcon => {
        flagIcon.innerHTML = APP_LANGUAGE_LABELS[flagIcon.dataset.flagLanguage].flag;
    });
    if (window.lucide) lucide.createIcons();
}

function toggleAppLanguageMenu(forceOpen = null) {
    const menu = document.getElementById('appLanguageMenu');
    const button = document.getElementById('appLanguageToggle');
    if (!menu || !button) return;
    const shouldOpen = forceOpen !== null ? forceOpen : menu.classList.contains('panel-closed');
    menu.classList.toggle('panel-open', shouldOpen);
    menu.classList.toggle('panel-closed', !shouldOpen);
    button.setAttribute('aria-expanded', String(shouldOpen));
}

function applyAppTheme(theme) {
    currentAppTheme = theme;
    document.documentElement.dataset.theme = theme;
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.body.classList.toggle('light-theme', theme === 'light');
    updateThemeToggleLabel();
}

function setAppLanguage(language) {
    if (!APP_LANGUAGES.includes(language)) {
        throw new Error(`Idioma no compatible: ${language}`);
    }
    currentAppLanguage = language;
    document.documentElement.lang = language;
    translateAppTree(document.body);
    updateAppLanguageSelector();
    toggleAppLanguageMenu(false);
    updateThemeToggleLabel();
    persistAppPreferences();
}

function toggleAppTheme() {
    const nextTheme = currentAppTheme === 'dark' ? 'light' : 'dark';
    const apply = () => {
        closeTopbarOptions();
        applyAppTheme(nextTheme);
        persistAppPreferences();
    };

    if (document.startViewTransition) {
        const transition = document.startViewTransition(apply);
        const fluidMotion = document.getElementById('themeFluidMotion');
        if (fluidMotion) {
            fluidMotion.beginElement();
            transition.finished.then(
                () => fluidMotion.endElement(),
                () => fluidMotion.endElement()
            );
        }
    } else {
        document.body.classList.add('theme-smooth-fallback');
        apply();
        window.setTimeout(() => document.body.classList.remove('theme-smooth-fallback'), 1900);
    }
}

function initializeAppearancePreferences() {
    let preferences = {};
    try {
        const stored = JSON.parse(localStorage.getItem(APP_PREFERENCES_KEY) || '{}');
        if (stored && typeof stored === 'object' && !Array.isArray(stored)) preferences = stored;
    } catch (error) {
        console.error('No se pudieron leer las preferencias de idioma y tema:', error);
    }

    currentAppLanguage = APP_LANGUAGES.includes(preferences.language) ? preferences.language : 'es';
    const theme = preferences.theme === 'light' ? 'light' : 'dark';
    document.documentElement.lang = currentAppLanguage;
    applyAppTheme(theme);
    translateAppTree(document.body);
    updateAppLanguageSelector();

    if (!appLanguageObserver) {
        appLanguageObserver = new MutationObserver(records => {
            records.forEach(record => {
                if (record.type === 'characterData') {
                    translateAppNode(record.target);
                } else {
                    record.addedNodes.forEach(node => {
                        if (node.nodeType === Node.ELEMENT_NODE || node.nodeType === Node.TEXT_NODE) translateAppTree(node);
                    });
                    if (record.type === 'attributes') translateAppAttribute(record.target, record.attributeName);
                }
            });
        });
        appLanguageObserver.observe(document.body, {
            subtree: true,
            childList: true,
            characterData: true,
            attributes: true,
            attributeFilter: ['placeholder', 'title', 'aria-label']
        });
    }
}
