import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/public-sans/400.css';
import '@fontsource/public-sans/500.css';
import '@fontsource/public-sans/600.css';
import '@fontsource/public-sans/700.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/jetbrains-mono/600.css';
import '@fontsource/jetbrains-mono/700.css';
import 'katex/dist/katex.min.css';
import './styles/tokens.css';
import './styles/base.css';
import './styles/layout.css';
import { App } from './App';

// Safari fallback for <dialog closedby="any">
if (typeof HTMLDialogElement !== 'undefined' && !('closedBy' in HTMLDialogElement.prototype)) {
  const outside = (e: PointerEvent, dialog: HTMLDialogElement) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  document.addEventListener(
    'pointerdown',
    (e) => {
      const dialog = e.target as HTMLElement | null;
      if (dialog instanceof HTMLDialogElement && dialog.open && dialog.getAttribute('closedby') === 'any') {
        (dialog as HTMLDialogElement & { __pressedOutside?: boolean }).__pressedOutside = outside(e, dialog);
      }
    },
    true
  );
  document.addEventListener(
    'pointerup',
    (e) => {
      const dialog = e.target as HTMLElement | null;
      if (dialog instanceof HTMLDialogElement && dialog.open && dialog.getAttribute('closedby') === 'any') {
        const d = dialog as HTMLDialogElement & { __pressedOutside?: boolean };
        if (d.__pressedOutside && outside(e, dialog)) {
          dialog.close();
        }
        d.__pressedOutside = false;
      }
    },
    true
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
