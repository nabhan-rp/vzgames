import { Auth0Provider } from '@auth0/auth0-react';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';
import { resolveAuth0Config } from './utils/authAccess.ts';

const auth0Config = resolveAuth0Config();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <Auth0Provider
        domain={auth0Config.domain}
        clientId={auth0Config.clientId}
        cacheLocation="memory"
        skipRedirectCallback={
          auth0Config.isPreviewHost || auth0Config.isStandaloneGameHost
        }
        authorizationParams={{
          redirect_uri: auth0Config.redirectUri,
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
    </ErrorBoundary>
  </StrictMode>
);
