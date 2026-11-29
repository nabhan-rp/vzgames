import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AuthUser,
  CollectionCoverTheme,
  CollectionVisibility,
  FavoriteItem,
  GameCollectionRecord,
  GameRecord,
  Language,
  PlayHistoryEntry,
  UserLibrarySnapshot,
} from '../types/games';
import { deriveAccountPartitionKey } from '../utils/leaderboardReconciler';
import { isCacheablePortalGame } from '../utils/offlineCachePolicy';
import { offlineCacheService } from '../utils/offlineCacheService';
import { normalizeSlug } from '../utils/routingEngine';
import {
  MAX_COLLECTIONS_PER_USER,
  MAX_FAVORITES,
  MAX_HISTORY_ITEMS,
  generateCollectionId,
  generateShareCode,
  mergeCollectionLists,
  mergeFavoriteLists,
  mergePlayHistoryLists,
  moveCollectionSlug,
  normalizeFavoriteItem,
  normalizeGameCollectionRecord,
  normalizePlayHistoryEntry,
  reorderCollectionSlugs,
  sanitizeCollectionDescription,
  sanitizeCollectionTitle,
  sanitizeCoverTheme,
  sanitizeGameSlugsList,
  sanitizeVisibility,
} from '../utils/userLibraryPolicy';

const STORAGE_PREFIX = 'vz_games_library_v1_';
const GUEST_STORAGE_KEY = `${STORAGE_PREFIX}guest`;

function createEmptySnapshot(): UserLibrarySnapshot {
  return {
    favorites: [],
    history: [],
    collections: [],
    updatedAt: new Date().toISOString(),
  };
}

function readSnapshotFromStorage(key: string): UserLibrarySnapshot {
  if (typeof window === 'undefined') return createEmptySnapshot();
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return createEmptySnapshot();
    const parsed = JSON.parse(raw) as Partial<UserLibrarySnapshot> | null;
    if (!parsed || typeof parsed !== 'object') return createEmptySnapshot();
    const favorites = Array.isArray(parsed.favorites)
      ? parsed.favorites
          .map((item) => normalizeFavoriteItem(item))
          .filter((x): x is FavoriteItem => x !== null)
          .slice(0, MAX_FAVORITES)
      : [];
    const history = Array.isArray(parsed.history)
      ? parsed.history
          .map((item) => normalizePlayHistoryEntry(item))
          .filter((x): x is PlayHistoryEntry => x !== null)
          .slice(0, MAX_HISTORY_ITEMS)
      : [];
    const collections = Array.isArray(parsed.collections)
      ? parsed.collections
          .map((item) => normalizeGameCollectionRecord(item, { includeManageToken: true }))
          .filter((x): x is GameCollectionRecord => x !== null)
          .slice(0, MAX_COLLECTIONS_PER_USER)
      : [];
    return {
      favorites,
      history,
      collections,
      updatedAt: String(parsed.updatedAt || new Date().toISOString()),
    };
  } catch {
    return createEmptySnapshot();
  }
}

function writeSnapshotToStorage(key: string, snap: UserLibrarySnapshot): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(snap));
  } catch {
    // Ignore quota/private-mode storage errors
  }
}

export interface CreateCollectionInput {
  title: string;
  description?: string;
  coverTheme?: CollectionCoverTheme;
  visibility?: CollectionVisibility;
  gameSlugs?: string[];
  isFavoritesSnapshot?: boolean;
}

export interface UpdateCollectionPatch {
  title?: string;
  description?: string;
  coverTheme?: CollectionCoverTheme;
  visibility?: CollectionVisibility;
  gameSlugs?: string[];
}

export interface UseUserLibraryParams {
  user: AuthUser;
  getAccessToken: () => Promise<string | null>;
  games: GameRecord[];
}

