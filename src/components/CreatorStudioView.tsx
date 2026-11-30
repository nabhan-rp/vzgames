import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  Code2,
  Download,
  Edit3,
  FileCode2,
  FileJson,
  FilePlus2,
  Folder,
  FolderOpen,
  Gamepad2,
  Globe,
  Layers,
  Lock,
  Monitor,
  Music,
  Package,
  PanelRightClose,
  PanelRightOpen,
  Play,
  Plus,
  Radio,
  RefreshCw,
  Repeat,
  Save,
  Send,
  Settings,
  ShieldCheck,
  Smartphone,
  Trash2,
  Upload,
  Users,
  Volume2,
  Workflow,
  X,
} from 'lucide-react';
import { getCopy } from '../data/i18n';
import { CREATOR_STARTER_TEMPLATES } from '../data/seedGames';
import type {
  AudienceSegment,
  AuthUser,
  GameCategory,
  GamePublishStatus,
  GameRecord,
  GameRoutingKind,
  Language,
  StandaloneAccessRequestRecord,
  StandaloneAccessStatus,
} from '../types/games';
import {
  MAX_GAME_BUNDLE_BYTES,
  buildRoutingSummary,
  buildSandboxedGameDocument,
  normalizeSlug,
  resolveGameDestination,
  validateGameSlug,
} from '../utils/routingEngine';
import {
  normalizeAudiences,
  toggleAudienceSelection,
} from '../utils/gameRecordMapper';
import { soundEngine } from '../utils/soundEngine';
import {
  MAX_AUDIO_ASSET_BYTES,
  MAX_TOTAL_AUDIO_BYTES,
  compileStudioProjectToBundle,
  createDefaultStudioProject,
  createEntityFromPrefab,
  embedStudioProjectManifest,
  extractStudioProjectManifest,
  mapPlayModeToRecordMultiplayer,
  sanitizeAudioKey,
  stripStudioProjectManifest,
  validateAudioUpload,
  type StudioAudioAsset,
  type StudioAudioCategory,
  type StudioExtraFile,
  type StudioPlayMode,
  type StudioProjectState,
} from '../utils/studioBuilderEngine';
import {
  buildStandaloneHtmlExport,
  buildStudioPwaFiles,
  buildStudioPwaZip,
  sanitizePwaShortName,
  type StudioPwaOrientation,
} from '../utils/studioPwaExporter';
import { AudioMixerControl } from './AudioMixerControl';
import { StudioVisualCanvas } from './studio/StudioVisualCanvas';
import { StudioLogicBlocks } from './studio/StudioLogicBlocks';
import { StandaloneRequestModal } from './studio/StandaloneRequestModal';

interface CreatorStudioViewProps {
  lang: Language;
  user: AuthUser;
  isAdminOwner?: boolean;
  games: GameRecord[];
  getAccessToken: () => Promise<string | null>;
  onOpenSso: () => void;
  onSaveGame: (
    payload: {
      id?: string;
      title: string;
      slug: string;
      subtitle: string;
      description: string;
      routingKind: GameRoutingKind;
      category: GameCategory;
      audiences: AudienceSegment[];
      seniorFriendly: boolean;
      status: GamePublishStatus;
      externalSubdomainUrl?: string;
      sourceHtml: string;
      sourceCss: string;
      sourceJs: string;
      coverTheme: GameRecord['coverTheme'];
      version: string;
      multiplayer?: 'local' | 'online';
      maxPlayers?: number;
    }
  ) => Promise<GameRecord>;
  onDeleteGame: (id: string) => Promise<void>;
  onLaunchGame: (game: GameRecord) => void;
}

type StudioWorkspaceTab = 'visual' | 'logic' | 'code' | 'settings';

const PLAY_MODE_META: {
  id: StudioPlayMode;
  labelId: string;
  labelEn: string;
  descId: string;
  descEn: string;
}[] = [
  {
    id: 'solo',
    labelId: 'Solo',
    labelEn: 'Solo',
    descId: '1 Pemain di browser (keyboard / sentuh).',
    descEn: '1 Player in browser (keyboard / touch).',
  },
  {
    id: 'local',
    labelId: 'Lokal 2P',
    labelEn: 'Local 2P',
    descId: 'Pass & Play atau 2 pemain di 1 perangkat (WASD + Panah).',
    descEn: 'Pass & Play or 2 players on 1 device (WASD + Arrows).',
  },
  {
    id: 'online',
    labelId: 'Online',
    labelEn: 'Online',
    descId: 'Room Multiplayer Real-Time (Host SSO + Kode Akses 6 digit).',
    descEn: 'Real-Time Online Room (Host SSO + 6-char Access Code).',
  },
  {
    id: 'triple',
    labelId: 'Triple Mode',
    labelEn: 'Triple Mode',
    descId: 'Mendukung Solo, Lokal 2P, sekaligus Room Multiplayer Online.',
    descEn: 'Supports Solo, Local 2P, and Online Multiplayer Room.',
  },
];

const AUDIO_CATEGORY_LABELS: Record<
  StudioAudioCategory,
  { id: string; en: string; short: string }
> = {
  sfx: { id: 'SFX Aksi & Animasi', en: 'Action & Animation SFX', short: 'SFX' },
  bgm: { id: 'Backsound / BGM', en: 'Backsound / BGM', short: 'BGM' },
  ui: { id: 'Klik Tombol (UI)', en: 'Button Click (UI)', short: 'UI' },
  ambient: { id: 'Suasana / Ambient', en: 'Ambient Loop', short: 'AMB' },
};

