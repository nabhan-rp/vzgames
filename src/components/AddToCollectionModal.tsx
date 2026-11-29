import { useEffect, useState } from 'react';
import { Check, FolderPlus, Globe, Heart, Lock, Plus, X } from 'lucide-react';
import type {
  CollectionVisibility,
  GameCollectionRecord,
  GameRecord,
  Language,
} from '../types/games';
import type { CreateCollectionInput } from '../hooks/useUserLibrary';

interface AddToCollectionModalProps {
  game: GameRecord | null;
  lang: Language;
  collections: GameCollectionRecord[];
  isFavorite: boolean;
  onToggleFavorite: (gameSlug: string) => void;
  onToggleGameInCollection: (collectionId: string, gameSlug: string) => Promise<boolean>;
  onCreateCollection: (input: CreateCollectionInput) => Promise<GameCollectionRecord>;
  onOpenCollectionsPage: () => void;
  onClose: () => void;
}

export function AddToCollectionModal({
  game,
  lang,
  collections,
  isFavorite,
  onToggleFavorite,
  onToggleGameInCollection,
  onCreateCollection,
  onOpenCollectionsPage,
  onClose,
}: AddToCollectionModalProps) {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newVisibility, setNewVisibility] = useState<CollectionVisibility>('private');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!game) return;
    setShowCreateForm(collections.length === 0);
    setNewTitle('');
    setNewVisibility('private');
    setErrorMsg(null);
  }, [game, collections.length]);

  useEffect(() => {
    if (!game) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [game, onClose]);

  if (!game) return null;

  const handleToggle = async (colId: string) => {
    setBusyId(colId);
    setErrorMsg(null);
    try {
      await onToggleGameInCollection(colId, game.slug);
    } catch {
      setErrorMsg(
        lang === 'id' ? 'Gagal memperbarui playlist.' : 'Failed to update playlist.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed) {
      setErrorMsg(
        lang === 'id' ? 'Masukkan nama playlist terlebih dahulu.' : 'Please enter a playlist name.'
      );
      return;
    }
    setCreating(true);
    setErrorMsg(null);
    try {
      await onCreateCollection({
        title: trimmed,
        visibility: newVisibility,
        coverTheme: game.coverTheme,
        gameSlugs: [game.slug],
      });
      setNewTitle('');
      setShowCreateForm(false);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : lang === 'id'
          ? 'Gagal membuat playlist.'
          : 'Failed to create playlist.'
      );
    } finally {
      setCreating(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-to-collection-title"
      data-testid="add-to-collection-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#232732] shadow-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-[#232732] flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="add-to-collection-title"
              className="font-display text-base font-bold text-slate-900 dark:text-white"
            >
              {lang === 'id' ? 'Simpan ke Koleksi' : 'Save to Collection'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
              {game.title}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === 'id' ? 'Tutup dialog' : 'Close dialog'}
            className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#1C212D] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto">
          {/* Quick Favorite Row */}
          <button
            type="button"
            onClick={() => onToggleFavorite(game.slug)}
            data-testid="modal-toggle-favorite"
            className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
              isFavorite
                ? 'border-rose-300 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/30 text-rose-800 dark:text-rose-200'
                : 'border-slate-200 dark:border-[#262C3B] bg-slate-50 dark:bg-[#181C26] text-slate-800 dark:text-slate-200 hover:border-rose-400'
            }`}
          >
            <span className="inline-flex items-center gap-2.5 text-sm font-semibold">
              <Heart className={`w-4 h-4 shrink-0 ${isFavorite ? 'fill-current text-rose-600 dark:text-rose-400' : ''}`} />
              <span>
                {isFavorite
                  ? lang === 'id'
                    ? 'Tersimpan di Favorit'
                    : 'Saved in Favorites'
                  : lang === 'id'
                  ? 'Tambahkan ke Favorit'
                  : 'Add to Favorites'}
              </span>
            </span>
            {isFavorite && <Check className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />}
          </button>

          {/* Playlist Checklist */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {lang === 'id' ? 'Playlist Anda' : 'Your Playlists'} ({collections.length})
              </span>
              {!showCreateForm && (
                <button
                  type="button"
                  onClick={() => setShowCreateForm(true)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{lang === 'id' ? 'Playlist Baru' : 'New Playlist'}</span>
                </button>
              )}
            </div>

            {collections.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-2">
                {lang === 'id'
                  ? 'Belum ada playlist. Buat playlist pertamamu di bawah ini.'
                  : 'No playlists yet. Create your first playlist below.'}
              </p>
            ) : (
              <div className="space-y-1.5">
                {collections.map((col) => {
                  const checked = col.gameSlugs.includes(game.slug);
                  const isBusy = busyId === col.id;
                  return (
                    <button
                      key={col.id}
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleToggle(col.id)}
                      data-testid={`modal-playlist-item-${col.id}`}
                      className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-3 text-left transition-colors cursor-pointer disabled:opacity-60 ${
                        checked
                          ? 'border-blue-300 dark:border-blue-800/80 bg-blue-50/70 dark:bg-blue-950/30'
                          : 'border-slate-200 dark:border-[#232732] bg-white dark:bg-[#171B24] hover:border-blue-400'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {col.title}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                          <span>
                            {col.gameSlugs.length} {lang === 'id' ? 'game' : 'games'}
                          </span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1 font-sans">
                            {col.visibility === 'public' ? (
                              <>
                                <Globe className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                                {lang === 'id' ? 'Publik' : 'Public'}
                              </>
                            ) : (
                              <>
                                <Lock className="w-3 h-3" />
                                {lang === 'id' ? 'Pribadi' : 'Private'}
                              </>
                            )}
                          </span>
                        </div>
                      </div>

                      <span
                        className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                          checked
                            ? 'bg-blue-600 border-blue-600 text-white'
                            : 'border-slate-300 dark:border-[#343C4F] bg-white dark:bg-[#13161C]'
                        }`}
                      >
                        {checked && <Check className="w-3.5 h-3.5" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Inline Create New Playlist Form */}
          {showCreateForm && (
            <form
              onSubmit={(e) => void handleCreate(e)}
              className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#171B24] border border-slate-200 dark:border-[#262C3B] space-y-3"
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
                <FolderPlus className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>{lang === 'id' ? 'Buat Playlist Baru' : 'Create New Playlist'}</span>
              </div>

              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                maxLength={72}
                placeholder={
                  lang === 'id'
                    ? 'Contoh: Arcade Santai Malam'
                    : 'e.g. Late Night Arcade'
                }
                data-testid="modal-new-playlist-title"
                className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#13161C] border border-slate-200 dark:border-[#2A3040] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
              />

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setNewVisibility('private')}
                  className={`flex-1 min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                    newVisibility === 'private'
                      ? 'bg-slate-900 dark:bg-blue-600 text-white border-slate-900 dark:border-blue-600'
                      : 'bg-white dark:bg-[#13161C] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-[#2A3040]'
                  }`}
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>{lang === 'id' ? 'Pribadi' : 'Private'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setNewVisibility('public')}
                  className={`flex-1 min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                    newVisibility === 'public'
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white dark:bg-[#13161C] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-[#2A3040]'
                  }`}
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>{lang === 'id' ? 'Publik (/c/...)' : 'Public (/c/...)'}</span>
                </button>
              </div>

              <div className="flex items-center justify-end gap-2">
                {collections.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setShowCreateForm(false)}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-[#232938] cursor-pointer"
                  >
                    {lang === 'id' ? 'Batal' : 'Cancel'}
                  </button>
                )}
                <button
                  type="submit"
                  disabled={creating || !newTitle.trim()}
                  data-testid="modal-create-playlist-submit"
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>
                    {creating
                      ? lang === 'id'
                        ? 'Menyimpan...'
                        : 'Saving...'
                      : lang === 'id'
                      ? 'Buat & Tambahkan'
                      : 'Create & Add'}
                  </span>
                </button>
              </div>
            </form>
          )}

          {errorMsg && (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{errorMsg}</p>
          )}
        </div>

        <div className="px-5 py-3 border-t border-slate-200 dark:border-[#232732] bg-slate-50/70 dark:bg-[#101319] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenCollectionsPage();
            }}
            className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
          >
            {lang === 'id' ? 'Kelola Semua Koleksi →' : 'Manage All Collections →'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] px-4 py-1.5 rounded-lg bg-slate-900 dark:bg-[#232938] text-white text-xs font-semibold cursor-pointer"
          >
            {lang === 'id' ? 'Selesai' : 'Done'}
          </button>
        </div>
      </div>
    </div>
  );
}