export function useUserLibrary({ user, getAccessToken, games }: UseUserLibraryParams) {
  const partition = useMemo(
    () =>
      deriveAccountPartitionKey({
        isAuthenticated: user.isAuthenticated,
        sub: user.sub,
      }),
    [user.isAuthenticated, user.sub]
  );

  const storageKey = `${STORAGE_PREFIX}${partition.ownerKey}`;
  const [snapshot, setSnapshot] = useState<UserLibrarySnapshot>(() =>
    readSnapshotFromStorage(storageKey)
  );
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  const snapshotRef = useRef<UserLibrarySnapshot>(snapshot);
  snapshotRef.current = snapshot;

  const storageKeyRef = useRef<string>(storageKey);
  storageKeyRef.current = storageKey;

  const persistSnapshot = useCallback((next: UserLibrarySnapshot) => {
    snapshotRef.current = next;
    setSnapshot(next);
    writeSnapshotToStorage(storageKeyRef.current, next);
  }, []);

  // Re-load local partition & perform two-way SSO sync + guest merge when account changes
  useEffect(() => {
    let cancelled = false;
    const localSnap = readSnapshotFromStorage(storageKey);
    snapshotRef.current = localSnap;
    setSnapshot(localSnap);
    setSyncError(null);

    if (!user.isAuthenticated) {
      setIsSyncing(false);
      return;
    }

    (async () => {
      setIsSyncing(true);
      try {
        const token = await getAccessToken();
        if (!token || cancelled) {
          setIsSyncing(false);
          return;
        }

        // Read guest local library to merge seamlessly into SSO account on sign-in
        const guestSnap =
          storageKey !== GUEST_STORAGE_KEY
            ? readSnapshotFromStorage(GUEST_STORAGE_KEY)
            : createEmptySnapshot();
        const hadGuestData =
          guestSnap.favorites.length > 0 ||
          guestSnap.history.length > 0 ||
          guestSnap.collections.length > 0;

        const res = await fetch('/api/library', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok || cancelled) {
          setIsSyncing(false);
          return;
        }
        const remote = (await res.json().catch(() => ({}))) as {
          favorites?: FavoriteItem[];
          history?: PlayHistoryEntry[];
          collections?: GameCollectionRecord[];
        };

        const remoteFavorites = Array.isArray(remote.favorites) ? remote.favorites : [];
        const remoteHistory = Array.isArray(remote.history) ? remote.history : [];
        const remoteCollections = Array.isArray(remote.collections) ? remote.collections : [];

        const combinedLocalFavs = mergeFavoriteLists(localSnap.favorites, guestSnap.favorites);
        const combinedLocalHist = mergePlayHistoryLists(localSnap.history, guestSnap.history);
        const combinedLocalCols = mergeCollectionLists(localSnap.collections, guestSnap.collections);

        const mergedFavorites = mergeFavoriteLists(combinedLocalFavs, remoteFavorites);
        const mergedHistory = mergePlayHistoryLists(combinedLocalHist, remoteHistory);
        let mergedCollections = mergeCollectionLists(combinedLocalCols, remoteCollections);

        // Push merged favorites & history back if local/guest contributed new data
        const favsChanged = JSON.stringify(mergedFavorites) !== JSON.stringify(remoteFavorites);
        const histChanged = JSON.stringify(mergedHistory) !== JSON.stringify(remoteHistory);

        if (favsChanged) {
          await fetch('/api/library/favorites', {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ favorites: mergedFavorites }),
          }).catch(() => {});
        }

        if (histChanged) {
          await fetch('/api/library/history', {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ history: mergedHistory }),
          }).catch(() => {});
        }

        // Push unsynced local/guest collections up to the SSO account
        const syncedList: GameCollectionRecord[] = [];
        for (const col of mergedCollections) {
          if (col.syncedToServer && col.ownerSub === user.sub) {
            syncedList.push(col);
            continue;
          }
          try {
            const createRes = await fetch('/api/collections', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({
                id: col.id,
                shareCode: col.shareCode,
                title: col.title,
                description: col.description,
                coverTheme: col.coverTheme,
                visibility: col.visibility,
                gameSlugs: col.gameSlugs,
                isFavoritesSnapshot: col.isFavoritesSnapshot,
                sourceShareCode: col.sourceShareCode,
              }),
            });
            if (createRes.ok) {
              const data = (await createRes.json().catch(() => ({}))) as {
                collection?: GameCollectionRecord;
              };
              const saved = data.collection
                ? normalizeGameCollectionRecord(data.collection)
                : null;
              syncedList.push(saved ? { ...saved, syncedToServer: true } : { ...col, syncedToServer: true });
            } else {
              syncedList.push(col);
            }
          } catch {
            syncedList.push(col);
          }
        }
        mergedCollections = syncedList;

        if (!cancelled) {
          const mergedSnap: UserLibrarySnapshot = {
            favorites: mergedFavorites,
            history: mergedHistory,
            collections: mergedCollections,
            updatedAt: new Date().toISOString(),
          };
          persistSnapshot(mergedSnap);
          setLastSyncedAt(mergedSnap.updatedAt);

          if (hadGuestData && typeof window !== 'undefined') {
            try {
              window.localStorage.removeItem(GUEST_STORAGE_KEY);
            } catch {
              // ignore
            }
          }
        }
      } catch {
        if (!cancelled) {
          setSyncError('offline');
        }
      } finally {
        if (!cancelled) {
          setIsSyncing(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [storageKey, user.isAuthenticated, user.sub, getAccessToken, persistSnapshot]);

  const pushFavoritesToServer = useCallback(
    async (favorites: FavoriteItem[]) => {
      if (!user.isAuthenticated) return;
      try {
        const token = await getAccessToken();
        if (!token) return;
        const res = await fetch('/api/library/favorites', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ favorites }),
        });
        if (res.ok) {
          setLastSyncedAt(new Date().toISOString());
          setSyncError(null);
        }
      } catch {
        setSyncError('offline');
      }
    },
    [user.isAuthenticated, getAccessToken]
  );

  const pushHistoryToServer = useCallback(
    async (history: PlayHistoryEntry[]) => {
      if (!user.isAuthenticated) return;
      try {
        const token = await getAccessToken();
        if (!token) return;
        const res = await fetch('/api/library/history', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ history }),
        });
        if (res.ok) {
          setLastSyncedAt(new Date().toISOString());
          setSyncError(null);
        }
      } catch {
        setSyncError('offline');
      }
    },
    [user.isAuthenticated, getAccessToken]
  );

  const favoritesSet = useMemo(
    () => new Set(snapshot.favorites.map((f) => f.gameSlug)),
    [snapshot.favorites]
  );

  const isFavorite = useCallback(
    (gameSlug: string) => favoritesSet.has(normalizeSlug(gameSlug)),
    [favoritesSet]
  );

  const toggleFavorite = useCallback(
    (rawSlug: string): boolean => {
      const slug = normalizeSlug(rawSlug);
      if (!slug) return false;
      const cur = snapshotRef.current;
      const exists = cur.favorites.some((f) => f.gameSlug === slug);
      const nextFavs: FavoriteItem[] = exists
        ? cur.favorites.filter((f) => f.gameSlug !== slug)
        : [{ gameSlug: slug, addedAt: new Date().toISOString() }, ...cur.favorites].slice(
            0,
            MAX_FAVORITES
          );
      persistSnapshot({
        ...cur,
        favorites: nextFavs,
        updatedAt: new Date().toISOString(),
      });
      void pushFavoritesToServer(nextFavs);
      return !exists;
    },
    [persistSnapshot, pushFavoritesToServer]
  );

  const recordPlay = useCallback(
    (rawSlug: string) => {
      const slug = normalizeSlug(rawSlug);
      if (!slug) return;
      const cur = snapshotRef.current;
      const now = new Date().toISOString();
      const existing = cur.history.find((h) => h.gameSlug === slug);
      const nextEntry: PlayHistoryEntry = existing
        ? {
            ...existing,
            lastPlayedAt: now,
            playCount: existing.playCount + 1,
          }
        : {
            gameSlug: slug,
            firstPlayedAt: now,
            lastPlayedAt: now,
            playCount: 1,
          };
      const nextHistory = [
        nextEntry,
        ...cur.history.filter((h) => h.gameSlug !== slug),
      ].slice(0, MAX_HISTORY_ITEMS);
      persistSnapshot({
        ...cur,
        history: nextHistory,
        updatedAt: now,
      });
      void pushHistoryToServer(nextHistory);
    },
    [persistSnapshot, pushHistoryToServer]
  );

  const recordPlayScore = useCallback(
    (rawSlug: string, score: number, metricLabel: string) => {
      const slug = normalizeSlug(rawSlug);
      if (!slug) return;
      const cur = snapshotRef.current;
      const now = new Date().toISOString();
      const safeScore = Math.max(0, Math.min(100_000_000, Math.round(Number(score) || 0)));
      const safeMetric = String(metricLabel || 'Skor').trim().slice(0, 40);
      const existing = cur.history.find((h) => h.gameSlug === slug);
      const nextEntry: PlayHistoryEntry = existing
        ? {
            ...existing,
            lastPlayedAt: now,
            lastScore: safeScore,
            lastMetricLabel: safeMetric,
          }
        : {
            gameSlug: slug,
            firstPlayedAt: now,
            lastPlayedAt: now,
            playCount: 1,
            lastScore: safeScore,
            lastMetricLabel: safeMetric,
          };
      const nextHistory = [
        nextEntry,
        ...cur.history.filter((h) => h.gameSlug !== slug),
      ].slice(0, MAX_HISTORY_ITEMS);
      persistSnapshot({
        ...cur,
        history: nextHistory,
        updatedAt: now,
      });
      void pushHistoryToServer(nextHistory);
    },
    [persistSnapshot, pushHistoryToServer]
  );

  const removeHistoryItem = useCallback(
    (rawSlug: string) => {
      const slug = normalizeSlug(rawSlug);
      if (!slug) return;
      const cur = snapshotRef.current;
      const nextHistory = cur.history.filter((h) => h.gameSlug !== slug);
      persistSnapshot({
        ...cur,
        history: nextHistory,
        updatedAt: new Date().toISOString(),
      });
      void pushHistoryToServer(nextHistory);
    },
    [persistSnapshot, pushHistoryToServer]
  );

  const clearAllHistory = useCallback(() => {
    const cur = snapshotRef.current;
    persistSnapshot({
      ...cur,
      history: [],
      updatedAt: new Date().toISOString(),
    });
    void pushHistoryToServer([]);
  }, [persistSnapshot, pushHistoryToServer]);

  const createCollection = useCallback(
    async (input: CreateCollectionInput): Promise<GameCollectionRecord> => {
      const title = sanitizeCollectionTitle(input.title);
      if (!title) {
        throw new Error('Judul koleksi wajib diisi.');
      }
      const description = sanitizeCollectionDescription(input.description);
      const coverTheme = sanitizeCoverTheme(input.coverTheme);
      const visibility = sanitizeVisibility(input.visibility ?? 'private');
      const gameSlugs = sanitizeGameSlugsList(input.gameSlugs ?? []);
      const now = new Date().toISOString();

      let localRecord: GameCollectionRecord = {
        id: generateCollectionId(),
        shareCode: generateShareCode(title),
        title,
        description,
        coverTheme,
        visibility,
        gameSlugs,
        ...(user.isAuthenticated ? { ownerSub: user.sub } : {}),
        ownerName: user.isAuthenticated ? user.name : 'Pemain Tamu',
        ...(input.isFavoritesSnapshot ? { isFavoritesSnapshot: true } : {}),
        cloneCount: 0,
        syncedToServer: false,
        createdAt: now,
        updatedAt: now,
      };

      const cur = snapshotRef.current;
      persistSnapshot({
        ...cur,
        collections: [localRecord, ...cur.collections].slice(0, MAX_COLLECTIONS_PER_USER),
        updatedAt: now,
      });

      // Publish to server if SSO authenticated OR guest creating a public shareable list
      if (user.isAuthenticated || visibility === 'public') {
        try {
          const headers: Record<string, string> = { 'Content-Type': 'application/json' };
          if (user.isAuthenticated) {
            const token = await getAccessToken();
            if (token) headers.Authorization = `Bearer ${token}`;
          }
          const res = await fetch('/api/collections', {
            method: 'POST',
            headers,
            body: JSON.stringify({
              id: localRecord.id,
              shareCode: localRecord.shareCode,
              title: localRecord.title,
              description: localRecord.description,
              coverTheme: localRecord.coverTheme,
              visibility: localRecord.visibility,
              gameSlugs: localRecord.gameSlugs,
              ownerName: localRecord.ownerName,
              isFavoritesSnapshot: localRecord.isFavoritesSnapshot,
            }),
          });
          if (res.ok) {
            const data = (await res.json().catch(() => ({}))) as {
              collection?: GameCollectionRecord;
              manageToken?: string;
            };
            if (data.collection) {
              const normalized = normalizeGameCollectionRecord(data.collection);
              if (normalized) {
                localRecord = {
                  ...normalized,
                  ...(data.manageToken ? { manageToken: data.manageToken } : {}),
                  syncedToServer: true,
                };
                const latest = snapshotRef.current;
                persistSnapshot({
                  ...latest,
                  collections: latest.collections.map((c) =>
                    c.id === localRecord.id ? localRecord : c
                  ),
                  updatedAt: new Date().toISOString(),
                });
                setLastSyncedAt(new Date().toISOString());
              }
            }
          }
        } catch {
          setSyncError('offline');
        }
      }

      return localRecord;
    },
    [user.isAuthenticated, user.sub, user.name, getAccessToken, persistSnapshot]
  );

  const updateCollection = useCallback(
    async (id: string, patch: UpdateCollectionPatch): Promise<GameCollectionRecord | null> => {
      const cur = snapshotRef.current;
      const existing = cur.collections.find((c) => c.id === id);
      if (!existing) return null;

      const now = new Date().toISOString();
      const nextTitle =
        patch.title !== undefined
          ? sanitizeCollectionTitle(patch.title) || existing.title
          : existing.title;
      const nextDesc =
        patch.description !== undefined
          ? sanitizeCollectionDescription(patch.description)
          : existing.description;
      const nextTheme =
        patch.coverTheme !== undefined
          ? sanitizeCoverTheme(patch.coverTheme)
          : existing.coverTheme;
      const nextVisibility =
        patch.visibility !== undefined
          ? sanitizeVisibility(patch.visibility)
          : existing.visibility;
      const nextSlugs =
        patch.gameSlugs !== undefined
          ? sanitizeGameSlugsList(patch.gameSlugs)
          : existing.gameSlugs;

      let updated: GameCollectionRecord = {
        ...existing,
        title: nextTitle,
        description: nextDesc,
        coverTheme: nextTheme,
        visibility: nextVisibility,
        gameSlugs: nextSlugs,
        updatedAt: now,
      };

      persistSnapshot({
        ...cur,
        collections: cur.collections.map((c) => (c.id === id ? updated : c)),
        updatedAt: now,
      });

      try {
        if (user.isAuthenticated) {
          const token = await getAccessToken();
          if (token) {
            const isAlreadySynced = Boolean(existing.syncedToServer);
            const res = await fetch(
              isAlreadySynced
                ? `/api/collections/${encodeURIComponent(id)}`
                : '/api/collections',
              {
                method: isAlreadySynced ? 'PATCH' : 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify(
                  isAlreadySynced
                    ? {
                        title: updated.title,
                        description: updated.description,
                        coverTheme: updated.coverTheme,
                        visibility: updated.visibility,
                        gameSlugs: updated.gameSlugs,
                      }
                    : {
                        id: updated.id,
                        shareCode: updated.shareCode,
                        title: updated.title,
                        description: updated.description,
                        coverTheme: updated.coverTheme,
                        visibility: updated.visibility,
                        gameSlugs: updated.gameSlugs,
                        isFavoritesSnapshot: updated.isFavoritesSnapshot,
                      }
                ),
              }
            );
            if (res.ok) {
              const data = (await res.json().catch(() => ({}))) as {
                collection?: GameCollectionRecord;
              };
              const saved = data.collection
                ? normalizeGameCollectionRecord(data.collection)
                : null;
              if (saved) {
                updated = { ...saved, syncedToServer: true };
                const latest = snapshotRef.current;
                persistSnapshot({
                  ...latest,
                  collections: latest.collections.map((c) => (c.id === id ? updated : c)),
                  updatedAt: new Date().toISOString(),
                });
                setLastSyncedAt(new Date().toISOString());
              }
            }
          }
        } else if (existing.syncedToServer && existing.manageToken) {
          const res = await fetch(`/api/collections/${encodeURIComponent(id)}`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              'X-Collection-Manage-Token': existing.manageToken,
            },
            body: JSON.stringify({
              title: updated.title,
              description: updated.description,
              coverTheme: updated.coverTheme,
              visibility: updated.visibility,
              gameSlugs: updated.gameSlugs,
            }),
          });
          if (res.ok) {
            const data = (await res.json().catch(() => ({}))) as {
              collection?: GameCollectionRecord;
            };
            const saved = data.collection
              ? normalizeGameCollectionRecord(data.collection)
              : null;
            if (saved) {
              updated = {
                ...saved,
                manageToken: existing.manageToken,
                syncedToServer: true,
              };
              const latest = snapshotRef.current;
              persistSnapshot({
                ...latest,
                collections: latest.collections.map((c) => (c.id === id ? updated : c)),
                updatedAt: new Date().toISOString(),
              });
            }
          }
        } else if (!existing.syncedToServer && updated.visibility === 'public') {
          // Guest switched a local-only playlist to Public -> publish snapshot to server
          const res = await fetch('/api/collections', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              id: updated.id,
              shareCode: updated.shareCode,
              title: updated.title,
              description: updated.description,
              coverTheme: updated.coverTheme,
              visibility: 'public',
              gameSlugs: updated.gameSlugs,
              ownerName: updated.ownerName,
              isFavoritesSnapshot: updated.isFavoritesSnapshot,
            }),
          });
          if (res.ok) {
            const data = (await res.json().catch(() => ({}))) as {
              collection?: GameCollectionRecord;
              manageToken?: string;
            };
            const saved = data.collection
              ? normalizeGameCollectionRecord(data.collection)
              : null;
            if (saved) {
              updated = {
                ...saved,
                ...(data.manageToken ? { manageToken: data.manageToken } : {}),
                syncedToServer: true,
              };
              const latest = snapshotRef.current;
              persistSnapshot({
                ...latest,
                collections: latest.collections.map((c) => (c.id === id ? updated : c)),
                updatedAt: new Date().toISOString(),
              });
            }
          }
        }
      } catch {
        setSyncError('offline');
      }

      return updated;
    },
    [user.isAuthenticated, getAccessToken, persistSnapshot]
  );

  const deleteCollection = useCallback(
    async (id: string) => {
      const cur = snapshotRef.current;
      const existing = cur.collections.find((c) => c.id === id);
      if (!existing) return;

      persistSnapshot({
        ...cur,
        collections: cur.collections.filter((c) => c.id !== id),
        updatedAt: new Date().toISOString(),
      });

      if (!existing.syncedToServer) return;

      try {
        if (user.isAuthenticated) {
          const token = await getAccessToken();
          if (token) {
            await fetch(`/api/collections/${encodeURIComponent(id)}`, {
              method: 'DELETE',
              headers: { Authorization: `Bearer ${token}` },
            });
          }
        } else if (existing.manageToken) {
          await fetch(`/api/collections/${encodeURIComponent(id)}`, {
            method: 'DELETE',
            headers: { 'X-Collection-Manage-Token': existing.manageToken },
          });
        }
      } catch {
        setSyncError('offline');
      }
    },
    [user.isAuthenticated, getAccessToken, persistSnapshot]
  );

  const toggleGameInCollection = useCallback(
    async (collectionId: string, rawSlug: string): Promise<boolean> => {
      const slug = normalizeSlug(rawSlug);
      if (!slug) return false;
      const existing = snapshotRef.current.collections.find((c) => c.id === collectionId);
      if (!existing) return false;
      const inList = existing.gameSlugs.includes(slug);
      const nextSlugs = inList
        ? existing.gameSlugs.filter((s) => s !== slug)
        : [...existing.gameSlugs, slug];
      await updateCollection(collectionId, { gameSlugs: nextSlugs });
      return !inList;
    },
    [updateCollection]
  );

  const reorderCollection = useCallback(
    async (collectionId: string, fromIndex: number, toIndex: number) => {
      const existing = snapshotRef.current.collections.find((c) => c.id === collectionId);
      if (!existing) return;
      const nextSlugs = reorderCollectionSlugs(existing.gameSlugs, fromIndex, toIndex);
      await updateCollection(collectionId, { gameSlugs: nextSlugs });
    },
    [updateCollection]
  );

  const moveGameInCollection = useCallback(
    async (collectionId: string, rawSlug: string, direction: 'up' | 'down') => {
      const slug = normalizeSlug(rawSlug);
      const existing = snapshotRef.current.collections.find((c) => c.id === collectionId);
      if (!existing) return;
      const nextSlugs = moveCollectionSlug(existing.gameSlugs, slug, direction);
      await updateCollection(collectionId, { gameSlugs: nextSlugs });
    },
    [updateCollection]
  );

  const publishFavoritesShareLink = useCallback(
    async (lang: Language): Promise<GameCollectionRecord> => {
      const cur = snapshotRef.current;
      const favSlugs = cur.favorites.map((f) => f.gameSlug);
      if (favSlugs.length === 0) {
        throw new Error(
          lang === 'id'
            ? 'Tambahkan minimal 1 game ke Favorit sebelum membagikan daftar.'
            : 'Add at least 1 game to Favorites before sharing your list.'
        );
      }

      const existingFavSnapshot = cur.collections.find((c) => c.isFavoritesSnapshot);
      if (existingFavSnapshot) {
        const updated = await updateCollection(existingFavSnapshot.id, {
          visibility: 'public',
          gameSlugs: favSlugs,
        });
        if (updated) return updated;
      }

      return createCollection({
        title:
          lang === 'id'
            ? `Favorit ${user.isAuthenticated ? user.name : 'Pilihan Saya'}`
            : `${user.isAuthenticated ? `${user.name}'s` : 'My'} Favorite Games`,
        description:
          lang === 'id'
            ? 'Daftar game favorit pilihan yang dapat langsung dimainkan di VZ Games.'
            : 'Curated list of favorite games playable instantly on VZ Games.',
        coverTheme: 'rose',
        visibility: 'public',
        gameSlugs: favSlugs,
        isFavoritesSnapshot: true,
      });
    },
    [createCollection, updateCollection, user.isAuthenticated, user.name]
  );

  const cloneSharedCollection = useCallback(
    async (shareCode: string): Promise<GameCollectionRecord> => {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (user.isAuthenticated) {
        const token = await getAccessToken();
        if (token) headers.Authorization = `Bearer ${token}`;
      }

      const res = await fetch(
        `/api/collections/share/${encodeURIComponent(shareCode)}/clone`,
        {
          method: 'POST',
          headers,
        }
      );
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        collection?: GameCollectionRecord;
        template?: {
          title: string;
          description: string;
          coverTheme: CollectionCoverTheme;
          gameSlugs: string[];
          sourceShareCode: string;
        };
      };

      if (!res.ok) {
        throw new Error(data.error || 'Gagal menyalin koleksi.');
      }

      if (data.collection) {
        const saved = normalizeGameCollectionRecord(data.collection);
        if (saved) {
          const nextCol: GameCollectionRecord = { ...saved, syncedToServer: true };
          const cur = snapshotRef.current;
          persistSnapshot({
            ...cur,
            collections: [nextCol, ...cur.collections.filter((c) => c.id !== nextCol.id)].slice(
              0,
              MAX_COLLECTIONS_PER_USER
            ),
            updatedAt: new Date().toISOString(),
          });
          return nextCol;
        }
      }

      const tpl = data.template;
      if (!tpl) {
        throw new Error('Respons salinan koleksi tidak lengkap.');
      }

      const now = new Date().toISOString();
      const guestClone: GameCollectionRecord = {
        id: generateCollectionId(),
        shareCode: generateShareCode(tpl.title),
        title: sanitizeCollectionTitle(tpl.title) || 'Salinan Koleksi',
        description: sanitizeCollectionDescription(tpl.description),
        coverTheme: sanitizeCoverTheme(tpl.coverTheme),
        visibility: 'private',
        gameSlugs: sanitizeGameSlugsList(tpl.gameSlugs),
        ownerName: 'Pemain Tamu',
        sourceShareCode: tpl.sourceShareCode,
        cloneCount: 0,
        syncedToServer: false,
        createdAt: now,
        updatedAt: now,
      };
      const cur = snapshotRef.current;
      persistSnapshot({
        ...cur,
        collections: [guestClone, ...cur.collections].slice(0, MAX_COLLECTIONS_PER_USER),
        updatedAt: now,
      });
      return guestClone;
    },
    [user.isAuthenticated, getAccessToken, persistSnapshot]
  );

  const queueCollectionOffline = useCallback(
    (slugs: string[]): { queuedCount: number; cacheableCount: number; skippedStandaloneCount: number } => {
      const bySlug = new Map(games.map((g) => [g.slug, g]));
      const cacheable: string[] = [];
      let skippedStandaloneCount = 0;

      for (const slug of slugs) {
        const game = bySlug.get(slug);
        if (!game) continue;
        if (isCacheablePortalGame(game)) {
          cacheable.push(game.slug);
        } else {
          skippedStandaloneCount += 1;
        }
      }

      const snap = offlineCacheService.getSnapshot();
      const newlyQueued = cacheable.filter((slug) => {
        const st = snap.metaBySlug[slug]?.status;
        return st !== 'cached' && st !== 'queued' && st !== 'downloading';
      });
      if (cacheable.length > 0) {
        offlineCacheService.queueGames(cacheable, {
          pinnedManual: true,
        });
      }
      return {
        queuedCount: newlyQueued.length,
        cacheableCount: cacheable.length,
        skippedStandaloneCount,
      };
    },
    [games]
  );

  const getCollectionsForGame = useCallback(
    (rawSlug: string): GameCollectionRecord[] => {
      const slug = normalizeSlug(rawSlug);
      return snapshot.collections.filter((c) => c.gameSlugs.includes(slug));
    },
    [snapshot.collections]
  );

  return {
    favorites: snapshot.favorites,
    favoritesSet,
    history: snapshot.history,
    collections: snapshot.collections,
    isSyncing,
    lastSyncedAt,
    syncError,
    isFavorite,
    toggleFavorite,
    recordPlay,
    recordPlayScore,
    removeHistoryItem,
    clearAllHistory,
    createCollection,
    updateCollection,
    deleteCollection,
    toggleGameInCollection,
    reorderCollection,
    moveGameInCollection,
    publishFavoritesShareLink,
    cloneSharedCollection,
    queueCollectionOffline,
    getCollectionsForGame,
  };
}

export type UserLibraryController = ReturnType<typeof useUserLibrary>;
