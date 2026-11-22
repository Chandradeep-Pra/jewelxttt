import { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, CaretDown, Check, X } from '@phosphor-icons/react';
import {
  createCatalogueFilters,
  filterCatalogue,
  getCatalogueFilterGroups,
  hasCustomPrice,
  toggleCatalogueFilter,
  validatePriceRange,
} from '../catalogueFilters';
import './FilterDrawer.css';

export function FilterDrawer({ scope, applied, onApply, onClose, openerRef }) {
  const [draft, setDraft] = useState(() => createCatalogueFilters(applied));
  const dialog = useRef(null);
  const closeButton = useRef(null);
  const priceError = validatePriceRange(draft);
  const preview = filterCatalogue(scope, draft);
  const groups = getCatalogueFilterGroups(scope, draft);

  useLayoutEffect(() => {
    const app = document.getElementById('root');
    const previousInert = app?.inert;
    const pageOverflow = document.documentElement.style.overflow;
    if (app) app.inert = true;
    document.documentElement.style.overflow = 'hidden';
    closeButton.current?.focus();

    const keyboard = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
      if (event.key === 'Tab') {
        const controls = [...dialog.current.querySelectorAll('button, input, summary')].filter(
          (element) => !element.disabled && element.getClientRects().length,
        );
        const first = controls[0];
        const last = controls.at(-1);
        const outside = !controls.includes(document.activeElement);
        if (event.shiftKey && (document.activeElement === first || outside)) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && (document.activeElement === last || outside)) {
          event.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener('keydown', keyboard);
    return () => {
      document.removeEventListener('keydown', keyboard);
      document.documentElement.style.overflow = pageOverflow;
      if (app) app.inert = previousInert;
      if (openerRef.current?.isConnected) openerRef.current.focus({ preventScroll: true });
    };
  }, [onClose, openerRef]);

  return createPortal(
    <div
      className="filter-layer"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="filter-drawer"
        id="catalogue-filter-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="filter-drawer-title"
        aria-describedby="filter-drawer-help"
        ref={dialog}
      >
        <header className="filter-drawer-header">
          <div>
            <h2 id="filter-drawer-title">Filter by</h2>
            <p id="filter-drawer-help">Choose your details, then show your designs.</p>
          </div>
          <button
            className="filter-close"
            type="button"
            ref={closeButton}
            aria-label="Close filters"
            onClick={onClose}
          >
            <X aria-hidden="true" />
          </button>
        </header>

        <form
          className="filter-form"
          onSubmit={(event) => {
            event.preventDefault();
            if (!priceError) onApply(draft);
          }}
        >
          <div className="filter-scroll">
            {groups.map((group) => (
              <details
                className="filter-group"
                data-group={group.key}
                key={group.key}
                open={group.key === 'priceBands'}
              >
                <summary>
                  <span>{group.label}</span>
                  {group.key === 'priceBands' && hasCustomPrice(draft) ? (
                    <span className="filter-group-selection">Custom budget</span>
                  ) : draft[group.key].length > 0 ? (
                    <span className="filter-group-selection">
                      {draft[group.key].length} selected
                    </span>
                  ) : null}
                  <CaretDown aria-hidden="true" />
                </summary>
                <div className="filter-group-content">
                  <div className="filter-option-grid">
                    {group.entries.map(({ value, count }) => {
                      const selected = draft[group.key].includes(value);
                      const disabled = count === 0 && !selected;
                      return (
                        <label
                          className={`filter-option${selected ? ' is-selected' : ''}${disabled ? ' is-disabled' : ''}`}
                          key={value}
                        >
                          <input
                            type="checkbox"
                            checked={selected}
                            disabled={disabled}
                            aria-label={`${group.label}: ${value}`}
                            onChange={() =>
                              setDraft((previous) =>
                                toggleCatalogueFilter(previous, group.key, value),
                              )
                            }
                          />
                          <span>{value}</span>
                          <small>
                            {count
                              ? `${count} ${count === 1 ? 'design' : 'designs'}`
                              : 'No designs'}
                          </small>
                          {selected && <Check aria-hidden="true" className="filter-option-check" />}
                        </label>
                      );
                    })}
                  </div>

                  {group.key === 'priceBands' && (
                    <>
                      <p className="filter-price-help" id="filter-price-help">
                        Sample estimates only. Choose price bands or enter a custom budget; both
                        custom limits are included.
                      </p>
                      <div className="filter-price-fields">
                        {[
                          ['min', 'Min price', 'No minimum'],
                          ['max', 'Max price', 'No maximum'],
                        ].map(([key, label, placeholder]) => (
                          <label key={key} htmlFor={`filter-price-${key}`}>
                            {label} (₹)
                            <input
                              id={`filter-price-${key}`}
                              type="text"
                              inputMode="decimal"
                              value={draft[key]}
                              placeholder={placeholder}
                              aria-describedby={
                                priceError ? 'filter-price-error' : 'filter-price-help'
                              }
                              aria-invalid={Boolean(priceError)}
                              onChange={(event) =>
                                setDraft((previous) => ({
                                  ...previous,
                                  [key]: event.target.value,
                                  priceBands: [],
                                }))
                              }
                            />
                          </label>
                        ))}
                      </div>
                      {priceError && (
                        <p className="filter-price-error" id="filter-price-error" role="alert">
                          {priceError}
                        </p>
                      )}
                    </>
                  )}
                  {group.entries.length === 0 && (
                    <p className="filter-price-help">No options in this collection.</p>
                  )}
                </div>
              </details>
            ))}
          </div>

          <footer className="filter-drawer-footer">
            <p role="status">
              {priceError
                ? 'Check your price range'
                : `${preview.length} matching ${preview.length === 1 ? 'design' : 'designs'}`}
            </p>
            <div className="filter-footer-actions">
              <button
                type="button"
                className="filter-clear"
                onClick={() => setDraft(createCatalogueFilters())}
              >
                Clear filters
              </button>
              <button type="submit" className="filter-apply" disabled={Boolean(priceError)}>
                Show {preview.length} {preview.length === 1 ? 'design' : 'designs'}
                <ArrowRight aria-hidden="true" />
              </button>
            </div>
          </footer>
        </form>
      </section>
    </div>,
    document.body,
  );
}
