import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Check,
  Copy,
  Download,
  Globe,
  HardDrive,
  Heart,
  ListPlus,
  Loader2,
  Lock,
  Play,
  Share2,
} from 'lucide-react';
import { getCopy } from '../data/i18n';
import type { UserLibraryController } from '../hooks/useUserLibrary';
import { useOfflineCache } from '../hooks/useOfflineCache';
import type { GameCollectionRecord, GameRecord, Language } from '../types/games';
import { resolveGameDestination } from '../utils/routingEngine';
import { buildCollectionShareUrl, normalizeGameCollectionRecord } from '../utils/userLibraryPolicy';
import { GameIcon } from './GameIcon';

interface SharedCollectionViewProps {
  shareCode: string;
  lang: Language;
  games: GameRecord[];
  library: UserLibraryController;
  onPlayMiniGame: (game: GameRecord) => void;
  onOpenStandalonePreview: (game: GameRecord) => void;
  onOpenAddToCollection: (game: GameRecord) => void;
  onOpenMyCollection: (collectionId: string) => void;
  onOpenOfflineDrawer: () => void;
  onBackToPortal: () => void;
}

const COVER_THEME_ACCENT: Record<GameRecord['coverTheme'], string> = {
  cobalt: 'bg-blue-50 dark:bg-blue-950/35 text-blue-700 dark:text-blue-300 border-blue-200/70 dark:border-blue-900/60',
  emerald: 'bg-emerald-50 dark:bg-emerald-950/35 text-emerald-700 dark:text-emerald-300 border-emerald-200/70 dark:border-emerald-900/60',
  amber: 'bg-amber-50 dark:bg-amber-950/35 text-amber-800 dark:text-amber-300 border-amber-200/70 dark:border-amber-900/60',
  rose: 'bg-rose-50 dark:bg-rose-950/35 text-rose-700 dark:text-rose-300 border-rose-200/70 dark:border-rose-900/60',
  teal: 'bg-teal-50 dark:bg-teal-950/35 text-teal-700 dark:text-teal-300 border-teal-200/70 dark:border-teal-900/60',
  slate: 'bg-slate-100 dark:bg-[#1B202C] text-slate-700 dark:text-slate-200 border-slate-200 dark:border-[#2A3040]',
};

