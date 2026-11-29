import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bookmark,
  Check,
  Clock,
  Copy,
  Download,
  ExternalLink,
  FolderPlus,
  Globe,
  GripVertical,
  HardDrive,
  Heart,
  History,
  ListPlus,
  Lock,
  Play,
  Plus,
  Search,
  Share2,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { getCopy } from '../data/i18n';
import type { UserLibraryController } from '../hooks/useUserLibrary';
import { useOfflineCache } from '../hooks/useOfflineCache';
import type {
  AuthUser,
  CollectionCoverTheme,
  CollectionVisibility,
  GameCollectionRecord,
  GameRecord,
  Language,
} from '../types/games';
import { isCacheablePortalGame } from '../utils/offlineCachePolicy';
import { resolveGameDestination } from '../utils/routingEngine';
import { buildCollectionShareUrl } from '../utils/userLibraryPolicy';
import { GameIcon } from './GameIcon';

export type CollectionsTab = 'playlists' | 'favorites' | 'history';

interface CollectionsPageViewProps {
  lang: Language;
  user: AuthUser;
  games: GameRecord[];
  library: UserLibraryController;
  initialTab?: CollectionsTab;
  initialSelectedCollectionId?: string | null;
  onPlayMiniGame: (game: GameRecord) => void;
  onOpenStandalonePreview: (game: GameRecord) => void;
  onOpenSharedCode: (shareCode: string) => void;
  onOpenOfflineDrawer: () => void;
  onOpenAddToCollection: (game: GameRecord) => void;
  onOpenSso: () => void;
  onNavigateHub: () => void;
}

const COVER_THEME_ACCENT: Record<CollectionCoverTheme, string> = {
  cobalt: 'bg-blue-50 dark:bg-blue-950/35 text-blue-700 dark:text-blue-300 border-blue-200/70 dark:border-blue-900/60',
  emerald: 'bg-emerald-50 dark:bg-emerald-950/35 text-emerald-700 dark:text-emerald-300 border-emerald-200/70 dark:border-emerald-900/60',
  amber: 'bg-amber-50 dark:bg-amber-950/35 text-amber-800 dark:text-amber-300 border-amber-200/70 dark:border-amber-900/60',
  rose: 'bg-rose-50 dark:bg-rose-950/35 text-rose-700 dark:text-rose-300 border-rose-200/70 dark:border-rose-900/60',
  teal: 'bg-teal-50 dark:bg-teal-950/35 text-teal-700 dark:text-teal-300 border-teal-200/70 dark:border-teal-900/60',
  slate: 'bg-slate-100 dark:bg-[#1B202C] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-[#2A3040]',
};

const COVER_THEME_SWATCH: { key: CollectionCoverTheme; dot: string; labelId: string; labelEn: string }[] = [
  { key: 'cobalt', dot: 'bg-blue-600', labelId: 'Biru', labelEn: 'Cobalt' },
  { key: 'emerald', dot: 'bg-emerald-600', labelId: 'Zamrud', labelEn: 'Emerald' },
  { key: 'amber', dot: 'bg-amber-500', labelId: 'Amber', labelEn: 'Amber' },
  { key: 'rose', dot: 'bg-rose-600', labelId: 'Mawar', labelEn: 'Rose' },
  { key: 'teal', dot: 'bg-teal-600', labelId: 'Teal', labelEn: 'Teal' },
  { key: 'slate', dot: 'bg-slate-600', labelId: 'Abu', labelEn: 'Slate' },
];

