import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowCounterClockwise,
  DownloadSimple,
  Minus,
  Plus,
  Play,
  Pause,
  ArrowClockwise,
} from '@phosphor-icons/react';
import './ModelDesignPage.css';

export function ModelDesignPage() {
  const stage = useRef(null);
  const viewer = useRef(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const [lighting, setLighting] = useState('warm');
  const [rotating, setRotating] = useState(false);
  const [view, setView] = useState('front');
  const [attempt, setAttempt] = useState(0);
  const [comparing, setComparing] = useState(false);
  const [referenceOpacity, setReferenceOpacity] = useState(0.45);
  const [bustVisible, setBustVisible] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => setReducedMotion(query.matches);
    query.addEventListener('change', change);
    return () => query.removeEventListener('change', change);
  }, []);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = 'Marwari necklace · 3D design study | Ranasaria';
    return () => {
      document.title = previousTitle;
    };
  }, []);

  useEffect(() => {
    let stopped = false;
    setStatus('loading');
    setError('');
    setRotating(false);
    setLighting('warm');
    setView('front');
    setComparing(false);
    setBustVisible(true);
    import('../three/createNecklaceViewer.js')
      .then(({ createNecklaceViewer }) => {
        if (stopped) return;
        viewer.current = createNecklaceViewer(stage.current, {
          onReady: () => {
            if (!stopped) setStatus('ready');
          },
          onInteraction: () => {
            if (!stopped) {
              setRotating(false);
              setView('custom');
              setComparing(false);
            }
          },
          onError: (message) => {
            if (!stopped) {
              setStatus('error');
              setError(message);
            }
          },
        });
      })
      .catch((cause) => {
        console.error('Necklace viewer could not start:', cause);
        if (!stopped) {
          setStatus('error');
          setError(
            '3D graphics are unavailable in this browser. You can view the reference or download the model below.',
          );
        }
      });
    return () => {
      stopped = true;
      viewer.current?.dispose();
      viewer.current = null;
    };
  }, [attempt]);

  const chooseView = (value) => {
    setRotating(false);
    viewer.current?.setAutoRotate(false);
    viewer.current?.reset(value);
    setView(value);
    if (value !== 'front') setComparing(false);
  };
  const ready = status === 'ready';

  return (
    <div className="model-study">
      <header className="model-study-header">
        <a className="model-back" href="/">
          <ArrowLeft aria-hidden="true" /> Back to Ranasaria
        </a>
        <a className="model-wordmark" href="/" aria-label="Ranasaria home">
          Ranasaria<span>JEWELLERS</span>
        </a>
        <span className="model-study-label">
          Design studio <span aria-hidden="true">/</span> 01
        </span>
      </header>
      <main className="model-study-main">
        <div className="model-study-heading">
          <div>
            <p className="model-eyebrow">A study in Marwari craftsmanship</p>
            <h1>Heritage, in every dimension.</h1>
          </div>
          <p>
            Gold settings. Polki-inspired stones.
            <br />
            Pearls and deep emerald-green drops.
          </p>
        </div>
        <div className="model-workspace">
          <section className="model-viewport" aria-label="3D necklace viewer">
            <div className="model-stage-topline">
              <span>
                <i aria-hidden="true" /> Interactive 3D
              </span>
              <span>Royal Polki necklace</span>
            </div>
            <div className="model-canvas" ref={stage} data-status={status} />
            {comparing && (
              <div
                className="model-reference-overlay"
                aria-hidden="true"
                style={{ opacity: referenceOpacity }}
              >
                <img src="/assets/necklace.png" alt="" />
              </div>
            )}
            {status !== 'ready' && (
              <div className="model-stage-status" role="status">
                <p>{status === 'error' ? error : 'Preparing your necklace…'}</p>
                {status === 'error' && (
                  <button onClick={() => setAttempt((value) => value + 1)}>Reload viewer</button>
                )}
              </div>
            )}
            <div className="model-view-buttons" role="group" aria-label="Model view">
              {['front', 'side', 'back'].map((value) => (
                <button
                  key={value}
                  disabled={!ready}
                  aria-pressed={view === value}
                  onClick={() => chooseView(value)}
                >
                  {value}
                </button>
              ))}
            </div>
            <div className="model-stage-footer">
              <p id="model-interaction-help">
                Drag to rotate <span>·</span> Scroll or pinch to explore
              </p>
              <div className="model-toolbar" role="group" aria-label="3D viewer controls">
                <button
                  disabled={!ready}
                  className="model-step-rotation"
                  aria-label="Rotate necklace left"
                  onClick={() => {
                    viewer.current?.rotate(-1);
                    setView('custom');
                  }}
                >
                  <ArrowCounterClockwise aria-hidden="true" />
                </button>
                <button
                  disabled={!ready}
                  className="model-step-rotation"
                  aria-label="Rotate necklace right"
                  onClick={() => {
                    viewer.current?.rotate(1);
                    setView('custom');
                  }}
                >
                  <ArrowClockwise aria-hidden="true" />
                </button>
                <span className="model-tool-divider model-rotation-divider" />
                <button
                  disabled={!ready}
                  aria-label="Zoom out"
                  onClick={() => viewer.current?.zoom(-1)}
                >
                  <Minus aria-hidden="true" />
                </button>
                <button
                  disabled={!ready}
                  aria-label="Zoom in"
                  onClick={() => viewer.current?.zoom(1)}
                >
                  <Plus aria-hidden="true" />
                </button>
                <span className="model-tool-divider" />
                <button
                  disabled={!ready || reducedMotion}
                  title={
                    reducedMotion
                      ? 'Automatic rotation is disabled by your reduced-motion preference'
                      : undefined
                  }
                  aria-label={rotating ? 'Pause necklace rotation' : 'Start necklace rotation'}
                  aria-pressed={rotating}
                  onClick={() => setRotating(viewer.current?.setAutoRotate(!rotating) ?? false)}
                >
                  {rotating ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
                </button>
                <button
                  className="model-reset"
                  disabled={!ready}
                  onClick={() => chooseView('front')}
                >
                  Reset
                </button>
              </div>
            </div>
          </section>
          <aside className="model-sidebar" aria-label="Reference and material settings">
            <div className="model-reference">
              <div className="model-section-heading">
                <h2>The original inspiration</h2>
                <span>01 / Reference</span>
              </div>
              <a
                href="/assets/necklace.png"
                target="_blank"
                rel="noreferrer"
                aria-label="Open the original necklace reference image"
              >
                <img
                  src="/assets/necklace.png"
                  alt="The original necklace photograph: ornate gold and white-stone settings with pearls and green drops on peach silk."
                  width="1254"
                  height="1254"
                />
              </a>
            </div>
            <section className="model-lighting">
              <h2>See it in a different light</h2>
              <div role="group" aria-label="Studio lighting">
                {[
                  ['warm', 'Warm gold'],
                  ['neutral', 'Neutral white'],
                ].map(([value, label]) => (
                  <button
                    key={value}
                    disabled={!ready}
                    aria-pressed={lighting === value}
                    onClick={() => {
                      setLighting(value);
                      viewer.current?.setLighting(value);
                    }}
                  >
                    <span className={`model-light-dot ${value}`} aria-hidden="true" />
                    {label}
                  </button>
                ))}
              </div>
              <p>The spotlight brightens gently as you hover over the necklace.</p>
            </section>
            <section className="model-comparison">
              <button
                disabled={!ready}
                aria-pressed={bustVisible}
                onClick={() => {
                  const visible = !bustVisible;
                  setBustVisible(visible);
                  viewer.current?.setBustVisible(visible);
                  if (visible) setComparing(false);
                }}
              >
                Navy velvet display
              </button>
              <button
                disabled={!ready}
                aria-pressed={comparing}
                onClick={() => {
                  if (!comparing) {
                    chooseView('front');
                    setBustVisible(false);
                    viewer.current?.setBustVisible(false);
                  }
                  setComparing(!comparing);
                }}
              >
                Compare with the reference
              </button>
              {comparing && (
                <label>
                  Reference opacity{' '}
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={referenceOpacity}
                    onChange={(event) => setReferenceOpacity(Number(event.target.value))}
                  />
                </label>
              )}
            </section>
            <div className="model-provenance">
              <span className="model-prototype-badge">3D interpretation</span>
              <p>
                Symmetric reconstruction from enlarged reference sections. Depth and unseen surfaces
                are interpreted.
              </p>
            </div>
            <a
              className="model-download"
              href="/assets/models/rajwada-marwari-necklace.glb"
              download="ranasaria-marwari-necklace.glb"
            >
              <DownloadSimple aria-hidden="true" /> Download 3D model <span>GLB</span>
            </a>
          </aside>
        </div>
        <footer className="model-study-footer">
          <span>
            Ranasaria <span aria-hidden="true">—</span> Indian heritage. Your story.
          </span>
          <span>Rotate slowly. Discover the details.</span>
        </footer>
      </main>
    </div>
  );
}
