import React, { lazy, useEffect, useLayoutEffect, useState, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import { StartupGate } from './components/StartupGate';

const isModelStudy = ['/3d-model-desgin', '/3d-model-design'].includes(
  window.location.pathname.replace(/\/+$/, ''),
);
const Showroom = lazy(() =>
  import('./showroom/Showroom.jsx').then((module) => ({ default: module.Showroom })),
);
const Page = lazy(() =>
  isModelStudy
    ? import('./components/ModelDesignPage.jsx').then((module) => ({
        default: module.ModelDesignPage,
      }))
    : import('./App.jsx').then((module) => ({ default: module.App })),
);

function Storefront({ startupActive, onReady }) {
  const [visiting, setVisiting] = useState(() => !isModelStudy && !window.location.hash);
  const entered = useRef(false);
  useEffect(() => {
    if (!visiting) {
      onReady();
      if (entered.current)
        document.querySelector('.site-header .brand')?.focus({ preventScroll: true });
      return;
    }
    const navigate = () => {
      if (window.location.hash) setVisiting(false);
    };
    window.addEventListener('hashchange', navigate);
    return () => window.removeEventListener('hashchange', navigate);
  }, [visiting, onReady]);
  useLayoutEffect(() => {
    if (!visiting || startupActive) return;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => {
      root.style.overflow = previous;
    };
  }, [visiting, startupActive]);
  return (
    <>
      <div className="startup-page" inert={visiting} aria-hidden={visiting || undefined}>
        <Page startupActive={startupActive || visiting} />
      </div>
      {visiting && (
        <Showroom
          active={!startupActive}
          onReady={onReady}
          onEnter={() => {
            entered.current = true;
            window.scrollTo({ top: 0, behavior: 'instant' });
            setVisiting(false);
          }}
        />
      )}
    </>
  );
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <StartupGate>
      {(startupActive, onReady) => <Storefront startupActive={startupActive} onReady={onReady} />}
    </StartupGate>
  </React.StrictMode>,
);