export function formatRelativePlayTime(isoDate: string, lang: Language): string {
  const ts = Date.parse(isoDate);
  if (!Number.isFinite(ts)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return lang === 'id' ? 'Baru saja' : 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return lang === 'id' ? `${diffMin} mnt lalu` : `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return lang === 'id' ? `${diffHr} jam lalu` : `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return lang === 'id' ? `${diffDay} hari lalu` : `${diffDay}d ago`;
  const d = new Date(ts);
  return d.toLocaleDateString(lang === 'id' ? 'id-ID' : 'en-US', {
    day: 'numeric',
    month: 'short',
  });
}

export function CollectionsPageView({
  lang,
  user,
  games,
  library,
  initialTab = 'playlists',
  initialSelectedCollectionId = null,
  onPlayMiniGame,
  onOpenStandalonePreview,
  onOpenSharedCode,
  onOpenOfflineDrawer,
  onOpenAddToCollection,
  onOpenSso,
  onNavigateHub,
}: CollectionsPageViewProps) {
  const t = getCopy(lang);
  const offlineSnap = useOfflineCache();
  const [activeTab, setActiveTab] = useState<CollectionsTab>(initialTab);
  const [selectedId, setSelectedId] = useState<string | null>(
    initialSelectedCollectionId || library.collections[0]?.id || null
  );

  // Create playlist form state
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newTheme, setNewTheme] = useState<CollectionCoverTheme>('cobalt');
  const [newVisibility, setNewVisibility] = useState<CollectionVisibility>('private');
  const [creating, setCreating] = useState(false);

  // Edit active playlist state
  const [editingMeta, setEditingMeta] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editTheme, setEditTheme] = useState<CollectionCoverTheme>('cobalt');

  // Add game picker inside selected playlist
  const [showAddPicker, setShowAddPicker] = useState(false);
  const [pickerQuery, setPickerQuery] = useState('');

  // Drag & drop reorder state
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  // Inline confirmation & toast feedback states
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmClearHistory, setConfirmClearHistory] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [sharingFavorites, setSharingFavorites] = useState(false);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (initialSelectedCollectionId) {
      setSelectedId(initialSelectedCollectionId);
    }
  }, [initialSelectedCollectionId]);

  useEffect(() => {
    if (!selectedId && library.collections.length > 0) {
      setSelectedId(library.collections[0].id);
    } else if (
      selectedId &&
      library.collections.length > 0 &&
      !library.collections.some((c) => c.id === selectedId)
    ) {
      setSelectedId(library.collections[0].id);
    }
  }, [library.collections, selectedId]);

  const gamesBySlug = useMemo(() => {
    const map = new Map<string, GameRecord>();
    for (const g of games) {
      map.set(g.slug, g);
    }
    return map;
  }, [games]);

  const selectedCollection: GameCollectionRecord | null = useMemo(
    () => library.collections.find((c) => c.id === selectedId) || null,
    [library.collections, selectedId]
  );

  const openEditMeta = (col: GameCollectionRecord) => {
    setEditTitle(col.title);
    setEditDescription(col.description);
    setEditTheme(col.coverTheme);
    setEditingMeta(true);
  };

  const launchGame = (game: GameRecord) => {
    if (game.routingKind === 'mini' || game.standaloneApproved === false) {
      onPlayMiniGame(game);
    } else {
      onOpenStandalonePreview(game);
    }
  };

  const showTempNotice = (msg: string) => {
    setStatusNotice(msg);
    window.setTimeout(() => {
      setStatusNotice((prev) => (prev === msg ? null : prev));
    }, 4500);
  };

  const copyShareUrl = async (shareCode: string) => {
    const origin = typeof window !== 'undefined' ? window.location.origin : undefined;
    const url = buildCollectionShareUrl(shareCode, origin);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedCode(shareCode);
      showTempNotice(
        lang === 'id'
          ? `Tautan berbagi disalin: ${url}`
          : `Share link copied: ${url}`
      );
      window.setTimeout(() => {
        setCopiedCode((prev) => (prev === shareCode ? null : prev));
      }, 2400);
    } catch {
      showTempNotice(url);
    }
  };

  const handleCreatePlaylist = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setCreating(true);
    try {
      const created = await library.createCollection({
        title: newTitle.trim(),
        description: newDescription.trim(),
        coverTheme: newTheme,
        visibility: newVisibility,
        gameSlugs: [],
      });
      setSelectedId(created.id);
      setNewTitle('');
      setNewDescription('');
      setNewTheme('cobalt');
      setNewVisibility('private');
      setShowCreateForm(false);
      showTempNotice(
        lang === 'id'
          ? `Playlist "${created.title}" berhasil dibuat.`
          : `Playlist "${created.title}" created.`
      );
    } finally {
      setCreating(false);
    }
  };

  const handleSaveMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCollection || !editTitle.trim()) return;
    await library.updateCollection(selectedCollection.id, {
      title: editTitle.trim(),
      description: editDescription.trim(),
      coverTheme: editTheme,
    });
    setEditingMeta(false);
    showTempNotice(lang === 'id' ? 'Detail playlist diperbarui.' : 'Playlist details updated.');
  };

  const handleToggleVisibility = async (col: GameCollectionRecord) => {
    const nextVis: CollectionVisibility = col.visibility === 'public' ? 'private' : 'public';
    const updated = await library.updateCollection(col.id, { visibility: nextVis });
    if (updated) {
      showTempNotice(
        nextVis === 'public'
          ? lang === 'id'
            ? `Playlist "${updated.title}" kini Publik dan bisa dibagikan via /c/${updated.shareCode}.`
            : `Playlist "${updated.title}" is now Public at /c/${updated.shareCode}.`
          : lang === 'id'
          ? `Playlist "${updated.title}" diubah menjadi Pribadi (tautan publik dinonaktifkan).`
          : `Playlist "${updated.title}" is now Private (public link disabled).`
      );
    }
  };

  const handleQueueOffline = (slugs: string[], label: string) => {
    const { queuedCount, cacheableCount, skippedStandaloneCount } =
      library.queueCollectionOffline(slugs);
    if (cacheableCount === 0) {
      showTempNotice(
        lang === 'id'
          ? 'Tidak ada mini-game portal (/play/*) yang bisa diunduh offline di daftar ini.'
          : 'No cacheable portal mini-games (/play/*) found in this list.'
      );
      return;
    }
    if (queuedCount === 0) {
      showTempNotice(
        lang === 'id'
          ? `Semua ${cacheableCount} game di ${label} sudah tersimpan offline atau sedang dalam antrean.`
          : `All ${cacheableCount} games in ${label} are already cached or queued.`
      );
      return;
    }
    showTempNotice(
      lang === 'id'
        ? `${queuedCount} game dari ${label} ditambahkan ke antrean Manajer Offline${
            skippedStandaloneCount > 0
              ? ` (${skippedStandaloneCount} game standalone dilewati).`
              : '.'
          }`
        : `Queued ${queuedCount} games from ${label} for Offline Manager${
            skippedStandaloneCount > 0 ? ` (${skippedStandaloneCount} standalone skipped).` : '.'
          }`
    );
  };

  const handleShareFavorites = async () => {
    setSharingFavorites(true);
    try {
      const col = await library.publishFavoritesShareLink(lang);
      await copyShareUrl(col.shareCode);
      setSelectedId(col.id);
    } catch (err) {
      showTempNotice(
        err instanceof Error
          ? err.message
          : lang === 'id'
          ? 'Gagal membuat tautan berbagi favorit.'
          : 'Failed to publish favorites share link.'
      );
    } finally {
      setSharingFavorites(false);
    }
  };

  const favoriteGames = useMemo(
    () =>
      library.favorites
        .map((f) => ({ item: f, game: gamesBySlug.get(f.gameSlug) }))
        .filter((x): x is { item: typeof x.item; game: GameRecord } => Boolean(x.game)),
    [library.favorites, gamesBySlug]
  );

  const historyItems = useMemo(
    () =>
      library.history
        .map((entry) => ({ entry, game: gamesBySlug.get(entry.gameSlug) }))
        .filter((x): x is { entry: typeof x.entry; game: GameRecord } => Boolean(x.game)),
    [library.history, gamesBySlug]
  );

  const pickerCandidates = useMemo(() => {
    if (!showAddPicker || !selectedCollection) return [];
    const existing = new Set(selectedCollection.gameSlugs);
    const q = pickerQuery.trim().toLowerCase();
    return games
      .filter((g) => g.status === 'published' && !existing.has(g.slug))
      .filter((g) => {
        if (!q) return true;
        return `${g.title} ${g.subtitle} ${g.slug} ${g.category}`.toLowerCase().includes(q);
      })
      .slice(0, 12);
  }, [games, pickerQuery, selectedCollection, showAddPicker]);

  const existingFavoritesSnapshot = useMemo(
    () => library.collections.find((c) => c.isFavoritesSnapshot && c.visibility === 'public') || null,
    [library.collections]
  );

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6 min-w-0">
      {/* Header & Sync Context */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-slate-200 dark:border-[#232732]">
        <div className="space-y-1.5 min-w-0">
          <p className="font-mono text-xs text-blue-600 dark:text-blue-400">
            games.vz.gay/collections · {library.collections.length}{' '}
            {lang === 'id' ? 'playlist' : 'playlists'} · {favoriteGames.length}{' '}
            {lang === 'id' ? 'favorit' : 'favorites'} · {historyItems.length}{' '}
            {lang === 'id' ? 'riwayat' : 'recent'}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            {lang === 'id' ? 'Koleksi, Favorit & Riwayat Main' : 'Collections, Favorites & History'}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
            {lang === 'id'
              ? 'Susun playlist game pilihan, tandai favorit, bagikan tautan publik /c/kode, unduh satu playlist offline sekaligus, dan lanjutkan riwayat bermainmu.'
              : 'Curate game playlists, bookmark favorites, share public /c/code links, download entire playlists offline, and pick up your play history.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {user.isAuthenticated ? (
            <div className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/70 dark:bg-emerald-950/30 text-xs font-medium text-emerald-800 dark:text-emerald-300">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>
                {library.isSyncing
                  ? lang === 'id'
                    ? 'Menyinkronkan akun SSO...'
                    : 'Syncing SSO account...'
                  : lang === 'id'
                  ? `Tersinkron · ${user.name}`
                  : `Synced · ${user.name}`}
              </span>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenSso}
              className="min-h-[40px] inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#13161C] hover:border-blue-500 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span>
                {lang === 'id'
                  ? 'Mode Lokal · Masuk SSO untuk Sinkron'
                  : 'Local Mode · Sign In to Sync'}
              </span>
            </button>
          )}
        </div>
      </header>

      {/* Inline Status Notice */}
      {statusNotice && (
        <div
          role="status"
          data-testid="collections-status-notice"
          className="px-4 py-3 rounded-xl bg-blue-50 dark:bg-blue-950/35 border border-blue-200 dark:border-blue-800/70 flex flex-wrap items-center justify-between gap-3 text-xs text-blue-950 dark:text-blue-200"
        >
          <span className="font-medium">{statusNotice}</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenOfflineDrawer}
              className="inline-flex items-center gap-1 font-semibold text-blue-700 dark:text-blue-300 hover:underline cursor-pointer"
            >
              <HardDrive className="w-3.5 h-3.5" />
              <span>{lang === 'id' ? 'Lihat Manajer Offline' : 'Open Offline Manager'}</span>
            </button>
            <button
              type="button"
              onClick={() => setStatusNotice(null)}
              aria-label="Dismiss"
              className="p-1 text-blue-700 dark:text-blue-300 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Segmented Navigation Tabs */}
      <div
        role="tablist"
        aria-label={lang === 'id' ? 'Bagian koleksi' : 'Collections sections'}
        className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#141821] w-full sm:w-fit overflow-x-auto"
      >
        {(
          [
            {
              id: 'playlists' as CollectionsTab,
              label: lang === 'id' ? 'Playlist Saya' : 'My Playlists',
              count: library.collections.length,
              icon: Bookmark,
            },
            {
              id: 'favorites' as CollectionsTab,
              label: lang === 'id' ? 'Favorit' : 'Favorites',
              count: favoriteGames.length,
              icon: Heart,
            },
            {
              id: 'history' as CollectionsTab,
              label: lang === 'id' ? 'Riwayat Main' : 'Play History',
              count: historyItems.length,
              icon: History,
            },
          ]
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              data-testid={`collections-tab-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-white dark:bg-[#232938] text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
              <span className="font-mono text-[11px] opacity-75 tabular-nums">({tab.count})</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: PLAYLISTS */}
      {activeTab === 'playlists' && (
        <section className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-6 items-start">
          {/* Left Column: Playlist List & Create Button */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                {lang === 'id' ? 'Daftar Playlist' : 'Your Playlists'}
              </h2>
              <button
                type="button"
                data-testid="btn-new-playlist"
                onClick={() => setShowCreateForm((prev) => !prev)}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                <span>{lang === 'id' ? 'Buat Playlist' : 'New Playlist'}</span>
              </button>
            </div>

            {showCreateForm && (
              <form
                onSubmit={(e) => void handleCreatePlaylist(e)}
                data-testid="create-playlist-form"
                className="p-4 rounded-xl bg-white dark:bg-[#13161C] border border-blue-300 dark:border-blue-800/70 space-y-3"
              >
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {lang === 'id' ? 'Nama Playlist' : 'Playlist Name'}
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={72}
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder={lang === 'id' ? 'Misal: Teka-Teki Santai' : 'e.g. Chill Puzzles'}
                    data-testid="create-playlist-title-input"
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#181C26] border border-slate-200 dark:border-[#2A3040] text-sm text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {lang === 'id' ? 'Deskripsi Singkat (Opsional)' : 'Short Description (Optional)'}
                  </label>
                  <textarea
                    rows={2}
                    maxLength={280}
                    value={newDescription}
                    onChange={(e) => setNewDescription(e.target.value)}
                    placeholder={
                      lang === 'id'
                        ? 'Catatan singkat tentang kumpulan game ini...'
                        : 'A quick note about this collection...'
                    }
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#181C26] border border-slate-200 dark:border-[#2A3040] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-600 resize-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {lang === 'id' ? 'Warna Aksen' : 'Accent Theme'}
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {COVER_THEME_SWATCH.map((sw) => (
                      <button
                        key={sw.key}
                        type="button"
                        onClick={() => setNewTheme(sw.key)}
                        className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                          newTheme === sw.key
                            ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                            : 'border-slate-200 dark:border-[#2A3040] text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        <span className={`w-2.5 h-2.5 rounded-full ${sw.dot}`} />
                        <span>{lang === 'id' ? sw.labelId : sw.labelEn}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setNewVisibility('private')}
                    className={`flex-1 min-h-[38px] inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                      newVisibility === 'private'
                        ? 'bg-slate-900 dark:bg-blue-600 text-white border-slate-900 dark:border-blue-600'
                        : 'bg-white dark:bg-[#181C26] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-[#2A3040]'
                    }`}
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>{lang === 'id' ? 'Pribadi' : 'Private'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewVisibility('public')}
                    className={`flex-1 min-h-[38px] inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                      newVisibility === 'public'
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white dark:bg-[#181C26] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-[#2A3040]'
                    }`}
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>{lang === 'id' ? 'Publik' : 'Public'}</span>
                  </button>
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowCreateForm(false)}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#1C212D] cursor-pointer"
                  >
                    {lang === 'id' ? 'Batal' : 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    disabled={creating || !newTitle.trim()}
                    data-testid="create-playlist-submit"
                    className="min-h-[36px] px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
                  >
                    {creating
                      ? lang === 'id'
                        ? 'Menyimpan...'
                        : 'Saving...'
                      : lang === 'id'
                      ? 'Simpan Playlist'
                      : 'Save Playlist'}
                  </button>
                </div>
              </form>
            )}

            {library.collections.length === 0 ? (
              <div className="p-6 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] text-center space-y-2">
                <Bookmark className="w-6 h-6 text-slate-400 mx-auto" />
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  {lang === 'id' ? 'Belum ada playlist' : 'No playlists yet'}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {lang === 'id'
                    ? 'Buat playlist untuk mengelompokkan game favorit atau berbagi ke teman.'
                    : 'Create a playlist to organize games or share a curated list with friends.'}
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {library.collections.map((col) => {
                  const active = selectedCollection?.id === col.id;
                  const accentClass = COVER_THEME_ACCENT[col.coverTheme] || COVER_THEME_ACCENT.cobalt;
                  return (
                    <button
                      key={col.id}
                      type="button"
                      data-testid={`playlist-sidebar-item-${col.id}`}
                      onClick={() => {
                        setSelectedId(col.id);
                        setEditingMeta(false);
                        setShowAddPicker(false);
                        setConfirmDeleteId(null);
                      }}
                      className={`w-full p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-white dark:bg-[#171C26] border-blue-500 dark:border-blue-500 shadow-xs'
                          : 'bg-white dark:bg-[#13161C] border-slate-200 dark:border-[#232732] hover:border-slate-300 dark:hover:border-[#343C4F]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${accentClass}`}
                          >
                            {col.isFavoritesSnapshot ? (
                              <Heart className="w-4 h-4 fill-current" />
                            ) : (
                              <Bookmark className="w-4 h-4" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                              {col.title}
                            </div>
                            <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                              {col.gameSlugs.length} {lang === 'id' ? 'game' : 'games'} ·{' '}
                              <span className="font-sans">
                                {col.visibility === 'public'
                                  ? lang === 'id'
                                    ? 'Publik'
                                    : 'Public'
                                  : lang === 'id'
                                  ? 'Pribadi'
                                  : 'Private'}
                              </span>
                            </div>
                          </div>
                        </div>
                        {col.visibility === 'public' ? (
                          <Globe className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-1" />
                        ) : (
                          <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-1" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Column: Selected Playlist Detail Workspace */}
          <div>
            {!selectedCollection ? (
              <div className="p-10 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] text-center space-y-3">
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  {lang === 'id'
                    ? 'Pilih atau buat playlist untuk mulai menyusun game.'
                    : 'Select or create a playlist to start organizing games.'}
                </p>
                <button
                  type="button"
                  onClick={() => setShowCreateForm(true)}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{lang === 'id' ? 'Buat Playlist Pertama' : 'Create First Playlist'}</span>
                </button>
              </div>
            ) : (
              <div className="rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] overflow-hidden">
                {/* Playlist Header */}
                <div className="p-5 sm:p-6 border-b border-slate-200 dark:border-[#232732] space-y-4">
                  {editingMeta ? (
                    <form onSubmit={(e) => void handleSaveMeta(e)} className="space-y-3">
                      <input
                        type="text"
                        required
                        maxLength={72}
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#181C26] border border-slate-200 dark:border-[#2A3040] text-base font-bold text-slate-900 dark:text-white"
                      />
                      <textarea
                        rows={2}
                        maxLength={280}
                        value={editDescription}
                        onChange={(e) => setEditDescription(e.target.value)}
                        placeholder={lang === 'id' ? 'Deskripsi playlist...' : 'Playlist description...'}
                        className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-[#181C26] border border-slate-200 dark:border-[#2A3040] text-xs text-slate-900 dark:text-white resize-none"
                      />
                      <div className="flex flex-wrap items-center gap-1.5">
                        {COVER_THEME_SWATCH.map((sw) => (
                          <button
                            key={sw.key}
                            type="button"
                            onClick={() => setEditTheme(sw.key)}
                            className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                              editTheme === sw.key
                                ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                                : 'border-slate-200 dark:border-[#2A3040] text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            <span className={`w-2.5 h-2.5 rounded-full ${sw.dot}`} />
                            <span>{lang === 'id' ? sw.labelId : sw.labelEn}</span>
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="submit"
                          className="min-h-[36px] px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                        >
                          {lang === 'id' ? 'Simpan Perubahan' : 'Save Changes'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingMeta(false)}
                          className="min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
                        >
                          {lang === 'id' ? 'Batal' : 'Cancel'}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex items-center gap-2 text-xs font-mono text-slate-500 dark:text-slate-400">
                          <span className="inline-flex items-center gap-1 font-sans font-semibold text-slate-700 dark:text-slate-200">
                            {selectedCollection.visibility === 'public' ? (
                              <>
                                <Globe className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                {lang === 'id' ? 'Publik' : 'Public'}
                              </>
                            ) : (
                              <>
                                <Lock className="w-3.5 h-3.5 text-slate-400" />
                                {lang === 'id' ? 'Pribadi' : 'Private'}
                              </>
                            )}
                          </span>
                          <span>·</span>
                          <span className="tabular-nums">
                            {selectedCollection.gameSlugs.length} {lang === 'id' ? 'game' : 'games'}
                          </span>
                          {selectedCollection.cloneCount > 0 && (
                            <>
                              <span>·</span>
                              <span className="tabular-nums">
                                {selectedCollection.cloneCount} {lang === 'id' ? 'salinan' : 'clones'}
                              </span>
                            </>
                          )}
                        </div>

                        <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white break-words">
                          {selectedCollection.title}
                        </h2>
                        {selectedCollection.description && (
                          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                            {selectedCollection.description}
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => openEditMeta(selectedCollection)}
                        className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#181C26] hover:border-blue-500 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer self-start shrink-0"
                      >
                        {lang === 'id' ? 'Edit Info' : 'Edit Info'}
                      </button>
                    </div>
                  )}

                  {/* Action Toolbar: Privacy, Share, Offline Download, Add Game, Delete */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      data-testid="playlist-visibility-toggle"
                      onClick={() => void handleToggleVisibility(selectedCollection)}
                      className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                        selectedCollection.visibility === 'public'
                          ? 'border-emerald-300 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/35 text-emerald-700 dark:text-emerald-300'
                          : 'border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#181C26] text-slate-700 dark:text-slate-200 hover:border-blue-500'
                      }`}
                    >
                      {selectedCollection.visibility === 'public' ? (
                        <Globe className="w-3.5 h-3.5" />
                      ) : (
                        <Lock className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {selectedCollection.visibility === 'public'
                          ? lang === 'id'
                            ? 'Ubah ke Pribadi'
                            : 'Make Private'
                          : lang === 'id'
                          ? 'Publikasikan (/c/...)'
                          : 'Publish (/c/...)'}
                      </span>
                    </button>

                    {selectedCollection.visibility === 'public' && (
                      <>
                        <button
                          type="button"
                          data-testid="playlist-copy-share-btn"
                          onClick={() => void copyShareUrl(selectedCollection.shareCode)}
                          className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                        >
                          {copiedCode === selectedCollection.shareCode ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {copiedCode === selectedCollection.shareCode
                              ? lang === 'id'
                                ? 'Tautan Disalin!'
                                : 'Link Copied!'
                              : lang === 'id'
                              ? 'Salin Tautan /c/'
                              : 'Copy /c/ Link'}
                          </span>
                        </button>

                        <button
                          type="button"
                          data-testid="playlist-preview-share-btn"
                          onClick={() => onOpenSharedCode(selectedCollection.shareCode)}
                          className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#181C26] hover:border-blue-500 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>{lang === 'id' ? 'Lihat Halaman Publik' : 'Preview Public Page'}</span>
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      data-testid="playlist-offline-download-btn"
                      disabled={selectedCollection.gameSlugs.length === 0}
                      onClick={() =>
                        handleQueueOffline(selectedCollection.gameSlugs, `"${selectedCollection.title}"`)
                      }
                      className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#181C26] hover:border-blue-500 text-xs font-semibold text-slate-800 dark:text-slate-200 disabled:opacity-45 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                      <span>
                        {lang === 'id' ? 'Unduh Offline Playlist' : 'Download Playlist Offline'}
                      </span>
                    </button>

                    <button
                      type="button"
                      data-testid="playlist-add-game-toggle"
                      onClick={() => {
                        setShowAddPicker((prev) => !prev);
                        setPickerQuery('');
                      }}
                      className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#181C26] hover:border-blue-500 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
                    >
                      <ListPlus className="w-3.5 h-3.5" />
                      <span>{lang === 'id' ? 'Tambah Game' : 'Add Games'}</span>
                    </button>

                    <div className="sm:ml-auto">
                      {confirmDeleteId === selectedCollection.id ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            data-testid="playlist-delete-confirm"
                            onClick={() => {
                              void library.deleteCollection(selectedCollection.id);
                              setConfirmDeleteId(null);
                              showTempNotice(
                                lang === 'id' ? 'Playlist dihapus.' : 'Playlist deleted.'
                              );
                            }}
                            className="min-h-[38px] px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                          >
                            {lang === 'id' ? 'Konfirmasi Hapus' : 'Confirm Delete'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-[38px] px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
                          >
                            {lang === 'id' ? 'Batal' : 'Cancel'}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          data-testid="playlist-delete-btn"
                          onClick={() => setConfirmDeleteId(selectedCollection.id)}
                          className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2A3040] hover:border-rose-400 text-xs font-semibold text-rose-600 dark:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{lang === 'id' ? 'Hapus' : 'Delete'}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {selectedCollection.visibility === 'public' && (
                    <div className="px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-[#181C26] border border-slate-200 dark:border-[#232732] flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-mono text-blue-600 dark:text-blue-400 truncate">
                        /c/{selectedCollection.shareCode}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">
                        {lang === 'id'
                          ? 'Siapa pun dengan tautan ini bisa melihat & menyimpan salinan.'
                          : 'Anyone with this link can view & clone a copy.'}
                      </span>
                    </div>
                  )}
                </div>

                {/* Inline Add Game Picker */}
                {showAddPicker && (
                  <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-[#232732] bg-slate-50/70 dark:bg-[#101319] space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        {lang === 'id'
                          ? 'Cari game untuk ditambahkan ke playlist ini'
                          : 'Search games to add to this playlist'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowAddPicker(false)}
                        className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                      >
                        {lang === 'id' ? 'Tutup' : 'Close'}
                      </button>
                    </div>
                    <div className="relative">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="search"
                        value={pickerQuery}
                        onChange={(e) => setPickerQuery(e.target.value)}
                        placeholder={
                          lang === 'id'
                            ? 'Ketik judul atau kategori game...'
                            : 'Type a game title or genre...'
                        }
                        className="w-full pl-9 pr-3 py-2 rounded-lg bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#2A3040] text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-600"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto">
                      {pickerCandidates.map((g) => (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => void library.toggleGameInCollection(selectedCollection.id, g.slug)}
                          className="p-2.5 rounded-lg border border-slate-200 dark:border-[#232732] bg-white dark:bg-[#13161C] hover:border-blue-500 flex items-center justify-between gap-2 text-left cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                              {g.title}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {t.hub.categories[g.category]}
                            </div>
                          </div>
                          <Plus className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                        </button>
                      ))}
                      {pickerCandidates.length === 0 && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 col-span-full py-2">
                          {lang === 'id' ? 'Tidak ada game lain yang cocok.' : 'No other matching games.'}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {/* Ordered Game List inside Playlist (Drag-and-Drop + Up/Down buttons) */}
                <div className="p-5 sm:p-6">
                  {selectedCollection.gameSlugs.length === 0 ? (
                    <div className="py-10 text-center space-y-3">
                      <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                        {lang === 'id'
                          ? 'Playlist ini masih kosong.'
                          : 'This playlist has no games yet.'}
                      </p>
                      <button
                        type="button"
                        onClick={() => setShowAddPicker(true)}
                        className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>{lang === 'id' ? 'Tambahkan Game Sekarang' : 'Add Games Now'}</span>
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
                        {lang === 'id'
                          ? 'Seret baris atau gunakan tombol panah untuk mengatur ulang urutan game.'
                          : 'Drag rows or use arrow buttons to reorder games in this playlist.'}
                      </p>

                      {selectedCollection.gameSlugs.map((slug, idx) => {
                        const game = gamesBySlug.get(slug);
                        if (!game) return null;
                        const dest = resolveGameDestination(game);
                        const offStatus = offlineSnap.metaBySlug[game.slug]?.status ?? 'not_cached';
                        const isDragging = dragIndex === idx;
                        const isDragOver = dragOverIndex === idx && dragIndex !== idx;

                        return (
                          <div
                            key={slug}
                            draggable
                            onDragStart={() => setDragIndex(idx)}
                            onDragOver={(e) => {
                              e.preventDefault();
                              if (dragOverIndex !== idx) setDragOverIndex(idx);
                            }}
                            onDragLeave={() => {
                              if (dragOverIndex === idx) setDragOverIndex(null);
                            }}
                            onDrop={(e) => {
                              e.preventDefault();
                              if (dragIndex !== null && dragIndex !== idx) {
                                void library.reorderCollection(selectedCollection.id, dragIndex, idx);
                              }
                              setDragIndex(null);
                              setDragOverIndex(null);
                            }}
                            onDragEnd={() => {
                              setDragIndex(null);
                              setDragOverIndex(null);
                            }}
                            data-testid={`playlist-game-row-${slug}`}
                            className={`p-3 rounded-xl border flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 transition-colors ${
                              isDragOver
                                ? 'border-blue-500 bg-blue-50/60 dark:bg-blue-950/30'
                                : isDragging
                                ? 'opacity-50 border-slate-300 dark:border-[#343C4F] bg-slate-50 dark:bg-[#171B24]'
                                : 'border-slate-200 dark:border-[#232732] bg-slate-50/50 dark:bg-[#171B24]/60'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              <span
                                className="text-slate-400 cursor-grab active:cursor-grabbing shrink-0 hidden sm:inline-flex"
                                aria-hidden="true"
                              >
                                <GripVertical className="w-4 h-4" />
                              </span>
                              <span className="w-6 text-center font-mono text-xs font-semibold text-slate-400 tabular-nums shrink-0">
                                {idx + 1}
                              </span>
                              <div
                                className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${
                                  COVER_THEME_ACCENT[game.coverTheme] || COVER_THEME_ACCENT.cobalt
                                }`}
                              >
                                <GameIcon name={game.iconName} className="w-4 h-4" />
                              </div>
                              <div className="min-w-0">
                                <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                                  {game.title}
                                </div>
                                <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                  {t.hub.categories[game.category]} ·{' '}
                                  <span className="font-mono text-[11px]">{dest.displayHost}</span>
                                  {offStatus === 'cached'
                                    ? lang === 'id'
                                      ? ' · Siap Offline'
                                      : ' · Cached Offline'
                                    : ''}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() =>
                                  void library.moveGameInCollection(selectedCollection.id, slug, 'up')
                                }
                                aria-label={lang === 'id' ? 'Geser ke atas' : 'Move up'}
                                data-testid={`playlist-move-up-${slug}`}
                                className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#13161C] text-slate-600 dark:text-slate-300 hover:border-blue-500 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === selectedCollection.gameSlugs.length - 1}
                                onClick={() =>
                                  void library.moveGameInCollection(selectedCollection.id, slug, 'down')
                                }
                                aria-label={lang === 'id' ? 'Geser ke bawah' : 'Move down'}
                                data-testid={`playlist-move-down-${slug}`}
                                className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#13161C] text-slate-600 dark:text-slate-300 hover:border-blue-500 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => launchGame(game)}
                                className="min-h-[36px] inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                              >
                                <Play className="w-3.5 h-3.5" />
                                <span>{lang === 'id' ? 'Main' : 'Play'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  void library.toggleGameInCollection(selectedCollection.id, slug)
                                }
                                aria-label={lang === 'id' ? 'Hapus dari playlist' : 'Remove from playlist'}
                                className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#13161C] text-slate-500 hover:text-rose-600 hover:border-rose-400 cursor-pointer"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* TAB 2: FAVORITES */}
      {activeTab === 'favorites' && (
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {lang === 'id' ? 'Game Favorit Saya' : 'My Favorite Games'} ({favoriteGames.length})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'id'
                  ? 'Bagikan daftar favoritmu sebagai tautan publik /c/kode atau unduh semuanya untuk dimainkan offline.'
                  : 'Share your favorites as a public /c/code link or queue them all for offline play.'}
              </p>
            </div>

            {favoriteGames.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={sharingFavorites}
                  data-testid="favorites-share-btn"
                  onClick={() => void handleShareFavorites()}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>
                    {sharingFavorites
                      ? lang === 'id'
                        ? 'Menyiapkan Tautan...'
                        : 'Publishing Link...'
                      : lang === 'id'
                      ? 'Bagikan Daftar Favorit'
                      : 'Share Favorites List'}
                  </span>
                </button>

                {existingFavoritesSnapshot && (
                  <button
                    type="button"
                    onClick={() => onOpenSharedCode(existingFavoritesSnapshot.shareCode)}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#13161C] hover:border-blue-500 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span className="font-mono">/c/{existingFavoritesSnapshot.shareCode}</span>
                  </button>
                )}

                <button
                  type="button"
                  data-testid="favorites-offline-all-btn"
                  onClick={() =>
                    handleQueueOffline(
                      favoriteGames.map((x) => x.game.slug),
                      lang === 'id' ? 'Daftar Favorit' : 'Favorites'
                    )
                  }
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#13161C] hover:border-blue-500 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  <span>{lang === 'id' ? 'Unduh Semua Offline' : 'Download All Offline'}</span>
                </button>
              </div>
            )}
          </div>

          {favoriteGames.length === 0 ? (
            <div className="p-10 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] text-center space-y-3">
              <Heart className="w-7 h-7 text-slate-400 mx-auto" />
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                {lang === 'id' ? 'Belum ada game favorit' : 'No favorite games yet'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                {lang === 'id'
                  ? 'Klik ikon hati pada kartu game di halaman utama atau saat bermain untuk menyimpannya di sini.'
                  : 'Tap the heart icon on any game card or inside the game arena to bookmark it here.'}
              </p>
              <button
                type="button"
                onClick={onNavigateHub}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
              >
                {lang === 'id' ? 'Jelajah Katalog Game' : 'Browse Game Catalog'}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {favoriteGames.map(({ item, game }) => {
                const dest = resolveGameDestination(game);
                const offStatus = offlineSnap.metaBySlug[game.slug]?.status ?? 'not_cached';
                return (
                  <article
                    key={game.slug}
                    className="p-4 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div
                          className={`w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 ${
                            COVER_THEME_ACCENT[game.coverTheme] || COVER_THEME_ACCENT.cobalt
                          }`}
                        >
                          <GameIcon name={game.iconName} className="w-5 h-5" />
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onOpenAddToCollection(game)}
                            title={lang === 'id' ? 'Tambahkan ke playlist' : 'Add to playlist'}
                            className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-[#2A3040] text-slate-600 dark:text-slate-300 hover:border-blue-500 hover:text-blue-600 cursor-pointer"
                          >
                            <ListPlus className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => library.toggleFavorite(game.slug)}
                            aria-label={lang === 'id' ? 'Hapus dari favorit' : 'Remove favorite'}
                            className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 cursor-pointer"
                          >
                            <Heart className="w-4 h-4 fill-current" />
                          </button>
                        </div>
                      </div>

                      <h3 className="mt-3 font-display text-base font-bold text-slate-900 dark:text-white">
                        {game.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                        {t.hub.categories[game.category]} · {dest.displayHost}
                      </p>
                      <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                        {game.subtitle || game.description}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-100 dark:border-[#1E232F] flex items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        {offStatus === 'cached'
                          ? lang === 'id'
                            ? 'Siap Offline'
                            : 'Cached Offline'
                          : isCacheablePortalGame(game)
                          ? formatRelativePlayTime(item.addedAt, lang)
                          : 'Standalone'}
                      </span>
                      <button
                        type="button"
                        onClick={() => launchGame(game)}
                        className="min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>{lang === 'id' ? 'Mainkan' : 'Play'}</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: PLAY HISTORY / RECENT PLAY */}
      {activeTab === 'history' && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {lang === 'id' ? 'Riwayat Bermain' : 'Play History'} ({historyItems.length})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'id'
                  ? 'Game yang terakhir kamu mainkan beserta jumlah sesi dan skor terakhir.'
                  : 'Games you played recently along with session count and latest score.'}
              </p>
            </div>

            {historyItems.length > 0 && (
              <div>
                {confirmClearHistory ? (
                  <div className="inline-flex items-center gap-2">
                    <span className="text-xs font-medium text-rose-600 dark:text-rose-400">
                      {lang === 'id' ? 'Hapus semua riwayat?' : 'Clear all history?'}
                    </span>
                    <button
                      type="button"
                      data-testid="history-clear-all-confirm"
                      onClick={() => {
                        library.clearAllHistory();
                        setConfirmClearHistory(false);
                        showTempNotice(
                          lang === 'id' ? 'Semua riwayat main telah dibersihkan.' : 'Play history cleared.'
                        );
                      }}
                      className="min-h-[38px] px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      {lang === 'id' ? 'Ya, Bersihkan' : 'Yes, Clear All'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearHistory(false)}
                      className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
                    >
                      {lang === 'id' ? 'Batal' : 'Cancel'}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    data-testid="history-clear-all-btn"
                    onClick={() => setConfirmClearHistory(true)}
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#13161C] hover:border-rose-400 text-xs font-semibold text-rose-600 dark:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{lang === 'id' ? 'Bersihkan Semua Riwayat' : 'Clear All History'}</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {historyItems.length === 0 ? (
            <div className="p-10 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] text-center space-y-3">
              <Clock className="w-7 h-7 text-slate-400 mx-auto" />
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                {lang === 'id' ? 'Riwayat bermain masih kosong' : 'No play history yet'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                {lang === 'id'
                  ? 'Setiap game yang kamu jalankan di VZ Games akan otomatis tercatat di sini untuk akses cepat.'
                  : 'Every game you launch on VZ Games will automatically appear here for quick resuming.'}
              </p>
              <button
                type="button"
                onClick={onNavigateHub}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
              >
                {lang === 'id' ? 'Mulai Bermain' : 'Explore Games'}
              </button>
            </div>
          ) : (
            <div className="rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] divide-y divide-slate-100 dark:divide-[#1E232F]">
              {historyItems.map(({ entry, game }) => {
                const fav = library.isFavorite(game.slug);
                return (
                  <div
                    key={entry.gameSlug}
                    data-testid={`history-row-${entry.gameSlug}`}
                    className="p-4 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div
                        className={`w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 ${
                          COVER_THEME_ACCENT[game.coverTheme] || COVER_THEME_ACCENT.cobalt
                        }`}
                      >
                        <GameIcon name={game.iconName} className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                          {game.title}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                          <span>{formatRelativePlayTime(entry.lastPlayedAt, lang)}</span>
                          <span>·</span>
                          <span className="font-mono tabular-nums">
                            {entry.playCount}× {lang === 'id' ? 'dimainkan' : 'played'}
                          </span>
                          {entry.lastScore !== undefined && (
                            <>
                              <span>·</span>
                              <span className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                                {lang === 'id' ? 'Skor terakhir' : 'Last score'}:{' '}
                                {entry.lastScore.toLocaleString(lang === 'id' ? 'id-ID' : 'en-US')}
                                {entry.lastMetricLabel ? ` (${entry.lastMetricLabel})` : ''}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 ml-auto">
                      <button
                        type="button"
                        onClick={() => library.toggleFavorite(game.slug)}
                        aria-label={lang === 'id' ? 'Favoritkan game' : 'Toggle favorite'}
                        className={`min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg border cursor-pointer ${
                          fav
                            ? 'border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400'
                            : 'border-slate-200 dark:border-[#2A3040] text-slate-500 hover:text-rose-600'
                        }`}
                      >
                        <Heart className={`w-4 h-4 ${fav ? 'fill-current' : ''}`} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenAddToCollection(game)}
                        aria-label={lang === 'id' ? 'Tambah ke playlist' : 'Add to playlist'}
                        className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-[#2A3040] text-slate-600 dark:text-slate-300 hover:border-blue-500 cursor-pointer"
                      >
                        <ListPlus className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => launchGame(game)}
                        className="min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>{lang === 'id' ? 'Main Lagi' : 'Play Again'}</span>
                      </button>
                      <button
                        type="button"
                        data-testid={`history-remove-${entry.gameSlug}`}
                        onClick={() => library.removeHistoryItem(entry.gameSlug)}
                        aria-label={lang === 'id' ? 'Hapus dari riwayat' : 'Remove from history'}
                        className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-[#2A3040] text-slate-500 hover:text-rose-600 hover:border-rose-400 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
