import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// S8: zapamiętaj propozycję instalacji (pojawia się, zanim ekran Ustawień zostanie otwarty)
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  (window as unknown as { __eismaInstallPrompt?: Event }).__eismaInstallPrompt = e;
  window.dispatchEvent(new Event('eisma-install-available'));
});

// S8: praca offline po instalacji — tylko w wersji produkcyjnej (podgląd deweloperski zawsze pobiera świeży kod)
const isProductionBuild = !!(import.meta as unknown as { env?: { PROD?: boolean } }).env?.PROD;
if (isProductionBuild && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => undefined);
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
