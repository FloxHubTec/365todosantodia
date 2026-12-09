import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/lora';
import '@fontsource-variable/source-sans-3';
import './styles/global.css';
import { App } from './app/App';
import { iniciarConviteInstalacao } from './features/instalacao/convite';
import { registrarServiceWorker } from './pwa/registrar';

iniciarConviteInstalacao();
registrarServiceWorker();

const raiz = document.getElementById('root');
if (!raiz) throw new Error('Elemento #root ausente em index.html');

createRoot(raiz).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
