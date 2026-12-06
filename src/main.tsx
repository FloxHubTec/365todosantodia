import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { PainelAcompanhamento } from './PainelAcompanhamento';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PainelAcompanhamento />
  </StrictMode>,
);
