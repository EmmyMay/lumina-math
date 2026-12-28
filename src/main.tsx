import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/theme.css';
import './styles/app-texture.css';
import { ErrorBoundary } from './components/ErrorBoundary';
import { TutorPopoutApp } from './components/TutorPopoutApp';
import App from './App';

const isTutorPopout =
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('popout') === 'tutor';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary
      title="Lumina Math encountered an error"
      fallbackMessage="Your learning progress is safely saved. Click Retry to reload the workspace."
    >
      {isTutorPopout ? <TutorPopoutApp /> : <App />}
    </ErrorBoundary>
  </StrictMode>
);
