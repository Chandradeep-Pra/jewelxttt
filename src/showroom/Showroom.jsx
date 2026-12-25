import { monogram } from '../components/BrandMark';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Chair,
  CaretLeft,
  CaretRight,
  ArrowRight,
  ArrowsOutCardinal,
  CornersIn,
  CornersOut,
  Crosshair,
  MouseSimple,
} from '@phosphor-icons/react';
import { samplePriceFor } from '../samplePricing';
import { stations } from './sections';
import './showroom.css';

function DesignCard({ product, visible }) {
  return (
    <aside className="showroom-card" aria-label="Design details" aria-hidden={!visible}>
      <img
        src={product.image.startsWith('data:image/') ? product.image : `/assets/${product.image}`}
        alt={product.name}
      />
      <div>
        <small>{product.metal}</small>
        <h2>{product.name}</h2>
        <p>
          {product.sample === null ? (
            'Enquire for price'
          ) : (
            <>
              ₹{samplePriceFor(product).toLocaleString('en-IN')} <span>Sample estimate</span>
            </>
          )}
        </p>
      </div>
    </aside>
  );
}

export function Showroom({ onEnter, active, onReady, assignments }) {
  const canvas = useRef(null);
  const viewer = useRef(null);
  const entrance = useRef(null);
  const [state, setState] = useState('loading');
  const markers = useRef([]);
  const rackLabel = useRef(null);
  const previousSeat = useRef(null);
  const standButton = useRef(null);
  const [station, setStation] = useState(null);
  const [rack, setRack] = useState(null);
  const [index, setIndex] = useState(0);
  const [travelling, setTravelling] = useState(false);
  const [full, setFull] = useState(false);
  const focusRack = useCallback((next) => {
    if (!viewer.current) return;
    setTravelling(true);
    viewer.current.focusRack(next, () => {
      setRack(next);
      setTravelling(false);
    });
  }, []);
  const travelTo = useCallback((next) => {
    if (!viewer.current) return;
    setTravelling(true);
    viewer.current.travel(next, () => {
      setStation(next);
      setIndex(0);
      setTravelling(false);
    });
  }, []);
  useEffect(() => {
    let cancelled = false;
    function fallback() {
      if (cancelled) return;
      viewer.current?.dispose();
      viewer.current = null;
      setStation(null);
      setRack(null);
      setTravelling(false);
      setState('static');
    }
    Promise.all([
      import('./visit'),
      document.fonts.load('600 100px "Cormorant Garamond"'),
      document.fonts.load('500 50px "DM Sans"'),
    ])
      .then(([{ visit }]) => {
        if (cancelled) return;
        viewer.current = visit(canvas.current, monogram, fallback, markers.current, {
          onFirstFrame: () => {
            if (!cancelled) setState('ready');
          },
          assignments,
          label: rackLabel.current,
          travelTo,
          focusRack,
        });
      })
      .catch(fallback);
    const change = () => setFull(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', change);
    return () => {
      cancelled = true;
      document.removeEventListener('fullscreenchange', change);
      viewer.current?.dispose();
      viewer.current = null;
    };
  }, [travelTo, focusRack, assignments]);
  useEffect(() => {
    if (state === 'loading') return;
    // Let the first rendered view and its labels paint before the splash fades.
    const id = requestAnimationFrame(onReady);
    return () => cancelAnimationFrame(id);
  }, [state, onReady]);
  useEffect(() => {
    if (!active) return;
    entrance.current.focus({ preventScroll: true });
    viewer.current?.prepareNext();
  }, [active, state]);

  useLayoutEffect(() => {
    if (travelling) {
      entrance.current.focus({ preventScroll: true });
      return;
    }
    if (station || rack) standButton.current?.focus({ preventScroll: true });
    else if (previousSeat.current)
      markers.current[stations.indexOf(previousSeat.current)]?.focus({ preventScroll: true });
    previousSeat.current = station;
  }, [station, rack, travelling]);

  function step(by) {
    viewer.current?.slide(by);
    setIndex((current) => (current + by + station.count) % station.count);
  }
  function handleKey(e) {
    if (travelling || e.altKey || e.metaKey || e.ctrlKey) return;
    if (!station) {
      if (rack && e.key === 'Escape') focusRack(null);
      return;
    }
    if (e.key === 'a' || e.key === 'd') viewer.current?.rotate(e.key === 'a' ? -0.25 : 0.25);
    else if (e.key === 'ArrowLeft') step(-1);
    else if (e.key === 'ArrowRight') step(1);
    else if (e.key === 'Escape') travelTo(null);
    else return;
    e.preventDefault();
  }

  const toggleScreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await entrance.current.requestFullscreen();
    } catch {
      /* The browser can deny fullscreen in an embedded preview. */
    }
  };
  const live = state === 'ready';
  const selectedProduct = assignments ? assignments[station?.name] : station?.product;
  return (
    <main
      ref={entrance}
      onKeyDown={handleKey}
      tabIndex={-1}
      className={station ? 'showroom is-seated' : rack ? 'showroom is-rack' : 'showroom'}
      aria-label="Ranasaria Jewellers showroom"
      aria-busy={travelling}
      aria-hidden={!active || undefined}
      inert={!active}
    >
      <canvas className={live ? 'is-ready' : ''} ref={canvas} aria-hidden="true" />
      <span ref={rackLabel} className="showroom-rack-label" hidden aria-hidden="true" />
      <div
        className="showroom-stations"
        hidden={!live || Boolean(station) || Boolean(rack) || travelling}
      >
        {stations.map((item, i) => (
          <button
            key={item.name}
            type="button"
            className="showroom-station"
            aria-label={`${item.name} — Please ! Have a seat`}
            ref={(el) => {
              markers.current[i] = el;
            }}
            onClick={() => travelTo(item)}
          >
            <span className="showroom-label">{item.name}</span>
            <span className="showroom-sit">
              <Chair weight="light" />
              <span>
                Please ! <br />
                Have a seat
              </span>
            </span>
          </button>
        ))}
      </div>
      {travelling ? null : station ? (
        <div className="showroom-seated">
          <div className="showroom-label" aria-live="polite" aria-atomic="true">
            {station.name}{' '}
            <span>
              {index + 1} / {station.count}
            </span>
            <span className="showroom-key-hint">
              {index === 0
                ? (selectedProduct?.name ?? 'Sample model')
                : station.shapes[index - 1] + ' placeholder'}
            </span>
          </div>
          {selectedProduct && <DesignCard product={selectedProduct} visible={index === 0} />}
          <span className="showroom-turn">
            Drag to rotate<span className="showroom-key-hint"> or use A and D</span>
          </span>
          <div className="showroom-arrows">
            <button type="button" aria-label="Previous piece" onClick={() => step(-1)}>
              <CaretLeft />
            </button>
            <button type="button" aria-label="Next piece" onClick={() => step(1)}>
              <CaretRight />
            </button>
          </div>
          <button
            type="button"
            ref={standButton}
            className="showroom-enter"
            onClick={() => travelTo(null)}
          >
            <ArrowsOutCardinal weight="light" /> {rack ? 'Back to rack' : 'Explore showroom'}
          </button>
        </div>
      ) : rack ? (
        <div className="showroom-seated">
          <div className="showroom-label">Select a piece to view in 3D</div>
          <button
            ref={standButton}
            className="showroom-enter"
            type="button"
            onClick={() => focusRack(null)}
          >
            <ArrowsOutCardinal weight="light" /> Explore showroom
          </button>
        </div>
      ) : (
        <div className="showroom-controls">
          {live && (
            <>
              <div className="showroom-help">
                <span>
                  <MouseSimple weight="light" />
                  Drag to look around
                </span>
              </div>
              <span className="showroom-key-hint">Use the arrow keys to look around.</span>
            </>
          )}
          <button type="button" className="showroom-enter" onClick={onEnter}>
            Explore collections <ArrowRight weight="light" />
          </button>
          {live && (
            <div className="showroom-tools">
              <button
                type="button"
                aria-label="Reset view"
                title="Reset view"
                onClick={() => viewer.current?.reset()}
              >
                <Crosshair weight="light" />
              </button>
              {document.fullscreenEnabled && (
                <button
                  type="button"
                  title={full ? 'Exit fullscreen' : 'Fullscreen'}
                  aria-label={full ? 'Exit fullscreen' : 'Fullscreen'}
                  onClick={toggleScreen}
                >
                  {full ? <CornersIn weight="light" /> : <CornersOut weight="light" />}
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </main>
  );
}
