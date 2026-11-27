import { createContext, useContext } from 'react';
import type { AuthUser } from '../types/games';

export interface MultiplayerAuthContextValue {
  user: AuthUser;
  getAccessToken: () => Promise<string | null>;
  onOpenSso: () => void;
}

const DEFAULT_GUEST: AuthUser = {
  isAuthenticated: false,
  sub: '',
  name: 'Pemain Tamu',
  email: '',
  role: 'guest',
  provider: 'local-preview',
};

const MultiplayerAuthContext = createContext<MultiplayerAuthContextValue>({
  user: DEFAULT_GUEST,
  getAccessToken: async () => null,
  onOpenSso: () => {},
});

export const MultiplayerAuthProvider = MultiplayerAuthContext.Provider;

export function useMultiplayerAuth(): MultiplayerAuthContextValue {
  return useContext(MultiplayerAuthContext);
}
