import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Chair,
  CaretLeft,
  CaretRight,
  ArrowRight,
  ArrowsOutCardinal,
  CornersIn,
  CornersOut,
  Crosshair,
  FlowerLotus,
  MouseSimple,
} from '@phosphor-icons/react';
import { samplePriceFor } from '../samplePricing';
import { stations } from './sections';
import './showroom.css';

function DesignCard({ product }) {
  return (
    <aside className="showroom-card" aria-label="Design details">
      <img src={`/assets/${product.image}`} alt={product.name} />
      <div>
        <small>{product.metal}</small>
        <h2>{product.name}</h2>
        <p>
          ₹{samplePriceFor(product).toLocaleString('en-IN')} <span>Sample estimate</span>
        </p>
      </div>
    </aside>
  );
}

function Joystick({ viewer }) {
  function steer(e) {
    const el = e.currentTarget;
    if (!el.hasPointerCapture(e.pointerId)) return;
    const rect = el.getBoundingClientRect();
    const dx = e.clientX - rect.left - rect.width / 2;
    const dy = e.clientY - rect.top - rect.height / 2;
    const scale = Math.max(24, Math.hypot(dx, dy));
    const x = dx / scale,
      y = dy / scale;
    el.firstElementChild.style.transform = `translate(${x * 22}px,${y * 22}px)`;
    viewer.current?.move(x, y);
  }
  return (
    <div
      className="showroom-stick"
      aria-hidden="true"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        steer(e);
      }}
      onPointerMove={steer}
      onLostPointerCapture={(e) => {
        e.currentTarget.firstElementChild.style.transform = '';
        viewer.current?.move(0, 0);
      }}
    >
      <span>
        <ArrowsOutCardinal />
      </span>
    </div>
  );
}

export function Showroom({ onEnter, active }) {
  const canvas = useRef(null);
  const viewer = useRef(null);
  const entrance = useRef(null);
  const [state, setState] = useState('loading');
  const markers = useRef([]);
  const previousSeat = useRef(null);
  const standButton = useRef(null);
  const [station, setStation] = useState(null);
  const [index, setIndex] = useState(0);
  const [full, setFull] = useState(false);
  useEffect(() => {
    let cancelled = false;
    function fallback() {
      if (cancelled) return;
      viewer.current?.dispose();
      viewer.current = null;
      setStation(null);
      setState('static');
    }
    Promise.all([
      import('./visit'),
      document.fonts.load('600 100px "Cormorant Garamond"'),
      document.fonts.load('500 50px "DM Sans"'),
    ])
      .then(([{ visit }]) => {
        if (cancelled) return;
        const lotus = entrance.current.querySelector('svg path').getAttribute('d');
        viewer.current = visit(canvas.current, lotus, fallback, markers.current);
        setState('ready');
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
  }, []);
  useEffect(() => {
    if (active) entrance.current.focus({ preventScroll: true });
  }, [active]);

  useLayoutEffect(() => {
    viewer.current?.seat(station, index);
    if (station && !previousSeat.current) standButton.current?.focus({ preventScroll: true });
    if (!station && previousSeat.current)
      markers.current[stations.indexOf(previousSeat.current)]?.focus({ preventScroll: true });
    previousSeat.current = station;
  }, [station, index]);

  function step(by) {
    setIndex((current) => (current + by + station.count) % station.count);
  }
  function handleKey(e) {
    if (!station || e.altKey || e.metaKey || e.ctrlKey) return;
    if (index === 0 && (e.key === 'a' || e.key === 'd'))
      viewer.current?.rotate(e.key === 'a' ? -0.25 : 0.25);
    else if (e.key === 'ArrowLeft') step(-1);
    else if (e.key === 'ArrowRight') step(1);
    else if (e.key === 'Escape') setStation(null);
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
  return (
    <main
      ref={entrance}
      onKeyDown={handleKey}
      tabIndex={-1}
      className={
        station
          ? index === 0
            ? 'showroom is-seated inspecting'
            : 'showroom is-seated'
          : 'showroom'
      }
      aria-label="Rajwada Jewellers showroom"
      aria-hidden={!active || undefined}
      inert={!active}
    >
      <span hidden>
        <FlowerLotus weight="light" />
      </span>
      <canvas className={live ? 'is-ready' : ''} ref={canvas} aria-hidden="true" />
      <div className="showroom-stations" hidden={!live || Boolean(station)}>
        {stations.map((item, i) => (
          <button
            key={item.name}
            type="button"
            className="showroom-station"
            aria-label={`${item.name} — Please ! Have a seat`}
            ref={(el) => {
              markers.current[i] = el;
            }}
            onClick={() => {
              setIndex(0);
              setStation(item);
            }}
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
      {station ? (
        <div className="showroom-seated">
          <div className="showroom-label" aria-live="polite" aria-atomic="true">
            {station.name}{' '}
            <span>
              {index + 1} / {station.count}
            </span>
            <span className="showroom-key-hint">
              {index === 0 ? station.product.name : station.shapes[index - 1] + ' placeholder'}
            </span>
          </div>
          {index === 0 && (
            <>
              <DesignCard product={station.product} />
              <span className="showroom-turn">
                Drag to rotate<span className="showroom-key-hint"> or use A and D</span>
              </span>
            </>
          )}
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
            onClick={() => setStation(null)}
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
                <span>
                  {['W', 'A', 'S', 'D'].map((key) => (
                    <kbd key={key}>{key}</kbd>
                  ))}{' '}
                  Walk
                </span>
              </div>
              <Joystick viewer={viewer} />
              <span className="showroom-key-hint">
                Use W, A, S and D to walk and arrow keys to look around.
              </span>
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
