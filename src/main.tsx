import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Global error handler to prevent white screen crashes
window.onerror = (message, source, lineno, colno, error) => {
  console.error('Global error caught:', message, source, lineno, colno, error);
  return false;
};

// Prevent unhandled promise rejections from crashing
window.onunhandledrejection = (event) => {
  console.error('Unhandled promise rejection:', event.reason);
  event.preventDefault();
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
