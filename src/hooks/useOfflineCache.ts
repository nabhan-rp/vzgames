import { useEffect, useState } from 'react';
import {
  offlineCacheService,
  type OfflineCacheSnapshot,
} from '../utils/offlineCacheService';

export function useOfflineCache(): OfflineCacheSnapshot {
  const [snapshot, setSnapshot] = useState<OfflineCacheSnapshot>(() =>
    offlineCacheService.getSnapshot()
  );

  useEffect(() => {
    return offlineCacheService.subscribe((next) => {
      setSnapshot(next);
    });
  }, []);

  return snapshot;
}
