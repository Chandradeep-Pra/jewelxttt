import React, { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ArrowRight, CaretRight, Globe, User, X } from '@phosphor-icons/react';
import { getNavigationContent, matchesCategory, navigationCategories } from './navigation';

export function MobileNavigation({ products, category, onBrowse, onClose, onSignIn, userName }) {
  const [activeCategory, setActiveCategory] = useState(null);
  const root = useRef(null);
  const scrollArea = useRef(null);
  const title = useRef(null);
  const closeButton = useRef(null);
  const categoryButtons = useRef({});
  const listScroll = useRef(0);
  const previousCategory = useRef(null);
  const currentCategory = useRef(activeCategory);
  currentCategory.current = activeCategory;

  useLayoutEffect(() => {
    const opener = document.querySelector('[aria-controls="mobile-jewellery-navigation"]');
    const appRoot = document.getElementById('root');
    const previousInert = appRoot?.inert;
    const bodyOverflow = document.body.style.overflow;
    const pageOverflow = document.documentElement.style.overflow;
    if (appRoot) appRoot.inert = true;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    closeButton.current?.focus();

    const keyboard = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        if (currentCategory.current) setActiveCategory(null);
        else onClose();
      }
      if (event.key === 'Tab') {
        const controls = [
          ...root.current.querySelectorAll('button:not(:disabled), a[href]'),
        ].filter((element) => element.getClientRects().length);
        const first = controls[0];
        const last = controls.at(-1);
        const outsideControls = !controls.includes(document.activeElement);
        if (event.shiftKey && (document.activeElement === first || outsideControls)) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && (document.activeElement === last || outsideControls)) {
          event.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener('keydown', keyboard);
    return () => {
      document.removeEventListener('keydown', keyboard);
      document.body.style.overflow = bodyOverflow;
      document.documentElement.style.overflow = pageOverflow;
      if (appRoot) appRoot.inert = previousInert;
      opener?.focus({ preventScroll: true });
    };
  }, [onClose]);

  useLayoutEffect(() => {
    if (scrollArea.current) {
      scrollArea.current.scrollTop = activeCategory ? 0 : listScroll.current;
    }
    if (activeCategory) title.current?.focus({ preventScroll: true });
    else if (previousCategory.current) {
      categoryButtons.current[previousCategory.current]?.focus({ preventScroll: true });
    }
    previousCategory.current = activeCategory;
  }, [activeCategory]);

  function enterCategory(name) {
    listScroll.current = scrollArea.current?.scrollTop ?? 0;
    setActiveCategory(name);
  }

  function choose(entry, sectionLabel) {
    onClose();
    onBrowse(
      entry.category,
      entry.ids,
      sectionLabel === 'Category' || sectionLabel === 'Designs'
        ? entry.category
        : `${entry.label} · ${activeCategory}`,
      entry.filters ?? null,
    );
  }

  function viewAll() {
    choose(
      {
        category: activeCategory,
        ids: products
          .filter((product) => matchesCategory(product, activeCategory))
          .map((product) => product.id),
      },
      'Category',
    );
  }

  const content = activeCategory ? getNavigationContent(activeCategory, products) : null;
  function filterGroup(tab, index) {
    return (
      <section
        className="mobile-filter-group"
        aria-labelledby={`mobile-filter-${index}`}
        key={tab.label}
      >
        <div className="mobile-filter-heading">
          <h3 id={`mobile-filter-${index}`}>{tab.label}</h3>
          {tab.label === 'Price' && <span>Sample estimates</span>}
        </div>
        <div className="mobile-filter-grid">
          {index === 0 && (
            <button className="mobile-filter-chip" onClick={viewAll}>
              View all
            </button>
          )}
          {tab.entries.map((entry) => (
            <button
              className="mobile-filter-chip"
              key={entry.label}
              disabled={entry.disabled}
              aria-describedby={entry.samplePrice ? 'mobile-sample-price-note' : undefined}
              onClick={() => choose(entry, tab.label)}
            >
              {entry.label}
              {entry.disabled && <small>No designs</small>}
            </button>
          ))}
        </div>
        {tab.note && (
          <p className="mobile-price-note" id="mobile-sample-price-note">
            {tab.note}
          </p>
        )}
      </section>
    );
  }

  return createPortal(
    <section
      className="mobile-navigation"
      id="mobile-jewellery-navigation"
      ref={root}
      role="dialog"
      aria-modal="true"
      aria-labelledby="mobile-navigation-title"
    >
      <div className="mobile-navigation-bar">
        {activeCategory ? (
          <button
            className="mobile-navigation-control"
            aria-label="Back to jewellery categories"
            onClick={() => setActiveCategory(null)}
          >
            <ArrowLeft weight="light" />
          </button>
        ) : (
          <button
            className="mobile-navigation-control"
            aria-label="Sign in to Ranasaria"
            onClick={onSignIn}
          >
            <User weight="light" />
          </button>
        )}
        <h2 id="mobile-navigation-title" ref={title} tabIndex={-1}>
          {activeCategory && <img src={`/assets/${content.image}`} alt="" />}
          {activeCategory || 'Ranasaria'}
        </h2>
        <button
          className="mobile-navigation-control mobile-navigation-close"
          aria-label="Close navigation"
          onClick={onClose}
          ref={closeButton}
        >
          <X weight="light" />
        </button>
      </div>
      <div className="mobile-navigation-scroll" ref={scrollArea}>
        <div className="mobile-navigation-content">
          {activeCategory ? (
            <>
              {filterGroup(content.tabs[0], 0)}
              <button className="mobile-collection-banner" onClick={viewAll}>
                <img src={`/assets/${content.image}`} alt="" />
                <span>
                  <strong>{content.title}</strong>
                  <span>
                    Explore collection <ArrowRight weight="light" />
                  </span>
                </span>
              </button>
              {content.tabs.slice(1).map((tab, index) => filterGroup(tab, index + 1))}
            </>
          ) : (
            <>
              <div className="mobile-welcome-card">
                <img src="/assets/ring.png" alt="" />
                <div>
                  <p className="eyebrow">YOUR OWN LITTLE WORLD</p>
                  <h3>{userName ? `Welcome, ${userName}.` : 'Find your forever piece.'}</h3>
                  <button onClick={onSignIn}>
                    {userName ? 'Your preview profile' : 'Sign in to Ranasaria'}{' '}
                    <ArrowRight weight="light" />
                  </button>
                </div>
              </div>
              <nav className="mobile-category-list" aria-label="Jewellery categories">
                {navigationCategories.map((name) => (
                  <button
                    className={category === name ? 'mobile-category-current' : ''}
                    key={name}
                    ref={(element) => {
                      categoryButtons.current[name] = element;
                    }}
                    aria-controls="mobile-navigation-title"
                    onClick={() => enterCategory(name)}
                  >
                    <img src={`/assets/${getNavigationContent(name, products).image}`} alt="" />
                    <span>{name}</span>
                    <CaretRight weight="light" />
                  </button>
                ))}
              </nav>
              <div className="mobile-currency">
                <Globe weight="light" />
                <span>India</span>
                <strong>INR (₹)</strong>
              </div>
            </>
          )}
        </div>
      </div>
    </section>,
    document.body,
  );
}
