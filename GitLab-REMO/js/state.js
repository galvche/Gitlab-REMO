// =========================================================================
        // 1. ESTADO GLOBAL Y REGLAS DE AUDITORÍA
        // =========================================================================
        const STORAGE_KEY = 'gitlab_backup_monitor_cfg_v4';
        const COPIES_STORAGE_KEY = 'gitlab_copies_cache_v3';
        const DEFAULT_JSON_FILENAME = 'gitlab-monitor-data.json';
        const DEFAULT_COPIES_FILENAME = 'gitlab-copies-cache.json';

        const CRITICAL_FILE_REGEX = /(web\.config|global\.asa|\.gitlab-ci\.yml|\.env|appsettings\.json|connection|config\.inc\.asp)/i;
        const BINARY_HEAVY_EXT_REGEX = /\.(dll|zip|rar|7z|bak|sql|mdb|accdb|exe|iso|tar|gz)$/i;
        const INDEXABLE_SEARCH_REGEX = /\.(config|asa|asp|aspx|cs|vb|yml|yaml|json|xml|sql|js|ts|py|sh|bat|ps1|md|txt|ini|env)$/i;
        const SECRET_SCAN_EXT_REGEX = /\.(config|asa|asp|aspx|cs|vb|yml|yaml|json|xml|sql|js|ts|py|sh|bat|ps1|ini|env|inc)$/i;

        const SIDEBAR_GROUPS = [
            { key: 'prod',   label: 'PRODUCTION' },
            { key: 'val',    label: 'VALIDATION' },
            { key: 'legacy', label: 'LEGACY'     },
            { key: 'other',  label: 'OTHER'      }
        ];

        let config = { gitlabUrl: 'https://gitlab.com', token: '', projectIds: [], sidebarCollapsed: false, lastSavedAt: null };
        let copiesCacheByProject = {};
        let fileHandle = null, copiesCacheFileHandle = null;
        let recursiveTreeCache = {};
        let demoProjectsLoaded = false;
        let projectsData = [], currentCopiesAuditRows = [], currentSecretsAuditRows = [];
        let currentUser = null;
        let viewMode = 'matrix', selectedProjectId = null, currentTab = 'readme';
        let projectSelectionSequence = 0;
        let currentPath = '', currentFolderItems = [], isRecursiveSearch = true, currentViewerText = '';
        let isScanningCopies = false, isSyncingNow = false, userForcedSearchView = false, syncPendingProjectCount = 0;
