import { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, MagnifyingGlass, X } from '@phosphor-icons/react';
import { matchesSearch } from '../catalogueSearch';
import { LiquidGlassSurface } from './LiquidGlassSurface';
import './SearchDialog.css';

export function SearchDialog({ products, initialQuery, onClose, onSearch, onChoose }) {
  const [query, setQuery] = useState(initialQuery);
  const dialog = useRef(null);
  const input = useRef(null);
  const matches = products.filter((product) => matchesSearch(product, query));
  useLayoutEffect(() => {
    const opener = document.activeElement;
    const root = document.getElementById('root');
    const previousInert = root.inert;
    const pageOverflow = document.documentElement.style.overflow;
    root.inert = true;
    document.documentElement.style.overflow = 'hidden';
    input.current.focus({ preventScroll: true });
    input.current.select();
    const keydown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
      if (event.key !== 'Tab') return;
      const controls = [...dialog.current.querySelectorAll('button, input')].filter(
        (element) => !element.disabled && element.getClientRects().length,
      );
      const first = controls[0];
      const last = controls.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    const viewport = () =>
      dialog.current?.style.setProperty(
        '--search-viewport-height',
        `${window.visualViewport?.height ?? window.innerHeight}px`,
      );
    viewport();
    window.visualViewport?.addEventListener('resize', viewport);
    document.addEventListener('keydown', keydown);
    return () => {
      document.removeEventListener('keydown', keydown);
      window.visualViewport?.removeEventListener('resize', viewport);
      root.inert = previousInert;
      document.documentElement.style.overflow = pageOverflow;
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, [onClose]);
  return createPortal(
    <div
      className="search-layer"
      onClick={(event) => {
        if (event.currentTarget === event.target) onClose();
      }}
    >
      <section
        className="search-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="search-title"
        ref={dialog}
      >
        <LiquidGlassSurface />
        <div className="search-content">
          <div className="search-dialog-heading">
            <h2 id="search-title">Search jewellery</h2>
            <button className="search-close" aria-label="Close search" onClick={onClose}>
              <X aria-hidden="true" />
            </button>
          </div>
          <form
            className="search-dialog-form"
            role="search"
            onSubmit={(event) => {
              event.preventDefault();
              if (query.trim()) onSearch(query.trim());
            }}
          >
            <div className="search-field">
              <MagnifyingGlass aria-hidden="true" />
              <input
                ref={input}
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                aria-label="Search jewellery"
                placeholder="Search designs, category or metal"
                autoComplete="off"
                spellCheck={false}
              />
              {query && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    setQuery('');
                    input.current.focus();
                  }}
                >
                  <X aria-hidden="true" />
                </button>
              )}
            </div>
            <button className="search-submit" type="submit" disabled={!query.trim()}>
              Search <ArrowRight aria-hidden="true" />
            </button>
          </form>
          <p className="search-result-announcement" role="status">
            {matches.length} matching {matches.length === 1 ? 'design' : 'designs'}
          </p>
          <div className="search-results">
            {matches.length ? (
              <ul aria-label="Matching designs">
                {matches.map((product) => (
                  <li key={product.id}>
                    <button
                      className="search-result"
                      aria-label={`View ${product.name} from search`}
                      onClick={() => onChoose(product, query.trim())}
                    >
                      <img src={`/assets/${product.image}`} alt="" />
                      <span>
                        <strong>{product.name}</strong>
                        <small>{product.metal}</small>
                      </span>
                      <ArrowRight aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="search-empty">
                <p>No matching designs</p>
                <button
                  onClick={() => {
                    setQuery('');
                    input.current.focus();
                  }}
                >
                  Clear search
                </button>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>,
    document.body,
  );
}
