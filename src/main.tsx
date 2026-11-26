import { Auth0Provider } from '@auth0/auth0-react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { isPreviewOrIframeHost } from './utils/authAccess.ts';

const auth0Domain =
  (import.meta.env.VITE_AUTH0_DOMAIN as string | undefined)?.trim() || 'accounts.vz.gay';
const auth0ClientId =
  (import.meta.env.VITE_AUTH0_CLIENT_ID as string | undefined)?.trim() || 'preview-placeholder';
const isPreviewHost = isPreviewOrIframeHost();

createRoot(document.getElementById('root')!).render(
  <Auth0Provider
    domain={auth0Domain}
    clientId={auth0ClientId}
    cacheLocation="memory"
    skipRedirectCallback={isPreviewHost}
    authorizationParams={{
      redirect_uri: `${window.location.origin}/`,
    }}
    onRedirectCallback={(appState) => {
      if (typeof window !== 'undefined') {
        window.history.replaceState(
          {},
          document.title,
          appState?.returnTo || window.location.pathname
        );
      }
    }}
  >
    <App />
  </Auth0Provider>
);