export function CreatorStudioView({
  lang,
  user,
  isAdminOwner = false,
  games,
  getAccessToken,
  onOpenSso,
  onSaveGame,
  onDeleteGame,
  onLaunchGame,
}: CreatorStudioViewProps) {
  const t = getCopy(lang);
  const [mode, setMode] = useState<'list' | 'editor'>('list');
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [workspaceTab, setWorkspaceTab] = useState<StudioWorkspaceTab>('visual');
  const [selectedFilePath, setSelectedFilePath] = useState<string>('src/game.js');
  const [selectedEntityId, setSelectedEntityId] = useState<string | null>('ent-p1');
  const [showPreviewPane, setShowPreviewPane] = useState(true);
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [previewNonce, setPreviewNonce] = useState(1);

  // Collapsible Folder Tree State
  const [openFolders, setOpenFolders] = useState({
    src: true,
    scenes: true,
    logic: true,
    audio: true,
  });

  // New extra file prompt state
  const [showNewFileRow, setShowNewFileRow] = useState(false);
  const [newFileName, setNewFileName] = useState('src/helpers.js');

  // Audio upload state
  const [uploadAudioCategory, setUploadAudioCategory] = useState<StudioAudioCategory>('sfx');
  const [audioUploadNotice, setAudioUploadNotice] = useState('');

  // Project Visual + Logic + Audio + Extra Files State
  const [project, setProject] = useState<StudioProjectState>(() =>
    createDefaultStudioProject('triple')
  );

  // Metadata Form State — ALWAYS defaults to 'mini' (/play/$slug) for Cloudflare SSL safety
  const [title, setTitle] = useState('Arena Komunitas VZ');
  const [slug, setSlug] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [description, setDescription] = useState('');
  const [routingKind, setRoutingKind] = useState<GameRoutingKind>('mini');
  const [category, setCategory] = useState<GameCategory>('arcade_reflex');
  const [audiences, setAudiences] = useState<AudienceSegment[]>(['all_ages', 'kids', 'teens', 'adults', 'seniors']);
  const [seniorFriendly, setSeniorFriendly] = useState(false);
  const [status, setStatus] = useState<GamePublishStatus>('published');
  const [externalSubdomainUrl, setExternalSubdomainUrl] = useState('');
  const [coverTheme, setCoverTheme] = useState<GameRecord['coverTheme']>('cobalt');
  const [version, setVersion] = useState('1.0.0');

  // Standalone Access Policy State (Admin Owner + Whitelist)
  const [standaloneAccess, setStandaloneAccess] = useState<StandaloneAccessStatus>({
    canPublishStandalone: isAdminOwner,
    source: isAdminOwner ? 'admin' : 'none',
    myRequests: [],
  });
  const [standaloneModalTarget, setStandaloneModalTarget] = useState<{
    gameId?: string;
    gameTitle: string;
    gameSlug: string;
  } | null>(null);

  const canPublishStandalone = isAdminOwner || standaloneAccess.canPublishStandalone;

  useEffect(() => {
    let active = true;
    if (!user.isAuthenticated) {
      setStandaloneAccess({
        canPublishStandalone: false,
        source: 'none',
        myRequests: [],
      });
      return;
    }

    const loadAccess = async () => {
      try {
        const token = await getAccessToken();
        if (!token || !active) return;
        const res = await fetch('/api/standalone-access', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok || !active) return;
        const data = (await res.json().catch(() => ({}))) as Partial<StandaloneAccessStatus>;
        if (!active) return;
        setStandaloneAccess({
          canPublishStandalone: Boolean(data.canPublishStandalone) || isAdminOwner,
          source:
            data.source === 'admin' || data.source === 'whitelist'
              ? data.source
              : isAdminOwner
              ? 'admin'
              : 'none',
          myRequests: Array.isArray(data.myRequests) ? data.myRequests : [],
        });
      } catch {
        if (!active) return;
        setStandaloneAccess((prev) => ({
          ...prev,
          canPublishStandalone: isAdminOwner || prev.canPublishStandalone,
          source: isAdminOwner ? 'admin' : prev.source,
        }));
      }
    };

    void loadAccess();
    return () => {
      active = false;
    };
  }, [user.isAuthenticated, user.sub, isAdminOwner, getAccessToken]);

  // Enforce safe fallback in editor state if permission is revoked or unavailable
  useEffect(() => {
    if (!canPublishStandalone && routingKind === 'standalone') {
      setRoutingKind('mini');
      setExternalSubdomainUrl('');
    }
  }, [canPublishStandalone, routingKind]);

  // Source Code Buffers
  const initialCompiled = useMemo(
    () => compileStudioProjectToBundle(createDefaultStudioProject('triple'), 'Arena Komunitas VZ'),
    []
  );
  const [sourceHtml, setSourceHtml] = useState(initialCompiled.html);
  const [sourceCss, setSourceCss] = useState(initialCompiled.css);
  const [sourceJs, setSourceJs] = useState(initialCompiled.js);

  // Runtime Preview Bridge State
  const previewIframeRef = useRef<HTMLIFrameElement | null>(null);
  const [runtimeLogs, setRuntimeLogs] = useState<string[]>([]);
  const [simOnlineConnected, setSimOnlineConnected] = useState(false);

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Standalone Multi-OS PWA Export Modal State
  const [pwaExportOpen, setPwaExportOpen] = useState(false);
  const [pwaShortName, setPwaShortName] = useState('Arena VZ');
  const [pwaThemeColor, setPwaThemeColor] = useState('#2563EB');
  const [pwaBgColor, setPwaBgColor] = useState('#0B0D11');
  const [pwaOrientation, setPwaOrientation] = useState<StudioPwaOrientation>('any');
  const [pwaExportNotice, setPwaExportNotice] = useState('');

  const findLatestRequestForSlug = (targetSlug: string): StandaloneAccessRequestRecord | undefined => {
    const norm = normalizeSlug(targetSlug);
    if (!norm) return undefined;
    return standaloneAccess.myRequests.find((r) => normalizeSlug(r.gameSlug) === norm);
  };

  const existingSlugs = useMemo(() => games.map((g) => g.slug), [games]);
  const currentEditingGame = useMemo(
    () => games.find((g) => g.id === editingId),
    [games, editingId]
  );

  const slugValidation = useMemo(
    () => validateGameSlug(slug || title, existingSlugs, currentEditingGame?.slug),
    [slug, title, existingSlugs, currentEditingGame?.slug]
  );

  const routePreview = useMemo(
    () => buildRoutingSummary(routingKind, slugValidation.normalized || 'game-baru'),
    [routingKind, slugValidation.normalized]
  );

  // Keep sourceHtml/sourceCss/sourceJs automatically synced whenever Visual Canvas or Logic Blocks change in visual_sync mode
  const effectiveBundle = useMemo(() => {
    if (project.codeMode === 'visual_sync') {
      return compileStudioProjectToBundle(project, title.trim() || 'VZ Game Preview');
    }
    return { html: sourceHtml, css: sourceCss, js: sourceJs };
  }, [project, title, sourceHtml, sourceCss, sourceJs]);

  const previewDoc = useMemo(() => {
    const mixer = soundEngine.getState();
    return buildSandboxedGameDocument({
      title: title || 'VZ Game Preview',
      html: effectiveBundle.html,
      css: effectiveBundle.css,
      js: effectiveBundle.js,
      audioAssets: project.audioAssets,
      extraFiles: project.extraFiles,
      initialMixer: {
        volumes: mixer.volumes,
        muted: mixer.muted,
      },
    });
  }, [title, effectiveBundle, project.audioAssets, project.extraFiles]);

  const totalAudioBytes = useMemo(
    () => project.audioAssets.reduce((sum, a) => sum + a.sizeBytes, 0),
    [project.audioAssets]
  );

  const finalPayloadJsForSizing = useMemo(
    () => embedStudioProjectManifest(effectiveBundle.js, project),
    [effectiveBundle.js, project]
  );

  const bundleBytes = useMemo(
    () => new Blob([effectiveBundle.html, effectiveBundle.css, finalPayloadJsForSizing]).size,
    [effectiveBundle.html, effectiveBundle.css, finalPayloadJsForSizing]
  );

  // Push live audio mixer updates to the preview iframe
  const pushMixerToPreview = () => {
    const win = previewIframeRef.current?.contentWindow;
    if (!win) return;
    const m = soundEngine.getState();
    try {
      win.postMessage(
        {
          type: 'vz_audio_mixer',
          mixer: { volumes: m.volumes, muted: m.muted },
        },
        '*'
      );
    } catch {
      // ignore cross-frame messaging errors
    }
  };

  useEffect(() => {
    if (mode !== 'editor') return;
    const unsub = soundEngine.subscribe(() => {
      pushMixerToPreview();
    });
    return unsub;
  }, [mode]);

  // Listen to preview iframe score & multiplayer events strictly from previewIframeRef
  useEffect(() => {
    if (mode !== 'editor') return;
    const onMessage = (ev: MessageEvent) => {
      if (!previewIframeRef.current || ev.source !== previewIframeRef.current.contentWindow) {
        return;
      }
      const data = ev.data;
      if (!data || typeof data !== 'object') return;
      const stamp = new Date().toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
      if (data.type === 'vz_game_score') {
        setRuntimeLogs((prev) =>
          [`[${stamp}] Skor dilaporkan: ${Number(data.score) || 0} (${String(data.label || 'Skor')})`, ...prev].slice(0, 8)
        );
      } else if (data.type === 'vz_mp_send_move') {
        setRuntimeLogs((prev) =>
          [`[${stamp}] Online Move → ${JSON.stringify(data.action || {}).slice(0, 80)}`, ...prev].slice(0, 8)
        );
      } else if (data.type === 'vz_mp_send_sync') {
        setRuntimeLogs((prev) =>
          [`[${stamp}] Online Sync → ${JSON.stringify(data.payload || {}).slice(0, 80)}`, ...prev].slice(0, 8)
        );
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [mode]);

  const applyProjectChange = (next: StudioProjectState) => {
    setProject(next);
    if (next.codeMode === 'visual_sync') {
      const compiled = compileStudioProjectToBundle(next, title.trim() || 'VZ Game Preview');
      setSourceHtml(compiled.html);
      setSourceCss(compiled.css);
      setSourceJs(compiled.js);
    }
  };

  const handlePlayModeSwitch = (nextMode: StudioPlayMode) => {
    const hasP2 = project.entities.some((e) => e.kind === 'player2');
    let nextEntities = project.entities;
    if (nextMode !== 'solo' && !hasP2) {
      nextEntities = [
        ...project.entities,
        createEntityFromPrefab('player2', 540, 280, project.entities.length),
      ];
    }
    const nextMax =
      nextMode === 'solo'
        ? 1
        : nextMode === 'local'
        ? 2
        : Math.max(2, Math.min(8, project.maxPlayers < 2 ? 4 : project.maxPlayers));
    applyProjectChange({
      ...project,
      playMode: nextMode,
      maxPlayers: nextMax,
      entities: nextEntities,
    });
  };

  const openCreateForm = () => {
    const fresh = createDefaultStudioProject('triple');
    const compiled = compileStudioProjectToBundle(fresh, 'Arena Komunitas VZ');
    setEditingId(undefined);
    setProject(fresh);
    setTitle('Arena Komunitas VZ');
    setSlug('');
    setSubtitle('');
    setDescription('');
    setRoutingKind('mini');
    setCategory('arcade_reflex');
    setAudiences(['all_ages', 'kids', 'teens', 'adults', 'seniors']);
    setSeniorFriendly(false);
    setStatus('published');
    setExternalSubdomainUrl('');
    setCoverTheme('cobalt');
    setVersion('1.0.0');
    setSourceHtml(compiled.html);
    setSourceCss(compiled.css);
    setSourceJs(compiled.js);
    setSelectedEntityId(fresh.entities[0]?.id || null);
    setSelectedFilePath('src/game.js');
    setWorkspaceTab('visual');
    setRuntimeLogs([]);
    setSimOnlineConnected(false);
    setAudioUploadNotice('');
    setErrorMsg('');
    setSuccessMsg('');
    setMode('editor');
  };

  const openEditForm = (g: GameRecord) => {
    const extracted = extractStudioProjectManifest(g.sourceJs);
    const cleanJs = stripStudioProjectManifest(g.sourceJs || '');
    const hydratedProject: StudioProjectState = extracted
      ? extracted
      : {
          ...createDefaultStudioProject(
            g.multiplayer === 'online'
              ? 'online'
              : g.multiplayer === 'local'
              ? 'local'
              : 'solo'
          ),
          codeMode: 'manual',
          maxPlayers: g.maxPlayers || (g.multiplayer ? 2 : 1),
        };

    setEditingId(g.id);
    setProject(hydratedProject);
    setTitle(g.title);
    setSlug(g.slug);
    setSubtitle(g.subtitle);
    setDescription(g.description);
    setRoutingKind(
      g.routingKind === 'standalone' && canPublishStandalone ? 'standalone' : 'mini'
    );
    setCategory(g.category);
    setAudiences(normalizeAudiences(g.audiences));
    setSeniorFriendly(Boolean(g.seniorFriendly));
    setStatus(g.status);
    setExternalSubdomainUrl(
      g.routingKind === 'standalone' && canPublishStandalone ? g.externalSubdomainUrl || '' : ''
    );
    setCoverTheme(g.coverTheme);
    setVersion(g.version);
    setSourceHtml(g.sourceHtml || CREATOR_STARTER_TEMPLATES[0].html);
    setSourceCss(g.sourceCss || CREATOR_STARTER_TEMPLATES[0].css);
    setSourceJs(cleanJs || CREATOR_STARTER_TEMPLATES[0].js);
    setSelectedEntityId(hydratedProject.entities[0]?.id || null);
    setSelectedFilePath('src/game.js');
    setWorkspaceTab(hydratedProject.codeMode === 'manual' ? 'code' : 'visual');
    setRuntimeLogs([]);
    setSimOnlineConnected(false);
    setAudioUploadNotice('');
    setErrorMsg('');
    setSuccessMsg('');
    setMode('editor');
  };

  const handleCodeFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_GAME_BUNDLE_BYTES) {
      setErrorMsg(
        lang === 'id'
          ? 'Ukuran berkas melebihi batas 1.5 MB.'
          : 'File exceeds the 1.5 MB upload limit.'
      );
      return;
    }
    const text = await file.text();
    const ext = file.name.toLowerCase().split('.').pop();
    setProject((prev) => ({ ...prev, codeMode: 'manual' }));
    if (ext === 'css') {
      setSourceCss(text);
      setSelectedFilePath('src/styles.css');
    } else if (ext === 'js') {
      setSourceJs(text);
      setSelectedFilePath('src/game.js');
    } else {
      setSourceHtml(text);
      setSelectedFilePath('src/index.html');
    }
    setWorkspaceTab('code');
    setErrorMsg('');
    e.target.value = '';
  };

  const handleAudioAssetUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAudioUploadNotice('');
    setErrorMsg('');

    if (file.size > MAX_AUDIO_ASSET_BYTES) {
      setAudioUploadNotice(
        lang === 'id'
          ? 'Ukuran 1 file audio maksimal 300 KB.'
          : 'Each audio file must be under 300 KB.'
      );
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const check = validateAudioUpload({
        fileName: file.name,
        mimeType: file.type,
        sizeBytes: file.size,
        dataUrl,
        existingTotalBytes: totalAudioBytes,
      });
      if (!check.ok) {
        setAudioUploadNotice(lang === 'id' ? check.errorId : check.errorEn);
        return;
      }

      const baseKey = sanitizeAudioKey(file.name);
      const existingKeys = new Set(project.audioAssets.map((a) => a.key));
      let uniqueKey = baseKey;
      let suffix = 2;
      while (existingKeys.has(uniqueKey)) {
        uniqueKey = `${baseKey}_${suffix}`;
        suffix += 1;
      }

      const newAsset: StudioAudioAsset = {
        id: `aud-${Date.now().toString(36)}`,
        key: uniqueKey,
        fileName: file.name,
        category: uploadAudioCategory,
        mimeType: file.type || 'audio/mpeg',
        dataUrl,
        sizeBytes: file.size,
        loop: uploadAudioCategory === 'bgm' || uploadAudioCategory === 'ambient',
        volume: uploadAudioCategory === 'bgm' ? 0.55 : 0.85,
      };

      applyProjectChange({
        ...project,
        audioAssets: [...project.audioAssets, newAsset],
      });
      setAudioUploadNotice(
        lang === 'id'
          ? `Audio "${uniqueKey}" (${AUDIO_CATEGORY_LABELS[uploadAudioCategory].short}) berhasil diunggah!`
          : `Audio "${uniqueKey}" uploaded!`
      );
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleAddExtraFile = () => {
    const cleaned = newFileName
      .trim()
      .replace(/^\/+/, '')
      .replace(/[^a-zA-Z0-9/_.-]/g, '');
    if (!cleaned || !/\.(js|css|json)$/i.test(cleaned)) {
      setErrorMsg(
        lang === 'id'
          ? 'Nama berkas tambahan harus berakhiran .js, .css, atau .json (misal: src/levels.json).'
          : 'Extra file name must end with .js, .css, or .json.'
      );
      return;
    }
    const normalizedPath = cleaned.startsWith('src/') ? cleaned : `src/${cleaned}`;
    if (
      normalizedPath === 'src/index.html' ||
      normalizedPath === 'src/styles.css' ||
      normalizedPath === 'src/game.js' ||
      project.extraFiles.some((f) => f.path === normalizedPath)
    ) {
      setErrorMsg(lang === 'id' ? 'Nama berkas sudah ada.' : 'File already exists.');
      return;
    }
    const ext = normalizedPath.split('.').pop()?.toLowerCase();
    const language: StudioExtraFile['language'] =
      ext === 'css' ? 'css' : ext === 'json' ? 'json' : 'js';
    const starterContent =
      language === 'json'
        ? '{\n  "waveSpeed": 1.25,\n  "bonusPoints": 50\n}\n'
        : language === 'css'
        ? '/* Gaya tambahan untuk arena game */\n'
        : '// Modul tambahan yang dimuat sebelum src/game.js\nwindow.VZ_HELPERS = { bonus: 25 };\n';

    const nextProject: StudioProjectState = {
      ...project,
      extraFiles: [
        ...project.extraFiles,
        { path: normalizedPath, language, content: starterContent },
      ],
    };
    applyProjectChange(nextProject);
    setSelectedFilePath(normalizedPath);
    setWorkspaceTab('code');
    setShowNewFileRow(false);
    setNewFileName('src/module.js');
    setErrorMsg('');
  };

  const handleDeleteExtraFile = (path: string) => {
    const nextProject: StudioProjectState = {
      ...project,
      extraFiles: project.extraFiles.filter((f) => f.path !== path),
    };
    applyProjectChange(nextProject);
    if (selectedFilePath === path) {
      setSelectedFilePath('src/game.js');
    }
  };

  const activeFileInfo = useMemo(() => {
    if (selectedFilePath === 'src/index.html') {
      return { content: effectiveBundle.html, editable: true, langLabel: 'HTML' };
    }
    if (selectedFilePath === 'src/styles.css') {
      return { content: effectiveBundle.css, editable: true, langLabel: 'CSS' };
    }
    if (selectedFilePath === 'src/game.js') {
      return { content: effectiveBundle.js, editable: true, langLabel: 'JS' };
    }
    const extra = project.extraFiles.find((f) => f.path === selectedFilePath);
    if (extra) {
      return {
        content: extra.content,
        editable: true,
        langLabel: extra.language.toUpperCase(),
      };
    }
    if (selectedFilePath === 'scenes/main.scene.json') {
      return {
        content: JSON.stringify(
          {
            canvasWidth: project.canvasWidth,
            canvasHeight: project.canvasHeight,
            backgroundColor: project.backgroundColor,
            entities: project.entities,
          },
          null,
          2
        ),
        editable: false,
        langLabel: 'JSON (Visual)',
      };
    }
    if (selectedFilePath === 'logic/rules.blocks.json') {
      return {
        content: JSON.stringify(project.logicBlocks, null, 2),
        editable: false,
        langLabel: 'JSON (Logic)',
      };
    }
    return {
      content: JSON.stringify(
        {
          title,
          slug: slugValidation.normalized || 'game-baru',
          routingKind,
          playMode: project.playMode,
          maxPlayers: project.maxPlayers,
          audioAssets: project.audioAssets.map((a) => ({
            key: a.key,
            category: a.category,
            fileName: a.fileName,
            loop: a.loop,
          })),
        },
        null,
        2
      ),
      editable: false,
      langLabel: 'Manifest',
    };
  }, [
    selectedFilePath,
    effectiveBundle,
    project,
    title,
    slugValidation.normalized,
    routingKind,
  ]);

  const handleActiveCodeChange = (nextVal: string) => {
    if (selectedFilePath === 'src/index.html') {
      if (project.codeMode === 'visual_sync') {
        setSourceCss(effectiveBundle.css);
        setSourceJs(effectiveBundle.js);
        setProject((prev) => ({ ...prev, codeMode: 'manual' }));
      }
      setSourceHtml(nextVal);
      return;
    }
    if (selectedFilePath === 'src/styles.css') {
      if (project.codeMode === 'visual_sync') {
        setSourceHtml(effectiveBundle.html);
        setSourceJs(effectiveBundle.js);
        setProject((prev) => ({ ...prev, codeMode: 'manual' }));
      }
      setSourceCss(nextVal);
      return;
    }
    if (selectedFilePath === 'src/game.js') {
      if (project.codeMode === 'visual_sync') {
        setSourceHtml(effectiveBundle.html);
        setSourceCss(effectiveBundle.css);
        setProject((prev) => ({ ...prev, codeMode: 'manual' }));
      }
      setSourceJs(nextVal);
      return;
    }
    const extraIdx = project.extraFiles.findIndex((f) => f.path === selectedFilePath);
    if (extraIdx !== -1) {
      const updated = project.extraFiles.map((f, idx) =>
        idx === extraIdx ? { ...f, content: nextVal } : f
      );
      setProject((prev) => ({ ...prev, extraFiles: updated }));
    }
  };

  const insertJsSnippet = (snippet: string) => {
    const baseJs = effectiveBundle.js;
    if (project.codeMode === 'visual_sync') {
      setSourceHtml(effectiveBundle.html);
      setSourceCss(effectiveBundle.css);
      setProject((prev) => ({ ...prev, codeMode: 'manual' }));
    }
    setSourceJs(`${baseJs.trimEnd()}\n\n${snippet}\n`);
    setSelectedFilePath('src/game.js');
    setWorkspaceTab('code');
  };

  const simulateOnlineRoomInPreview = () => {
    const win = previewIframeRef.current?.contentWindow;
    if (!win) return;
    setSimOnlineConnected(true);
    try {
      win.postMessage(
        {
          type: 'vz_mp_state',
          seat: 1,
          snapshot: {
            code: 'VZ9024',
            gameType: 'community-custom',
            players: [
              { seat: 1, name: user.name || 'Host Anda', authMode: 'sso' },
              { seat: 2, name: 'Rival Simulasi', authMode: 'access_code' },
            ],
            state: { scores: { 1: 25, 2: 20 } },
          },
        },
        '*'
      );
      win.postMessage(
        {
          type: 'vz_mp_sync',
          fromSeat: 2,
          payload: { x: 420, y: 180, score: 20, kind: 'peer_pulse' },
        },
        '*'
      );
      const stamp = new Date().toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
      setRuntimeLogs((prev) =>
        [`[${stamp}] Simulasi Room VZ9024 aktif (2 Pemain terhubung)`, ...prev].slice(0, 8)
      );
    } catch {
      // ignore
    }
  };

  const isAllAgesActive = audiences.includes('all_ages');

  const toggleAudience = (seg: AudienceSegment) => {
    setAudiences((prev) => toggleAudienceSelection(prev, seg));
  };

  const openPwaExportModal = () => {
    setPwaShortName(sanitizePwaShortName(title || 'VZ Game'));
    setPwaExportNotice('');
    setPwaExportOpen(true);
  };

  const triggerBlobDownload = (blob: Blob, fileName: string) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleDownloadPwaZip = () => {
    soundEngine.playClick();
    const result = buildStudioPwaZip({
      title: title.trim() || 'VZ Studio Game',
      shortName: pwaShortName,
      slug: slugValidation.normalized || normalizeSlug(title) || 'vz-studio-game',
      description:
        description.trim() ||
        subtitle.trim() ||
        `${title.trim() || 'VZ Studio Game'} — Game PWA mandiri dari VZ Games Studio.`,
      themeColor: pwaThemeColor,
      backgroundColor: pwaBgColor,
      orientation: pwaOrientation,
      html: effectiveBundle.html,
      css: effectiveBundle.css,
      js: effectiveBundle.js,
    });
    const zipBuffer = new ArrayBuffer(result.bytes.byteLength);
    new Uint8Array(zipBuffer).set(result.bytes);
    const blob = new Blob([zipBuffer], { type: 'application/zip' });
    triggerBlobDownload(blob, result.fileName);
    setPwaExportNotice(
      lang === 'id'
        ? `Paket PWA "${result.fileName}" (${result.files.length} berkas, ${(
            result.bytes.byteLength / 1024
          ).toFixed(1)} KB) berhasil diunduh!`
        : `PWA package "${result.fileName}" (${result.files.length} files, ${(
            result.bytes.byteLength / 1024
          ).toFixed(1)} KB) downloaded!`
    );
  };

  const handleDownloadStandaloneHtml = () => {
    soundEngine.playClick();
    const exported = buildStandaloneHtmlExport({
      title: title.trim() || 'VZ Studio Game',
      shortName: pwaShortName,
      slug: slugValidation.normalized || normalizeSlug(title) || 'vz-studio-game',
      themeColor: pwaThemeColor,
      backgroundColor: pwaBgColor,
      orientation: pwaOrientation,
      html: effectiveBundle.html,
      css: effectiveBundle.css,
      js: effectiveBundle.js,
    });
    const blob = new Blob([exported.html], { type: 'text/html;charset=utf-8' });
    triggerBlobDownload(blob, exported.fileName);
    setPwaExportNotice(
      lang === 'id'
        ? `Berkas HTML mandiri "${exported.fileName}" berhasil diunduh!`
        : `Standalone HTML file "${exported.fileName}" downloaded!`
    );
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!user.isAuthenticated) {
      onOpenSso();
      return;
    }
    if (title.trim().length < 2) {
      setErrorMsg(
        lang === 'id'
          ? 'Judul game minimal 2 karakter.'
          : 'Game title must be at least 2 characters.'
      );
      setWorkspaceTab('settings');
      return;
    }
    if (!slugValidation.valid) {
      setErrorMsg(
        lang === 'id'
          ? slugValidation.errorId || 'Slug tidak valid.'
          : slugValidation.errorEn || 'Invalid slug.'
      );
      setWorkspaceTab('settings');
      return;
    }
    if (bundleBytes > MAX_GAME_BUNDLE_BYTES) {
      setErrorMsg(
        lang === 'id'
          ? 'Total bundel kode & audio melebihi batas 1.5 MB.'
          : 'Total code & audio bundle exceeds the 1.5 MB limit.'
      );
      return;
    }

    setSaving(true);
    try {
      const jsWithManifest = embedStudioProjectManifest(effectiveBundle.js, project);
      const effectiveRoutingKind: GameRoutingKind =
        routingKind === 'standalone' && canPublishStandalone ? 'standalone' : 'mini';
      const saved = await onSaveGame({
        id: editingId,
        title: title.trim(),
        slug: slugValidation.normalized,
        subtitle:
          subtitle.trim() ||
          (lang === 'id'
            ? `Game ${PLAY_MODE_META.find((m) => m.id === project.playMode)?.labelId || 'Interaktif'} komunitas VZ Games`
            : 'Community interactive web game on VZ Games'),
        description: description.trim() || subtitle.trim(),
        routingKind: effectiveRoutingKind,
        category,
        audiences,
        seniorFriendly,
        status,
        externalSubdomainUrl:
          effectiveRoutingKind === 'standalone'
            ? externalSubdomainUrl.trim() || undefined
            : undefined,
        sourceHtml: effectiveBundle.html,
        sourceCss: effectiveBundle.css,
        sourceJs: jsWithManifest,
        coverTheme,
        version: version.trim() || '1.0.0',
        multiplayer: mapPlayModeToRecordMultiplayer(project.playMode),
        maxPlayers: project.playMode === 'solo' ? undefined : project.maxPlayers,
      });
      setSuccessMsg(
        lang === 'id'
          ? `Game "${saved.title}" berhasil dipublikasikan ke ${resolveGameDestination(saved).displayHost}!`
          : `Game "${saved.title}" published to ${resolveGameDestination(saved).displayHost}!`
      );
      setMode('list');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menyimpan game.');
    } finally {
      setSaving(false);
    }
  };

  const activeLineCount = Math.max(12, activeFileInfo.content.split('\n').length);

  return (
    <div
      className={`${
        mode === 'editor' ? 'max-w-[1460px]' : 'max-w-[1200px]'
      } mx-auto px-3 sm:px-5 py-6 space-y-6`}
    >
      {/* LIST MODE: Studio Catalog */}
      {mode === 'list' ? (
        <>
          <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-[#232732]">
            <div className="max-w-2xl">
              <p className="font-mono text-xs text-blue-600 dark:text-blue-400">
                {t.studio.kicker}
              </p>
              <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                {lang === 'id' ? 'VZ Game Maker Studio' : 'VZ Game Maker Studio'}
              </h1>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {lang === 'id'
                  ? 'Bangun game Solo, Multiplayer Lokal, atau Multiplayer Online secara visual (Drag & Drop), Blok Logika, maupun Editor Kode dengan Folder Tree, Aset Audio kustom, dan Live Preview.'
                  : 'Build Solo, Local Multiplayer, or Online Multiplayer games via Drag & Drop canvas, Visual Logic Blocks, or Multi-File Code Editor with custom audio assets and live preview.'}
              </p>
            </div>

            <button
              type="button"
              data-testid="studio-new-game-btn"
              onClick={openCreateForm}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer whitespace-nowrap shrink-0 shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>
                {lang === 'id' ? 'Buka Game Maker IDE' : 'Open Game Maker IDE'}
              </span>
            </button>
          </div>

          {!user.isAuthenticated && (
            <div className="p-4 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-display font-bold text-sm text-slate-900 dark:text-white">
                  {lang === 'id'
                    ? 'Coba Game Maker IDE langsung, lalu masuk SSO untuk publikasi'
                    : 'Try the Game Maker IDE right away, sign in with SSO to publish'}
                </h2>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                  {t.studio.signInPromptBody}
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenSso}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{t.studio.signInBtn}</span>
              </button>
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="px-4 py-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/60 text-sm font-medium text-emerald-800 dark:text-emerald-300"
            >
              {successMsg}
            </div>
          )}

          <section aria-label={t.studio.tableTitle} className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {t.studio.tableTitle}
              </h2>
              <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {games.length} {lang === 'id' ? 'judul terdaftar' : 'registered titles'}
              </span>
            </div>

            <div className="rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-[#232732] text-xs text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-4 font-medium">Game</th>
                    <th className="py-3 px-4 font-medium">Mode</th>
                    <th className="py-3 px-4 font-medium">Routing &amp; Host</th>
                    <th className="py-3 px-4 font-medium">
                      {lang === 'id' ? 'Kreator' : 'Creator'}
                    </th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium text-right">
                      {lang === 'id' ? 'Aksi' : 'Actions'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-[#1D222E]">
                  {games.map((g) => {
                    const dest = resolveGameDestination(g);
                    const canManage =
                      user.isAuthenticated &&
                      !g.builtinKey &&
                      (isAdminOwner ||
                        g.authorId === user.sub ||
                        (Boolean(g.authorEmail) && g.authorEmail === user.email));
                    const modeLabel =
                      g.multiplayer === 'online'
                        ? `Online (${g.maxPlayers || 2}P)`
                        : g.multiplayer === 'local'
                        ? `Lokal (${g.maxPlayers || 2}P)`
                        : 'Solo';

                    const existingReq = canManage ? findLatestRequestForSlug(g.slug) : undefined;
                    const showStandaloneReqBtn =
                      canManage &&
                      !g.builtinKey &&
                      g.routingKind === 'mini' &&
                      !canPublishStandalone;

                    return (
                      <tr
                        key={g.id}
                        className="hover:bg-slate-50/80 dark:hover:bg-[#171B24] transition-colors"
                      >
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900 dark:text-white">
                            {g.title}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 font-mono flex flex-wrap items-center gap-1.5">
                            <span>
                              v{g.version} · {g.routingKind === 'mini' ? 'Mini-Game' : 'Standalone'}
                            </span>
                            {g.legacyStandaloneRedirected && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 text-[10px] font-sans font-semibold">
                                {lang === 'id' ? 'Aman di /play' : 'Safe /play redirect'}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {modeLabel}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-blue-600 dark:text-blue-400">
                          {dest.displayHost}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-300">
                          {g.authorName}
                        </td>
                        <td className="py-3 px-4 text-xs font-medium text-slate-700 dark:text-slate-200">
                          {g.status === 'published'
                            ? lang === 'id'
                              ? 'Terbit'
                              : 'Published'
                            : g.status === 'unlisted'
                            ? 'Unlisted'
                            : 'Draft'}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center justify-end gap-2">
                            {showStandaloneReqBtn && (
                              existingReq?.status === 'pending' ? (
                                <span
                                  data-testid={`studio-row-standalone-pending-${g.slug}`}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-amber-800 dark:text-amber-300 text-[11px] font-semibold whitespace-nowrap"
                                >
                                  <Lock className="w-3 h-3" />
                                  <span>{lang === 'id' ? 'Menunggu Review' : 'Pending Review'}</span>
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  data-testid={`studio-row-request-standalone-${g.slug}`}
                                  onClick={() =>
                                    setStandaloneModalTarget({
                                      gameId: g.id,
                                      gameTitle: g.title,
                                      gameSlug: g.slug,
                                    })
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-amber-300 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/25 hover:border-amber-500 text-amber-800 dark:text-amber-300 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                                >
                                  <Send className="w-3 h-3" />
                                  <span>
                                    {lang === 'id' ? 'Request Standalone' : 'Request Standalone'}
                                  </span>
                                </button>
                              )
                            )}
                            <button
                              type="button"
                              onClick={() => onLaunchGame(g)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 text-white text-xs font-medium cursor-pointer whitespace-nowrap shrink-0"
                            >
                              <Play className="w-3 h-3" />
                              <span>{lang === 'id' ? 'Jalankan' : 'Run'}</span>
                            </button>
                            {canManage && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => openEditForm(g)}
                                  aria-label={`Edit ${g.title}`}
                                  className="p-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] text-slate-600 dark:text-slate-300 hover:border-blue-500 cursor-pointer"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeleteGame(g.id)}
                                  aria-label={`Delete ${g.title}`}
                                  className="p-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] text-rose-600 dark:text-rose-400 hover:border-rose-500 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : (
        /* EDITOR MODE: Full AI Studio / Builder.vz.gay-style Game Maker IDE */
        <div className="space-y-3 min-w-0 max-w-full" data-testid="studio-ide-workbench">
          {/* Top IDE Command Bar */}
          <div className="p-3 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] flex flex-wrap items-center justify-between gap-3 min-w-0 max-w-full">
            <div className="flex items-center gap-2.5 min-w-0 flex-1 sm:flex-initial">
              <button
                type="button"
                onClick={() => setMode('list')}
                className="min-h-[38px] sm:min-h-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{lang === 'id' ? 'Katalog' : 'Catalog'}</span>
              </button>

              <div className="min-w-0 flex-1">
                <input
                  type="text"
                  aria-label="Game project title"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (!editingId && !slug) {
                      setSlug(normalizeSlug(e.target.value));
                    }
                  }}
                  placeholder={lang === 'id' ? 'Nama Proyek Game...' : 'Game Project Name...'}
                  className="bg-transparent font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white focus:outline-none border-b border-transparent focus:border-blue-500 w-full sm:w-56 min-w-0 truncate"
                />
                <div className="font-mono text-[11px] text-blue-600 dark:text-blue-400 truncate">
                  {routePreview.host} · {(bundleBytes / 1024).toFixed(0)} KB / 1536 KB
                </div>
              </div>
            </div>

            {/* 4 Workspace Mode Tabs */}
            <div
              role="tablist"
              aria-label="Game Maker Studio Modes"
              className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0B0D11] border border-slate-200/80 dark:border-[#232732] overflow-x-auto max-w-full w-full sm:w-auto"
            >
              {(
                [
                  { id: 'visual', icon: Layers, labelId: 'Kanvas Visual', labelEn: 'Visual Canvas' },
                  { id: 'logic', icon: Workflow, labelId: 'Blok Logika', labelEn: 'Logic Blocks' },
                  { id: 'code', icon: Code2, labelId: 'Editor Kode', labelEn: 'Code Editor' },
                  { id: 'settings', icon: Settings, labelId: 'Pengaturan', labelEn: 'Settings' },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = workspaceTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    data-testid={`studio-tab-${tab.id}`}
                    onClick={() => setWorkspaceTab(tab.id)}
                    className={`min-h-[36px] sm:min-h-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-white dark:bg-[#1E2433] text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{lang === 'id' ? tab.labelId : tab.labelEn}</span>
                  </button>
                );
              })}
            </div>

            {/* Right Controls: Play Mode Switcher + Preview Toggle + Save */}
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto min-w-0">
              <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-[#2A3040] bg-slate-50 dark:bg-[#0B0D11] p-0.5 max-w-full overflow-x-auto">
                {PLAY_MODE_META.map((pm) => (
                  <button
                    key={pm.id}
                    type="button"
                    data-testid={`studio-playmode-${pm.id}`}
                    onClick={() => handlePlayModeSwitch(pm.id)}
                    className={`px-2 py-1 rounded-md text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                      project.playMode === pm.id
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {lang === 'id' ? pm.labelId : pm.labelEn}
                  </button>
                ))}
              </div>

              <button
                type="button"
                data-testid="studio-export-pwa-btn"
                onClick={openPwaExportModal}
                title={
                  lang === 'id'
                    ? 'Ekspor game ini sebagai Paket Aplikasi PWA (.zip) untuk Multi-OS'
                    : 'Export this game as a Multi-OS PWA App Bundle (.zip)'
                }
                className="min-h-[36px] sm:min-h-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-blue-200 dark:border-blue-800/70 bg-blue-50 dark:bg-blue-950/35 text-xs font-semibold text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/40 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Package className="w-3.5 h-3.5 shrink-0" />
                <span>{lang === 'id' ? 'Ekspor App (PWA)' : 'Export PWA App'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowPreviewPane((p) => !p)}
                title={showPreviewPane ? 'Sembunyikan Preview' : 'Tampilkan Preview'}
                className="min-h-[36px] sm:min-h-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-slate-50 dark:bg-[#171B24] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer whitespace-nowrap shrink-0"
              >
                {showPreviewPane ? (
                  <PanelRightClose className="w-3.5 h-3.5" />
                ) : (
                  <PanelRightOpen className="w-3.5 h-3.5" />
                )}
                <span>Preview</span>
              </button>

              <button
                type="button"
                disabled={saving}
                data-testid="studio-publish-btn"
                onClick={() => void handleSubmit()}
                className="min-h-[36px] sm:min-h-0 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
              >
                <Save className="w-3.5 h-3.5" />
                <span>
                  {saving
                    ? t.studio.savingBtn
                    : user.isAuthenticated
                    ? lang === 'id'
                      ? 'Simpan & Publikasikan'
                      : 'Save & Publish'
                    : lang === 'id'
                    ? 'Masuk SSO untuk Publikasi'
                    : 'Sign In to Publish'}
                </span>
              </button>
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="px-4 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-800 text-xs font-medium text-rose-700 dark:text-rose-300"
            >
              {errorMsg}
            </div>
          )}

          {/* 3-Column AI Studio / Game Maker Split Workbench */}
          <div
            className={`grid grid-cols-1 gap-3 items-start ${
              showPreviewPane
                ? 'lg:grid-cols-[248px_minmax(0,1fr)] xl:grid-cols-[248px_minmax(0,1fr)_440px]'
                : 'lg:grid-cols-[248px_minmax(0,1fr)]'
            }`}
          >
            {/* LEFT PANE: Explorer Folder Tree & Assets Tree */}
            <aside
              aria-label="Project Explorer and Assets Tree"
              data-testid="studio-folder-tree"
              className="rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] overflow-hidden flex flex-col"
            >
              <div className="px-3 py-2.5 border-b border-slate-200 dark:border-[#232732] flex items-center justify-between">
                <span className="font-mono text-[11px] font-bold text-slate-600 dark:text-slate-300">
                  EXPLORER &amp; ASSETS
                </span>
                <button
                  type="button"
                  onClick={() => setShowNewFileRow((v) => !v)}
                  title={lang === 'id' ? 'Tambah berkas kode baru' : 'Add new code file'}
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-100 dark:bg-[#1C212E] hover:bg-blue-600 hover:text-white text-[11px] font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <FilePlus2 className="w-3 h-3" />
                  <span>+ File</span>
                </button>
              </div>

              {showNewFileRow && (
                <div className="p-2.5 bg-slate-50 dark:bg-[#0E1117] border-b border-slate-200 dark:border-[#232732] space-y-1.5">
                  <input
                    type="text"
                    value={newFileName}
                    onChange={(e) => setNewFileName(e.target.value)}
                    placeholder="src/helpers.js"
                    className="w-full px-2 py-1 rounded bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#2A3040] font-mono text-[11px] text-slate-900 dark:text-white"
                  />
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowNewFileRow(false)}
                      className="px-2 py-0.5 text-[11px] text-slate-500 cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={handleAddExtraFile}
                      className="px-2 py-0.5 rounded bg-blue-600 text-white text-[11px] font-semibold cursor-pointer"
                    >
                      Buat
                    </button>
                  </div>
                </div>
              )}

              <div className="p-2 space-y-1 text-xs max-h-[640px] overflow-y-auto">
                {/* Folder: src/ */}
                <div>
                  <button
                    type="button"
                    onClick={() => setOpenFolders((f) => ({ ...f, src: !f.src }))}
                    className="w-full flex items-center gap-1.5 px-2 py-1 rounded-md hover:bg-slate-100 dark:hover:bg-[#1A1F2B] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    {openFolders.src ? (
                      <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                    )}
                    {openFolders.src ? (
                      <FolderOpen className="w-3.5 h-3.5 text-blue-500" />
                    ) : (
                      <Folder className="w-3.5 h-3.5 text-blue-500" />
                    )}
                    <span className="font-mono">src/</span>
                  </button>
                  {openFolders.src && (
                    <div className="pl-5 mt-0.5 space-y-0.5">
                      {(['src/index.html', 'src/styles.css', 'src/game.js'] as const).map(
                        (path) => (
                          <button
                            key={path}
                            type="button"
                            onClick={() => {
                              setSelectedFilePath(path);
                              setWorkspaceTab('code');
                            }}
                            className={`w-full flex items-center gap-1.5 px-2 py-1 rounded-md font-mono text-[11px] cursor-pointer text-left ${
                              workspaceTab === 'code' && selectedFilePath === path
                                ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 font-semibold'
                                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1A1F2B]'
                            }`}
                          >
                            <FileCode2 className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                            <span className="truncate">{path.replace('src/', '')}</span>
                          </button>
                        )
                      )}
                      {project.extraFiles.map((f) => (
                        <div
                          key={f.path}
                          className={`group flex items-center justify-between gap-1 px-2 py-1 rounded-md font-mono text-[11px] ${
                            workspaceTab === 'code' && selectedFilePath === f.path
                              ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 font-semibold'
                              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1A1F2B]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedFilePath(f.path);
                              setWorkspaceTab('code');
                            }}
                            className="flex items-center gap-1.5 min-w-0 flex-1 text-left cursor-pointer"
                          >
                            {f.language === 'json' ? (
                              <FileJson className="w-3.5 h-3.5 shrink-0 text-amber-500" />
                            ) : (
                              <FileCode2 className="w-3.5 h-3.5 shrink-0 text-emerald-500" />
                            )}
                            <span className="truncate">{f.path.replace('src/', '')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteExtraFile(f.path)}
                            aria-label={`Delete ${f.path}`}
                            className="opacity-60 hover:opacity-100 text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Folder: scenes/ */}
                <div>
                  <button
                    type="button"
                    onClick={() => setOpenFolders((f) => ({ ...f, scenes: !f.scenes }))}
                    className="w-full flex items-center gap-1.5 px-2 py-1 rounded-md hover:bg-slate-100 dark:hover:bg-[#1A1F2B] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    {openFolders.scenes ? (
                      <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                    )}
                    <Folder className="w-3.5 h-3.5 text-indigo-500" />
                    <span className="font-mono">scenes/</span>
                  </button>
                  {openFolders.scenes && (
                    <div className="pl-5 mt-0.5 space-y-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedFilePath('scenes/main.scene.json');
                          setWorkspaceTab('visual');
                        }}
                        className={`w-full flex items-center justify-between gap-1.5 px-2 py-1 rounded-md font-mono text-[11px] cursor-pointer ${
                          workspaceTab === 'visual'
                            ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 font-semibold'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1A1F2B]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1.5 truncate">
                          <Layers className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                          <span className="truncate">main.scene.json</span>
                        </span>
                        <span className="text-[10px] text-slate-400 tabular-nums">
                          {project.entities.length}
                        </span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Folder: logic/ */}
                <div>
                  <button
                    type="button"
                    onClick={() => setOpenFolders((f) => ({ ...f, logic: !f.logic }))}
                    className="w-full flex items-center gap-1.5 px-2 py-1 rounded-md hover:bg-slate-100 dark:hover:bg-[#1A1F2B] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    {openFolders.logic ? (
                      <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                    )}
                    <Folder className="w-3.5 h-3.5 text-amber-500" />
                    <span className="font-mono">logic/</span>
                  </button>
                  {openFolders.logic && (
                    <div className="pl-5 mt-0.5 space-y-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedFilePath('logic/rules.blocks.json');
                          setWorkspaceTab('logic');
                        }}
                        className={`w-full flex items-center justify-between gap-1.5 px-2 py-1 rounded-md font-mono text-[11px] cursor-pointer ${
                          workspaceTab === 'logic'
                            ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 font-semibold'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1A1F2B]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1.5 truncate">
                          <Workflow className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                          <span className="truncate">rules.blocks.json</span>
                        </span>
                        <span className="text-[10px] text-slate-400 tabular-nums">
                          {project.logicBlocks.length}
                        </span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Folder: assets/audio/ (Custom Audio Upload Tree) */}
                <div className="pt-1 border-t border-slate-100 dark:border-[#1E232F]">
                  <button
                    type="button"
                    onClick={() => setOpenFolders((f) => ({ ...f, audio: !f.audio }))}
                    className="w-full flex items-center justify-between gap-1.5 px-2 py-1 rounded-md hover:bg-slate-100 dark:hover:bg-[#1A1F2B] font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {openFolders.audio ? (
                        <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                      )}
                      <Music className="w-3.5 h-3.5 text-emerald-500" />
                      <span className="font-mono">assets/audio/</span>
                    </span>
                    <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                      {(totalAudioBytes / 1024).toFixed(0)}/900K
                    </span>
                  </button>

                  {openFolders.audio && (
                    <div className="mt-1.5 px-1.5 space-y-2" data-testid="studio-audio-assets">
                      {/* Channel selector + Upload button */}
                      <div className="p-2 rounded-lg bg-slate-50 dark:bg-[#0E1117] border border-slate-200 dark:border-[#232732] space-y-1.5">
                        <select
                          aria-label="Audio asset channel"
                          value={uploadAudioCategory}
                          onChange={(e) =>
                            setUploadAudioCategory(e.target.value as StudioAudioCategory)
                          }
                          className="w-full px-2 py-1 rounded bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#2A3040] text-[11px] text-slate-800 dark:text-slate-200"
                        >
                          {(['sfx', 'bgm', 'ui', 'ambient'] as StudioAudioCategory[]).map((cat) => (
                            <option key={cat} value={cat}>
                              {lang === 'id'
                                ? AUDIO_CATEGORY_LABELS[cat].id
                                : AUDIO_CATEGORY_LABELS[cat].en}
                            </option>
                          ))}
                        </select>

                        <label className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-dashed border-blue-400/70 dark:border-blue-500/60 bg-blue-50/60 dark:bg-blue-950/25 text-[11px] font-semibold text-blue-700 dark:text-blue-300 hover:bg-blue-100/70 dark:hover:bg-blue-950/45 cursor-pointer">
                          <Upload className="w-3.5 h-3.5" />
                          <span>
                            {lang === 'id' ? 'Unggah Audio (.mp3/.wav)' : 'Upload Audio'}
                          </span>
                          <input
                            type="file"
                            accept="audio/*,.mp3,.wav,.ogg,.webm,.m4a,.aac"
                            onChange={handleAudioAssetUpload}
                            className="sr-only"
                          />
                        </label>

                        {audioUploadNotice && (
                          <p className="text-[10px] text-slate-600 dark:text-slate-300 leading-snug">
                            {audioUploadNotice}
                          </p>
                        )}
                      </div>

                      {/* Uploaded Audio Clips */}
                      {project.audioAssets.length === 0 ? (
                        <p className="px-1 text-[10px] text-slate-500 dark:text-slate-400 leading-relaxed">
                          {lang === 'id'
                            ? 'Belum ada audio unggahan. Backsound & SFX bawaan tetap aktif otomatis.'
                            : 'No custom audio yet. Built-in synth BGM & SFX work automatically.'}
                        </p>
                      ) : (
                        <div className="space-y-1">
                          {project.audioAssets.map((asset) => (
                            <div
                              key={asset.id}
                              className="p-1.5 rounded-lg bg-slate-50 dark:bg-[#0E1117] border border-slate-200 dark:border-[#232732] space-y-1"
                            >
                              <div className="flex items-center justify-between gap-1">
                                <span className="font-mono text-[11px] font-semibold text-slate-800 dark:text-slate-100 truncate">
                                  {asset.key}
                                </span>
                                <span className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400 shrink-0">
                                  {AUDIO_CATEGORY_LABELS[asset.category].short}
                                </span>
                              </div>
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                                  {(asset.sizeBytes / 1024).toFixed(0)} KB
                                </span>
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    title="Putar pratinjau audio"
                                    onClick={() =>
                                      soundEngine.playDataUrl(
                                        asset.dataUrl,
                                        asset.category === 'ambient' ? 'bgm' : asset.category
                                      )
                                    }
                                    className="p-1 rounded bg-white dark:bg-[#171B24] border border-slate-200 dark:border-[#2A3040] text-blue-600 dark:text-blue-400 cursor-pointer"
                                  >
                                    <Play className="w-2.5 h-2.5" />
                                  </button>
                                  <button
                                    type="button"
                                    title={asset.loop ? 'Loop aktif' : 'Loop mati'}
                                    onClick={() =>
                                      applyProjectChange({
                                        ...project,
                                        audioAssets: project.audioAssets.map((a) =>
                                          a.id === asset.id ? { ...a, loop: !a.loop } : a
                                        ),
                                      })
                                    }
                                    className={`p-1 rounded border cursor-pointer ${
                                      asset.loop
                                        ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 text-emerald-600 dark:text-emerald-300'
                                        : 'bg-white dark:bg-[#171B24] border-slate-200 dark:border-[#2A3040] text-slate-400'
                                    }`}
                                  >
                                    <Repeat className="w-2.5 h-2.5" />
                                  </button>
                                  <button
                                    type="button"
                                    title="Sisipkan vzAudio.play di kode"
                                    onClick={() =>
                                      insertJsSnippet(`window.vzAudio.play('${asset.key}');`)
                                    }
                                    className="p-1 rounded bg-white dark:bg-[#171B24] border border-slate-200 dark:border-[#2A3040] text-slate-600 dark:text-slate-300 cursor-pointer"
                                  >
                                    <Code2 className="w-2.5 h-2.5" />
                                  </button>
                                  <button
                                    type="button"
                                    title="Hapus audio"
                                    onClick={() =>
                                      applyProjectChange({
                                        ...project,
                                        audioAssets: project.audioAssets.filter(
                                          (a) => a.id !== asset.id
                                        ),
                                      })
                                    }
                                    className="p-1 rounded bg-white dark:bg-[#171B24] border border-slate-200 dark:border-[#2A3040] text-rose-500 cursor-pointer"
                                  >
                                    <Trash2 className="w-2.5 h-2.5" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Root Manifest: vz.game.json */}
                <div className="pt-1 border-t border-slate-100 dark:border-[#1E232F]">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFilePath('vz.game.json');
                      setWorkspaceTab('settings');
                    }}
                    className={`w-full flex items-center gap-1.5 px-2 py-1 rounded-md font-mono text-[11px] cursor-pointer ${
                      workspaceTab === 'settings'
                        ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 font-semibold'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1A1F2B]'
                    }`}
                  >
                    <FileJson className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                    <span>vz.game.json</span>
                  </button>
                </div>

                {/* Import external HTML/CSS/JS file */}
                <div className="pt-2 px-1">
                  <label className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-slate-50 dark:bg-[#171B24] hover:border-blue-500 text-[11px] font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{lang === 'id' ? 'Impor HTML/CSS/JS' : 'Import Code'}</span>
                    <input
                      type="file"
                      accept=".html,.htm,.css,.js"
                      onChange={handleCodeFileUpload}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>
            </aside>

            {/* CENTER PANE: Active Editor Workspace */}
            <section className="rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] p-4 min-w-0">
              {workspaceTab === 'visual' && (
                <div className="space-y-3">
                  {project.codeMode === 'manual' && (
                    <div className="px-3 py-2 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="text-amber-800 dark:text-amber-300">
                        {lang === 'id'
                          ? 'Mode Kode Manual aktif. Aktifkan Sinkron Visual agar perubahan Drag & Drop langsung memperbarui Preview.'
                          : 'Manual Code mode is active. Re-enable Visual Sync to compile canvas changes into Preview.'}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          applyProjectChange({ ...project, codeMode: 'visual_sync' })
                        }
                        className="px-2.5 py-1 rounded-md bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-semibold cursor-pointer"
                      >
                        {lang === 'id' ? 'Sinkronkan dari Visual' : 'Sync from Visual'}
                      </button>
                    </div>
                  )}
                  <StudioVisualCanvas
                    lang={lang}
                    project={project}
                    selectedEntityId={selectedEntityId}
                    onSelectEntity={setSelectedEntityId}
                    onChangeProject={applyProjectChange}
                  />
                </div>
              )}

              {workspaceTab === 'logic' && (
                <StudioLogicBlocks
                  lang={lang}
                  project={project}
                  onChangeProject={applyProjectChange}
                />
              )}

              {workspaceTab === 'code' && (
                <div className="space-y-3" data-testid="studio-code-editor">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-[#232732]">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileCode2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                      <span className="font-mono text-xs font-bold text-slate-900 dark:text-white truncate">
                        {selectedFilePath}
                      </span>
                      <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                        ({activeFileInfo.langLabel})
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          applyProjectChange({
                            ...project,
                            codeMode:
                              project.codeMode === 'visual_sync' ? 'manual' : 'visual_sync',
                          })
                        }
                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                          project.codeMode === 'visual_sync'
                            ? 'bg-emerald-50 dark:bg-emerald-950/35 border-emerald-400 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                            : 'bg-slate-50 dark:bg-[#171B24] border-slate-200 dark:border-[#2A3040] text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {project.codeMode === 'visual_sync'
                          ? lang === 'id'
                            ? 'Auto-Sync Visual: ON'
                            : 'Visual Auto-Sync: ON'
                          : lang === 'id'
                          ? 'Mode Kode Manual'
                          : 'Manual Code Mode'}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          insertJsSnippet(
                            `window.vzAudio.play('${project.audioAssets[0]?.key || 'pickup_sfx'}');`
                          )
                        }
                        className="px-2 py-1 rounded-lg bg-slate-50 dark:bg-[#171B24] border border-slate-200 dark:border-[#2A3040] hover:border-blue-500 font-mono text-[10px] text-slate-700 dark:text-slate-200 cursor-pointer"
                      >
                        + vzAudio
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          insertJsSnippet(
                            `window.vzGamesBridge.multiplayer.sendMove({ action: 'custom_move', score: 10 });`
                          )
                        }
                        className="px-2 py-1 rounded-lg bg-slate-50 dark:bg-[#171B24] border border-slate-200 dark:border-[#2A3040] hover:border-blue-500 font-mono text-[10px] text-slate-700 dark:text-slate-200 cursor-pointer"
                      >
                        + Multiplayer API
                      </button>
                    </div>
                  </div>

                  {/* Line-Numbered Code Surface */}
                  <div className="rounded-xl border border-slate-200 dark:border-[#232732] bg-[#FAFAFA] dark:bg-[#0B0D11] max-h-[520px] overflow-y-auto flex items-stretch">
                    <div
                      aria-hidden="true"
                      className="select-none py-3 px-2.5 bg-slate-100/80 dark:bg-[#0E1117] border-r border-slate-200 dark:border-[#1E232F] font-mono text-[11px] leading-[1.6] text-right text-slate-400 dark:text-slate-600 tabular-nums shrink-0"
                    >
                      {Array.from({ length: activeLineCount }, (_, i) => (
                        <div key={i}>{i + 1}</div>
                      ))}
                    </div>
                    <textarea
                      aria-label={`Code editor for ${selectedFilePath}`}
                      readOnly={!activeFileInfo.editable}
                      rows={Math.max(22, activeLineCount)}
                      wrap="off"
                      spellCheck={false}
                      value={activeFileInfo.content}
                      onChange={(e) => handleActiveCodeChange(e.target.value)}
                      className="flex-1 min-w-0 p-3 bg-transparent text-slate-900 dark:text-slate-100 font-mono text-xs leading-[1.6] whitespace-pre overflow-x-auto overflow-y-hidden focus:outline-none resize-none"
                    />
                  </div>

                  <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                    API Bridge: <span className="text-blue-600 dark:text-blue-400">window.vzAudio.play(key)</span> ·{' '}
                    <span className="text-blue-600 dark:text-blue-400">window.vzGamesBridge.reportScore(score, label)</span> ·{' '}
                    <span className="text-blue-600 dark:text-blue-400">window.vzGamesBridge.multiplayer.sendMove(obj)</span>
                  </p>
                </div>
              )}

              {workspaceTab === 'settings' && (
                <form onSubmit={handleSubmit} className="space-y-5" data-testid="studio-settings-panel">
                  {/* Play Mode & Community Multiplayer Config */}
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0E1117] border border-slate-200 dark:border-[#232732] space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Users className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                        <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                          {lang === 'id'
                            ? 'Mode Permainan & Multiplayer Komunitas'
                            : 'Play Mode & Community Multiplayer'}
                        </h3>
                      </div>
                      {project.playMode !== 'solo' && (
                        <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                          <span>{lang === 'id' ? 'Maks Pemain:' : 'Max Players:'}</span>
                          <select
                            value={project.maxPlayers}
                            onChange={(e) =>
                              applyProjectChange({
                                ...project,
                                maxPlayers: Number(e.target.value) || 2,
                              })
                            }
                            className="px-2 py-1 rounded bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#2A3040] font-mono text-xs text-slate-900 dark:text-white"
                          >
                            {[2, 3, 4, 6, 8].map((n) => (
                              <option key={n} value={n}>
                                {n} {lang === 'id' ? 'Pemain' : 'Players'}
                              </option>
                            ))}
                          </select>
                        </label>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {PLAY_MODE_META.map((pm) => (
                        <button
                          key={pm.id}
                          type="button"
                          onClick={() => handlePlayModeSwitch(pm.id)}
                          className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                            project.playMode === pm.id
                              ? 'bg-blue-50 dark:bg-blue-950/35 border-blue-600 text-slate-900 dark:text-white'
                              : 'bg-white dark:bg-[#13161C] border-slate-200 dark:border-[#252B39] text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          <div className="font-semibold text-xs flex items-center gap-1.5">
                            {pm.id === 'online' || pm.id === 'triple' ? (
                              <Globe className="w-3.5 h-3.5 text-emerald-500" />
                            ) : (
                              <Gamepad2 className="w-3.5 h-3.5 text-blue-500" />
                            )}
                            <span>{lang === 'id' ? pm.labelId : pm.labelEn}</span>
                          </div>
                          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                            {lang === 'id' ? pm.descId : pm.descEn}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Metadata & Routing */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="studio-title"
                        className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                      >
                        {t.studio.fieldTitle}
                      </label>
                      <input
                        id="studio-title"
                        type="text"
                        required
                        value={title}
                        onChange={(e) => {
                          setTitle(e.target.value);
                          if (!editingId && !slug) setSlug(normalizeSlug(e.target.value));
                        }}
                        className="w-full px-3 py-2 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0D11] border border-slate-300 dark:border-[#2A3040] text-sm text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="studio-slug"
                        className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                      >
                        {t.studio.fieldSlug}
                      </label>
                      <input
                        id="studio-slug"
                        type="text"
                        required
                        value={slug}
                        onChange={(e) => setSlug(normalizeSlug(e.target.value))}
                        placeholder="arena-komunitas-vz"
                        className="w-full px-3 py-2 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0D11] border border-slate-300 dark:border-[#2A3040] font-mono text-sm text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>

                  {/* Routing Kind — Community locked to /play/$slug; Standalone only for Admin Owner & Whitelist */}
                  <div className="space-y-2">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        data-testid="studio-routing-mini"
                        onClick={() => setRoutingKind('mini')}
                        className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                          routingKind === 'mini'
                            ? 'bg-blue-50 dark:bg-blue-950/35 border-blue-600 text-slate-900 dark:text-white'
                            : 'bg-[#FAFAFA] dark:bg-[#0B0D11] border-slate-200 dark:border-[#252B39] text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-xs">Mini-Game (Portal)</span>
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300">
                            {lang === 'id' ? 'SSL Otomatis' : 'Auto SSL'}
                          </span>
                        </div>
                        <div className="mt-0.5 font-mono text-[11px] text-blue-600 dark:text-blue-400">
                          games.vz.gay/play/{slugValidation.normalized || 'slug'}
                        </div>
                      </button>

                      {canPublishStandalone ? (
                        <button
                          type="button"
                          data-testid="studio-routing-standalone"
                          onClick={() => setRoutingKind('standalone')}
                          className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                            routingKind === 'standalone'
                              ? 'bg-emerald-50 dark:bg-emerald-950/35 border-emerald-600 text-slate-900 dark:text-white'
                              : 'bg-[#FAFAFA] dark:bg-[#0B0D11] border-slate-200 dark:border-[#252B39] text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-xs">Standalone (*.game.vz.gay)</span>
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300">
                              {standaloneAccess.source === 'admin'
                                ? 'Admin Owner'
                                : lang === 'id'
                                ? 'Whitelist Aktif'
                                : 'Whitelisted'}
                            </span>
                          </div>
                          <div className="mt-0.5 font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                            {slugValidation.normalized || 'slug'}.game.vz.gay
                          </div>
                        </button>
                      ) : (
                        <div
                          data-testid="studio-routing-standalone-locked"
                          className="text-left p-3 rounded-xl border border-dashed border-amber-300 dark:border-amber-800/70 bg-amber-50/40 dark:bg-amber-950/15 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 font-semibold text-xs text-slate-800 dark:text-slate-200">
                              <Lock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                              <span>Standalone (*.game.vz.gay)</span>
                            </span>
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300">
                              {lang === 'id' ? 'Terkunci' : 'Locked'}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">
                            {lang === 'id'
                              ? 'Subdomain tingkat ke-4 memerlukan sertifikat SSL khusus Cloudflare. Publikasi otomatis dikunci ke /play/$slug.'
                              : '4th-level subdomains require manual Cloudflare SSL provisioning. Auto-publishing is locked to /play/$slug.'}
                          </p>
                          {findLatestRequestForSlug(slugValidation.normalized || slug || title)?.status ===
                          'pending' ? (
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-900/40 text-amber-900 dark:text-amber-200 text-[11px] font-semibold">
                              <Lock className="w-3 h-3" />
                              <span>
                                {lang === 'id'
                                  ? 'Permintaan Akses Sedang Ditinjau'
                                  : 'Access Request Pending Review'}
                              </span>
                            </div>
                          ) : (
                            <button
                              type="button"
                              data-testid="studio-settings-request-standalone-btn"
                              onClick={() =>
                                setStandaloneModalTarget({
                                  gameId: editingId,
                                  gameTitle: title.trim() || 'Game Baru',
                                  gameSlug: slugValidation.normalized || slug || title,
                                })
                              }
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-semibold cursor-pointer"
                            >
                              <Send className="w-3 h-3" />
                              <span>
                                {lang === 'id'
                                  ? 'Ajukan Akses Standalone URL'
                                  : 'Request Standalone URL'}
                              </span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="studio-subtitle"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                    >
                      {t.studio.fieldSubtitle}
                    </label>
                    <input
                      id="studio-subtitle"
                      type="text"
                      value={subtitle}
                      onChange={(e) => setSubtitle(e.target.value)}
                      placeholder="Deskripsi singkat 1 baris untuk katalog games.vz.gay"
                      className="w-full px-3 py-2 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0D11] border border-slate-300 dark:border-[#2A3040] text-sm text-slate-900 dark:text-white"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label
                        htmlFor="studio-category"
                        className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                      >
                        {t.studio.fieldCategory}
                      </label>
                      <select
                        id="studio-category"
                        value={category}
                        onChange={(e) => setCategory(e.target.value as GameCategory)}
                        className="w-full px-2.5 py-2 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0D11] border border-slate-300 dark:border-[#2A3040] text-xs text-slate-900 dark:text-white"
                      >
                        <option value="arcade_reflex">{t.hub.categories.arcade_reflex}</option>
                        <option value="action_shooter">{t.hub.categories.action_shooter}</option>
                        <option value="strategy_board">{t.hub.categories.strategy_board}</option>
                        <option value="card_casino">{t.hub.categories.card_casino}</option>
                        <option value="education_quiz">{t.hub.categories.education_quiz}</option>
                        <option value="casual_relax">{t.hub.categories.casual_relax}</option>
                        <option value="logic_puzzle">{t.hub.categories.logic_puzzle}</option>
                        <option value="word_language">{t.hub.categories.word_language}</option>
                        <option value="memory_focus">{t.hub.categories.memory_focus}</option>
                        <option value="simulation_tycoon">{t.hub.categories.simulation_tycoon}</option>
                        <option value="narrative_interactive">{t.hub.categories.narrative_interactive}</option>
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="studio-status"
                        className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                      >
                        {t.studio.fieldStatus}
                      </label>
                      <select
                        id="studio-status"
                        value={status}
                        onChange={(e) => setStatus(e.target.value as GamePublishStatus)}
                        className="w-full px-2.5 py-2 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0D11] border border-slate-300 dark:border-[#2A3040] text-xs text-slate-900 dark:text-white"
                      >
                        <option value="published">Published (Publik)</option>
                        <option value="unlisted">Unlisted (Tautan Saja)</option>
                        <option value="draft">Draft (Pribadi)</option>
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="studio-version"
                        className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                      >
                        Version
                      </label>
                      <input
                        id="studio-version"
                        type="text"
                        value={version}
                        onChange={(e) => setVersion(e.target.value)}
                        className="w-full px-2.5 py-2 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0D11] border border-slate-300 dark:border-[#2A3040] font-mono text-xs text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>

                  {/* Audiences */}
                  <div className="space-y-2">
                    <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      {t.studio.fieldAudience}
                    </span>
                    <div className="flex flex-wrap gap-2" role="group" aria-label={t.studio.fieldAudience}>
                      {(['all_ages', 'kids', 'teens', 'adults', 'seniors'] as AudienceSegment[]).map(
                        (seg) => {
                          const isActive =
                            seg === 'all_ages'
                              ? isAllAgesActive
                              : !isAllAgesActive && audiences.includes(seg);
                          return (
                            <button
                              key={seg}
                              type="button"
                              data-testid={`studio-audience-${seg}`}
                              aria-pressed={isActive}
                              onClick={() => toggleAudience(seg)}
                              className={`min-h-[40px] sm:min-h-0 px-3.5 py-2 sm:py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                                isActive
                                  ? 'bg-slate-900 dark:bg-blue-600 text-white border-transparent'
                                  : 'bg-[#FAFAFA] dark:bg-[#0B0D11] border-slate-200 dark:border-[#2A3040] text-slate-700 dark:text-slate-200 hover:border-blue-500 hover:text-slate-900 dark:hover:text-white'
                              }`}
                            >
                              {t.hub.audiences[seg]}
                            </button>
                          );
                        }
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {lang === 'id'
                        ? 'Klik usia spesifik untuk menonaktifkan Semua Usia secara otomatis, atau pilih beberapa kelompok usia sekaligus.'
                        : 'Click any specific age to switch from All Ages automatically, or combine multiple age groups.'}
                    </p>
                    <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 pt-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={seniorFriendly}
                        onChange={(e) => setSeniorFriendly(e.target.checked)}
                        className="rounded border-slate-300"
                      />
                      <span>{t.studio.fieldSenior}</span>
                    </label>
                  </div>

                  {routingKind === 'standalone' && (
                    <div>
                      <label
                        htmlFor="studio-ext-url"
                        className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                      >
                        {t.studio.fieldExternalUrl}
                      </label>
                      <input
                        id="studio-ext-url"
                        type="url"
                        value={externalSubdomainUrl}
                        onChange={(e) => setExternalSubdomainUrl(e.target.value)}
                        placeholder={`https://${slugValidation.normalized || 'game-anda'}.game.vz.gay`}
                        className="w-full px-3 py-2 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0D11] border border-slate-300 dark:border-[#2A3040] font-mono text-xs text-slate-900 dark:text-white"
                      />
                    </div>
                  )}

                  {/* Starter Code Templates */}
                  <div className="pt-3 border-t border-slate-200 dark:border-[#232732] space-y-2">
                    <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {t.studio.templatesLabel}
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const fresh = createDefaultStudioProject(project.playMode);
                          applyProjectChange(fresh);
                          setWorkspaceTab('visual');
                        }}
                        className="text-left p-3 rounded-xl bg-blue-50/70 dark:bg-blue-950/25 border border-blue-200 dark:border-blue-800/60 hover:border-blue-500 cursor-pointer"
                      >
                        <div className="font-semibold text-xs text-slate-900 dark:text-white">
                          {lang === 'id' ? 'Kanvas Visual + Blok Logika' : 'Visual Canvas + Logic Blocks'}
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">
                          {lang === 'id'
                            ? 'Template bawaan Drag & Drop siap Solo, Lokal 2P, dan Online.'
                            : 'Default Drag & Drop starter ready for Solo, Local 2P, and Online.'}
                        </p>
                      </button>

                      {CREATOR_STARTER_TEMPLATES.map((tpl) => (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => {
                            setProject((prev) => ({ ...prev, codeMode: 'manual' }));
                            setSourceHtml(tpl.html);
                            setSourceCss(tpl.css);
                            setSourceJs(tpl.js);
                            setWorkspaceTab('code');
                          }}
                          className="text-left p-3 rounded-xl bg-slate-50 dark:bg-[#0E1117] border border-slate-200 dark:border-[#232732] hover:border-blue-500 cursor-pointer"
                        >
                          <div className="font-semibold text-xs text-slate-900 dark:text-white">
                            {lang === 'id' ? tpl.labelId : tpl.labelEn}
                          </div>
                          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                            {lang === 'id' ? tpl.summaryId : tpl.summaryEn}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>
                </form>
              )}
            </section>

            {/* RIGHT PANE: Side-by-Side Live Preview (AI Studio / Builder Style) */}
            {showPreviewPane && (
              <aside
                aria-label="Live Game Preview"
                data-testid="studio-live-preview"
                className="rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] overflow-hidden flex flex-col lg:col-span-2 xl:col-span-1"
              >
                {/* Preview Header */}
                <div className="px-3 py-2.5 border-b border-slate-200 dark:border-[#232732] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Play className="w-3.5 h-3.5 text-emerald-500" />
                    <span className="font-display text-xs font-bold text-slate-900 dark:text-white">
                      Live Preview
                    </span>
                    <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                      {project.playMode.toUpperCase()}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-[#2A3040] bg-slate-50 dark:bg-[#0B0D11] p-0.5">
                      <button
                        type="button"
                        aria-label="Desktop preview"
                        onClick={() => setPreviewDevice('desktop')}
                        className={`p-1 rounded cursor-pointer ${
                          previewDevice === 'desktop'
                            ? 'bg-white dark:bg-[#1E2433] text-blue-600 dark:text-blue-400'
                            : 'text-slate-500'
                        }`}
                      >
                        <Monitor className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Mobile preview"
                        onClick={() => setPreviewDevice('mobile')}
                        className={`p-1 rounded cursor-pointer ${
                          previewDevice === 'mobile'
                            ? 'bg-white dark:bg-[#1E2433] text-blue-600 dark:text-blue-400'
                            : 'text-slate-500'
                        }`}
                      >
                        <Smartphone className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <AudioMixerControl lang={lang} compact />

                    <button
                      type="button"
                      onClick={() => {
                        setSimOnlineConnected(false);
                        setPreviewNonce((n) => n + 1);
                      }}
                      title={lang === 'id' ? 'Muat ulang preview' : 'Reload preview'}
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-slate-50 dark:bg-[#171B24] text-slate-600 dark:text-slate-300 hover:border-blue-500 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Preview Iframe Stage */}
                <div className="p-3 bg-slate-100/70 dark:bg-[#0A0C10]">
                  <div
                    className={`rounded-xl overflow-hidden border border-slate-300 dark:border-[#272E3E] bg-[#090d16] transition-all ${
                      previewDevice === 'mobile' ? 'max-w-[330px] mx-auto' : 'w-full'
                    }`}
                  >
                    <iframe
                      key={previewNonce}
                      ref={previewIframeRef}
                      onLoad={pushMixerToPreview}
                      title="VZ Game Maker live preview"
                      srcDoc={previewDoc}
                      sandbox="allow-scripts"
                      referrerPolicy="no-referrer"
                      className={`w-full border-0 block ${
                        previewDevice === 'mobile' ? 'h-[380px] sm:h-[430px]' : 'h-[280px] sm:h-[340px]'
                      }`}
                    />
                  </div>
                </div>

                {/* Online Room Simulator + Runtime Output Console */}
                <div className="p-3 border-t border-slate-200 dark:border-[#232732] space-y-2.5 bg-white dark:bg-[#13161C]">
                  {(project.playMode === 'online' || project.playMode === 'triple') && (
                    <div className="flex flex-wrap items-center justify-between gap-2 p-2 rounded-lg bg-slate-50 dark:bg-[#0E1117] border border-slate-200 dark:border-[#232732]">
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                        <Radio
                          className={`w-3.5 h-3.5 ${
                            simOnlineConnected ? 'text-emerald-500' : 'text-blue-500'
                          }`}
                        />
                        <span>
                          {simOnlineConnected
                            ? lang === 'id'
                              ? 'Room Simulasi VZ9024 Aktif'
                              : 'Sim Room VZ9024 Active'
                            : lang === 'id'
                            ? 'Uji Sinkron Multiplayer Online'
                            : 'Test Online Multiplayer Sync'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={simulateOnlineRoomInPreview}
                        className="px-2.5 py-1 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0"
                      >
                        {lang === 'id' ? 'Simulasi Room' : 'Simulate Room'}
                      </button>
                    </div>
                  )}

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1 font-mono font-semibold">
                        <Volume2 className="w-3 h-3" />
                        <span>RUNTIME LOG &amp; BRIDGE</span>
                      </span>
                      {runtimeLogs.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setRuntimeLogs([])}
                          className="text-[10px] hover:text-slate-800 dark:hover:text-white cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <div className="p-2 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0D11] border border-slate-200 dark:border-[#232732] font-mono text-[10px] text-slate-600 dark:text-slate-300 min-h-[58px] max-h-[92px] overflow-y-auto space-y-0.5">
                      {runtimeLogs.length === 0 ? (
                        <div className="text-slate-400 dark:text-slate-500">
                          {lang === 'id'
                            ? 'Mainkan preview di atas (WASD / Panah / Klik kanvas). Event skor, audio & multiplayer tampil di sini.'
                            : 'Play the preview above (WASD / Arrows / Click canvas). Score, audio & multiplayer events appear here.'}
                        </div>
                      ) : (
                        runtimeLogs.map((line, idx) => <div key={idx}>{line}</div>)
                      )}
                    </div>
                  </div>
                </div>
              </aside>
            )}
          </div>
        </div>
      )}

      {/* Standalone Multi-OS PWA App Export Modal */}
      {pwaExportOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lang === 'id' ? 'Ekspor Paket Aplikasi PWA' : 'Export PWA App Bundle'}
          data-testid="studio-pwa-export-modal"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPwaExportOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 p-0 sm:p-4"
        >
          <div className="w-full sm:max-w-lg max-h-[90dvh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] p-5 pb-safe space-y-4 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-mono text-[11px] text-blue-600 dark:text-blue-400">
                  MULTI-OS PWA APP EXPORTER
                </p>
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  {lang === 'id'
                    ? 'Ekspor Game sebagai Aplikasi PWA'
                    : 'Export Game as Standalone PWA App'}
                </h3>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                  {lang === 'id'
                    ? 'Siap dipasang sebagai aplikasi offline di Android, iOS, iPadOS, macOS, Windows, Linux, & ChromeOS.'
                    : 'Ready to install as an offline app on Android, iOS, iPadOS, macOS, Windows, Linux, & ChromeOS.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPwaExportOpen(false)}
                aria-label={lang === 'id' ? 'Tutup modal ekspor PWA' : 'Close PWA export modal'}
                className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-[#1B202C] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="font-semibold text-slate-700 dark:text-slate-200 flex items-center justify-between">
                  <span>{lang === 'id' ? 'Nama Singkat Ikon' : 'Short App Name'}</span>
                  <span className="font-mono text-[10px] text-slate-500">
                    {pwaShortName.length}/12
                  </span>
                </span>
                <input
                  type="text"
                  maxLength={12}
                  value={pwaShortName}
                  onChange={(e) => setPwaShortName(e.target.value.slice(0, 12))}
                  className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0D11] border border-slate-200 dark:border-[#2A3040] text-slate-900 dark:text-white"
                />
              </label>

              <label className="space-y-1">
                <span className="font-semibold text-slate-700 dark:text-slate-200 block">
                  {lang === 'id' ? 'Orientasi Layar' : 'Screen Orientation'}
                </span>
                <select
                  value={pwaOrientation}
                  onChange={(e) => setPwaOrientation(e.target.value as StudioPwaOrientation)}
                  className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#0B0D11] border border-slate-200 dark:border-[#2A3040] text-slate-900 dark:text-white"
                >
                  <option value="any">{lang === 'id' ? 'Bebas (Otomatis)' : 'Any (Auto)'}</option>
                  <option value="portrait">{lang === 'id' ? 'Potret (Vertikal)' : 'Portrait'}</option>
                  <option value="landscape">{lang === 'id' ? 'Lanskap (Horizontal)' : 'Landscape'}</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="font-semibold text-slate-700 dark:text-slate-200 block">
                  {lang === 'id' ? 'Warna Tema Aplikasi' : 'App Theme Color'}
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={pwaThemeColor}
                    onChange={(e) => setPwaThemeColor(e.target.value)}
                    className="w-10 h-10 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-transparent cursor-pointer"
                  />
                  <input
                    type="text"
                    value={pwaThemeColor}
                    onChange={(e) => setPwaThemeColor(e.target.value)}
                    className="flex-1 min-h-[40px] px-2.5 py-1.5 rounded-lg font-mono bg-slate-50 dark:bg-[#0B0D11] border border-slate-200 dark:border-[#2A3040] text-slate-900 dark:text-white"
                  />
                </div>
              </label>

              <label className="space-y-1">
                <span className="font-semibold text-slate-700 dark:text-slate-200 block">
                  {lang === 'id' ? 'Warna Latar Splash' : 'Splash Background'}
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={pwaBgColor}
                    onChange={(e) => setPwaBgColor(e.target.value)}
                    className="w-10 h-10 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-transparent cursor-pointer"
                  />
                  <input
                    type="text"
                    value={pwaBgColor}
                    onChange={(e) => setPwaBgColor(e.target.value)}
                    className="flex-1 min-h-[40px] px-2.5 py-1.5 rounded-lg font-mono bg-slate-50 dark:bg-[#0B0D11] border border-slate-200 dark:border-[#2A3040] text-slate-900 dark:text-white"
                  />
                </div>
              </label>
            </div>

            {/* Included files overview */}
            <div className="rounded-xl border border-slate-200 dark:border-[#232732] bg-slate-50/70 dark:bg-[#0E1117] p-3 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                <span>
                  {lang === 'id' ? 'Isi Arsip Paket PWA (.zip):' : 'Included in PWA Archive (.zip):'}
                </span>
                <span className="font-mono text-blue-600 dark:text-blue-400">
                  {
                    buildStudioPwaFiles({
                      title: title.trim() || 'VZ Studio Game',
                      shortName: pwaShortName,
                      slug: slugValidation.normalized || 'vz-studio-game',
                      themeColor: pwaThemeColor,
                      backgroundColor: pwaBgColor,
                      orientation: pwaOrientation,
                      html: effectiveBundle.html,
                      css: effectiveBundle.css,
                      js: effectiveBundle.js,
                    }).length
                  }{' '}
                  files
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                <span>• index.html (PWA + Game)</span>
                <span>• manifest.webmanifest</span>
                <span>• sw.js (Offline Cache)</span>
                <span>• icon.svg (Vector)</span>
                <span>• icon-192.png (192×192)</span>
                <span>• icon-512.png (Maskable)</span>
                <span className="col-span-2">• README.txt (Panduan Deploy &amp; Pasang Multi-OS)</span>
              </div>
            </div>

            {pwaExportNotice && (
              <div
                role="status"
                data-testid="studio-pwa-export-notice"
                className="px-3 py-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/60 text-xs font-medium text-emerald-800 dark:text-emerald-300"
              >
                {pwaExportNotice}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                data-testid="studio-download-pwa-zip-btn"
                onClick={handleDownloadPwaZip}
                className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
              >
                <Package className="w-4 h-4 shrink-0" />
                <span>{lang === 'id' ? 'Unduh Paket PWA (.zip)' : 'Download PWA Bundle (.zip)'}</span>
              </button>
              <button
                type="button"
                data-testid="studio-download-html-btn"
                onClick={handleDownloadStandaloneHtml}
                className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#181C26] hover:border-blue-500 text-slate-800 dark:text-slate-200 text-sm font-semibold cursor-pointer"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>{lang === 'id' ? 'HTML Tunggal' : 'Single HTML'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <StandaloneRequestModal
        isOpen={Boolean(standaloneModalTarget)}
        lang={lang}
        user={user}
        initialGameId={standaloneModalTarget?.gameId}
        initialGameTitle={standaloneModalTarget?.gameTitle || title}
        initialGameSlug={standaloneModalTarget?.gameSlug || slugValidation.normalized || slug}
        getAccessToken={getAccessToken}
        onOpenSso={onOpenSso}
        onSubmitted={(record) => {
          setStandaloneAccess((prev) => ({
            ...prev,
            myRequests: [record, ...prev.myRequests.filter((r) => r.ticketId !== record.ticketId)],
          }));
          setSuccessMsg(
            lang === 'id'
              ? `Permintaan akses Standalone (${record.gameSlug}.game.vz.gay) tercatat dengan tiket ${record.ticketId}.`
              : `Standalone URL access request (${record.gameSlug}.game.vz.gay) submitted under ticket ${record.ticketId}.`
          );
        }}
        onClose={() => setStandaloneModalTarget(null)}
      />
    </div>
  );
}
