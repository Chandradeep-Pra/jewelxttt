import React, { lazy } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import { StartupGate } from './components/StartupGate';

const isModelStudy = ['/3d-model-desgin', '/3d-model-design'].includes(
  window.location.pathname.replace(/\/+$/, ''),
);
const Page = lazy(() =>
  isModelStudy
    ? import('./components/ModelDesignPage.jsx').then((module) => ({
        default: module.ModelDesignPage,
      }))
    : import('./App.jsx').then((module) => ({ default: module.App })),
);

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <StartupGate>{(startupActive) => <Page startupActive={startupActive} />}</StartupGate>
  </React.StrictMode>,
);
