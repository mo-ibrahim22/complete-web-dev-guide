import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { loadContent } from './content';
import './index.css';

loadContent().then(() => {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
});
