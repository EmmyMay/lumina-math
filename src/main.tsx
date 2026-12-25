import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/theme.css';
import './styles/app-texture.css';
import { ErrorBoundary } from './components/ErrorBoundary';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary
      title="Lumina Math encountered an error"
      fallbackMessage="Your learning progress is safely saved. Click Retry to reload the workspace."
    >
      <App />
    </ErrorBoundary>
  </StrictMode>
);