export function SharedCollectionView({
  shareCode,
  lang,
  games,
  library,
  onPlayMiniGame,
  onOpenStandalonePreview,
  onOpenAddToCollection,
  onOpenMyCollection,
  onOpenOfflineDrawer,
  onBackToPortal,
}: SharedCollectionViewProps) {
  const t = getCopy(lang);
  const offlineSnap = useOfflineCache();
  const [collection, setCollection] = useState<GameCollectionRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFoundReason, setNotFoundReason] = useState<string | null>(null);
  const [cloning, setCloning] = useState(false);
  const [clonedCollection, setClonedCollection] = useState<GameCollectionRecord | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setNotFoundReason(null);
    setClonedCollection(null);

    (async () => {
      try {
        const res = await fetch(`/api/collections/share/${encodeURIComponent(shareCode)}`);
        if (cancelled) return;
        if (res.ok) {
          const data = (await res.json().catch(() => ({}))) as {
            collection?: GameCollectionRecord;
          };
          const norm = data.collection ? normalizeGameCollectionRecord(data.collection) : null;
          if (norm) {
            setCollection(norm);
            setLoading(false);
            return;
          }
        }
        // Fallback: check if user owns this exact public collection locally (e.g., offline preview)
        const localMatch = library.collections.find(
          (c) => c.shareCode === shareCode && c.visibility === 'public'
        );
        if (localMatch) {
          setCollection(localMatch);
        } else {
          setCollection(null);
          setNotFoundReason(
            lang === 'id'
              ? 'Koleksi tidak ditemukan atau sedang disetel sebagai Pribadi oleh pemiliknya.'
              : 'This collection could not be found or is currently set to Private by its owner.'
          );
        }
      } catch {
        const localMatch = library.collections.find(
          (c) => c.shareCode === shareCode && c.visibility === 'public'
        );
        if (!cancelled) {
          if (localMatch) {
            setCollection(localMatch);
          } else {
            setCollection(null);
            setNotFoundReason(
              lang === 'id'
                ? 'Gagal memuat koleksi. Periksa koneksi internet atau kode tautan.'
                : 'Could not load collection. Please check your connection or share code.'
            );
          }
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [shareCode, lang, library.collections]);

  const gamesBySlug = useMemo(() => {
    const map = new Map<string, GameRecord>();
    for (const g of games) {
      map.set(g.slug, g);
    }
    return map;
  }, [games]);

  const resolvedGames = useMemo(() => {
    if (!collection) return [];
    return collection.gameSlugs
      .map((slug) => gamesBySlug.get(slug))
      .filter((g): g is GameRecord => Boolean(g));
  }, [collection, gamesBySlug]);

  const launchGame = (game: GameRecord) => {
    if (game.routingKind === 'mini' || game.standaloneApproved === false) {
      onPlayMiniGame(game);
    } else {
      onOpenStandalonePreview(game);
    }
  };

  const handleClone = async () => {
    if (!collection) return;
    setCloning(true);
    setNotice(null);
    try {
      const cloned = await library.cloneSharedCollection(collection.shareCode);
      setClonedCollection(cloned);
      setCollection((prev) => (prev ? { ...prev, cloneCount: prev.cloneCount + 1 } : prev));
      setNotice(
        lang === 'id'
          ? `Salinan "${cloned.title}" tersimpan di Koleksi Saya!`
          : `Saved a copy "${cloned.title}" to My Collections!`
      );
    } catch (err) {
      setNotice(
        err instanceof Error
          ? err.message
          : lang === 'id'
          ? 'Gagal menyimpan salinan koleksi.'
          : 'Failed to clone this collection.'
      );
    } finally {
      setCloning(false);
    }
  };

  const handleCopyLink = async () => {
    const origin = typeof window !== 'undefined' ? window.location.origin : undefined;
    const url = buildCollectionShareUrl(shareCode, origin);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      setNotice(url);
    }
  };

  const handleOfflineAll = () => {
    if (!collection) return;
    const { queuedCount, cacheableCount } = library.queueCollectionOffline(collection.gameSlugs);
    if (cacheableCount === 0) {
      setNotice(
        lang === 'id'
          ? 'Tidak ada mini-game portal yang dapat diunduh offline di playlist ini.'
          : 'No cacheable portal mini-games in this playlist.'
      );
      return;
    }
    setNotice(
      queuedCount > 0
        ? lang === 'id'
          ? `${queuedCount} game ditambahkan ke antrean Manajer Offline.`
          : `Queued ${queuedCount} games into Offline Manager.`
        : lang === 'id'
        ? `Semua ${cacheableCount} game sudah tersimpan offline atau sedang diunduh.`
        : `All ${cacheableCount} games are already cached or queued.`
    );
  };

  if (loading) {
    return (
      <div className="max-w-[1000px] mx-auto px-4 sm:px-6 py-20 text-center space-y-3">
        <Loader2 className="w-6 h-6 text-blue-600 dark:text-blue-400 animate-spin mx-auto" />
        <p className="text-sm text-slate-600 dark:text-slate-300">
          {lang === 'id' ? `Memuat koleksi /c/${shareCode}...` : `Loading collection /c/${shareCode}...`}
        </p>
      </div>
    );
  }

  if (!collection) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-[#171B24] border border-slate-200 dark:border-[#232732] flex items-center justify-center mx-auto text-slate-500">
          <Lock className="w-5 h-5" />
        </div>
        <p className="font-mono text-xs text-blue-600 dark:text-blue-400">/c/{shareCode}</p>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          {lang === 'id' ? 'Koleksi Tidak Tersedia' : 'Collection Unavailable'}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">{notFoundReason}</p>
        <button
          type="button"
          onClick={onBackToPortal}
          className="min-h-[42px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{lang === 'id' ? 'Kembali ke Beranda' : 'Back to Home'}</span>
        </button>
      </div>
    );
  }

  const accentClass = COVER_THEME_ACCENT[collection.coverTheme] || COVER_THEME_ACCENT.cobalt;

  return (
    <div
      data-testid="shared-collection-view"
      className="max-w-[1100px] mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6 min-w-0"
    >
      <button
        type="button"
        onClick={onBackToPortal}
        className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#13161C] text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-500 cursor-pointer"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>{lang === 'id' ? 'Kembali ke Jelajah Game' : 'Back to Explore'}</span>
      </button>

      {/* Public Collection Hero Card */}
      <section className="p-6 sm:p-7 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] space-y-5">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="flex items-start gap-4 min-w-0">
            <div
              className={`w-12 h-12 rounded-xl border flex items-center justify-center shrink-0 ${accentClass}`}
            >
              {collection.isFavoritesSnapshot ? (
                <Heart className="w-6 h-6 fill-current" />
              ) : (
                <Bookmark className="w-6 h-6" />
              )}
            </div>
            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                  <Globe className="w-3.5 h-3.5" />
                  {lang === 'id' ? 'Koleksi Publik' : 'Public Collection'}
                </span>
                <span>·</span>
                <span>
                  {lang === 'id' ? 'Kurator:' : 'Curated by'}{' '}
                  <strong className="font-semibold text-slate-800 dark:text-slate-200">
                    {collection.ownerName}
                  </strong>
                </span>
                <span>·</span>
                <span className="font-mono tabular-nums">
                  {resolvedGames.length} {lang === 'id' ? 'game' : 'games'}
                </span>
                <span>·</span>
                <span className="font-mono tabular-nums">
                  {collection.cloneCount} {lang === 'id' ? 'salinan' : 'clones'}
                </span>
              </div>

              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                {collection.title}
              </h1>
              {collection.description && (
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                  {collection.description}
                </p>
              )}
            </div>
          </div>

          <span className="font-mono text-xs text-blue-600 dark:text-blue-400 shrink-0">
            /c/{collection.shareCode}
          </span>
        </div>

        {/* Primary Actions: Clone, Offline All, Copy Link */}
        <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-100 dark:border-[#1E232F]">
          {clonedCollection ? (
            <button
              type="button"
              data-testid="shared-open-cloned-btn"
              onClick={() => onOpenMyCollection(clonedCollection.id)}
              className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>{lang === 'id' ? 'Tersimpan · Buka di Koleksi Saya' : 'Saved · Open in My Collections'}</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={cloning}
              data-testid="shared-clone-btn"
              onClick={() => void handleClone()}
              className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              {cloning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Copy className="w-4 h-4" />}
              <span>
                {cloning
                  ? lang === 'id'
                    ? 'Menyimpan Salinan...'
                    : 'Saving Copy...'
                  : lang === 'id'
                  ? 'Simpan Salinan ke Koleksi Saya'
                  : 'Save Copy to My Collections'}
              </span>
            </button>
          )}

          <button
            type="button"
            disabled={resolvedGames.length === 0}
            data-testid="shared-offline-all-btn"
            onClick={handleOfflineAll}
            className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#181C26] hover:border-blue-500 text-xs font-semibold text-slate-800 dark:text-slate-200 disabled:opacity-45 cursor-pointer"
          >
            <Download className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span>{lang === 'id' ? 'Unduh Offline Semua' : 'Download All Offline'}</span>
          </button>

          <button
            type="button"
            data-testid="shared-copy-link-btn"
            onClick={() => void handleCopyLink()}
            className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-[#2A3040] bg-white dark:bg-[#181C26] hover:border-blue-500 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
          >
            {copiedLink ? (
              <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <Share2 className="w-4 h-4" />
            )}
            <span>
              {copiedLink
                ? lang === 'id'
                  ? 'Tautan Disalin'
                  : 'Link Copied'
                : lang === 'id'
                ? 'Salin Tautan'
                : 'Copy Link'}
            </span>
          </button>
        </div>

        {notice && (
          <div className="px-4 py-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/35 border border-blue-200 dark:border-blue-800/70 flex flex-wrap items-center justify-between gap-2 text-xs text-blue-950 dark:text-blue-200">
            <span className="font-medium">{notice}</span>
            <button
              type="button"
              onClick={onOpenOfflineDrawer}
              className="inline-flex items-center gap-1 font-semibold text-blue-700 dark:text-blue-300 hover:underline cursor-pointer"
            >
              <HardDrive className="w-3.5 h-3.5" />
              <span>{lang === 'id' ? 'Manajer Offline' : 'Offline Manager'}</span>
            </button>
          </div>
        )}
      </section>

      {/* Ordered Playable Games List */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          {lang === 'id' ? 'Daftar Game dalam Koleksi' : 'Games in This Collection'} (
          {resolvedGames.length})
        </h2>

        {resolvedGames.length === 0 ? (
          <div className="p-8 rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] text-center text-sm text-slate-500 dark:text-slate-400">
            {lang === 'id'
              ? 'Belum ada game yang terdaftar pada koleksi ini.'
              : 'There are currently no games in this collection.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {resolvedGames.map((game, index) => {
              const dest = resolveGameDestination(game);
              const fav = library.isFavorite(game.slug);
              const offStatus = offlineSnap.metaBySlug[game.slug]?.status ?? 'not_cached';
              return (
                <article
                  key={game.slug}
                  className="p-4 rounded-xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="font-mono text-xs font-semibold text-slate-400 tabular-nums pt-1 w-5 shrink-0">
                        {index + 1}.
                      </span>
                      <div
                        className={`w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 ${
                          COVER_THEME_ACCENT[game.coverTheme] || COVER_THEME_ACCENT.cobalt
                        }`}
                      >
                        <GameIcon name={game.iconName} className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-display text-base font-bold text-slate-900 dark:text-white truncate">
                          {game.title}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {t.hub.categories[game.category]} · {dest.displayHost}
                          {offStatus === 'cached'
                            ? lang === 'id'
                              ? ' · Offline'
                              : ' · Offline'
                            : ''}
                        </p>
                        <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                          {game.subtitle || game.description}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-[#1E232F] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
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
                        aria-label={lang === 'id' ? 'Simpan ke playlist' : 'Add to playlist'}
                        className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-[#2A3040] text-slate-600 dark:text-slate-300 hover:border-blue-500 cursor-pointer"
                      >
                        <ListPlus className="w-4 h-4" />
                      </button>
                    </div>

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
    </div>
  );
}
