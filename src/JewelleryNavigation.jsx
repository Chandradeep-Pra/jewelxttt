import { BrandMark } from './components/BrandMark';
import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, CaretDown, X } from '@phosphor-icons/react';
import { getNavigationContent, matchesCategory, navigationCategories } from './navigation';

export function JewelleryNavigation({
  products,
  category,
  onBrowse,
  mobileOpen,
  onMobileClose,
  collapsed,
}) {
  const [openCategory, setOpenCategory] = useState(null);
  const [activeTab, setActiveTab] = useState(0);
  const root = useRef(null);
  const triggers = useRef({});
  const closeTimer = useRef(null);
  const hoverTimer = useRef(null);
  const tabRefs = useRef([]);
  const canHover = (event) =>
    event.pointerType === 'mouse' &&
    window.matchMedia('(min-width: 951px) and (hover: hover)').matches;

  function clearTimers() {
    clearTimeout(closeTimer.current);
    clearTimeout(hoverTimer.current);
  }
  function close() {
    clearTimers();
    setOpenCategory(null);
    setActiveTab(0);
  }
  function open(name) {
    clearTimers();
    if (name !== openCategory) setActiveTab(0);
    setOpenCategory(name);
  }
  function choose(target, ids = null, label = '', filters = null) {
    close();
    onMobileClose();
    const selection =
      ids ??
      products.filter((product) => matchesCategory(product, target)).map((product) => product.id);
    onBrowse(target, selection, label || target, filters);
  }

  useEffect(() => () => clearTimers(), []);
  useEffect(() => {
    close();
  }, [mobileOpen, collapsed]);
  useEffect(() => {
    const media = window.matchMedia('(max-width: 950px)');
    const reset = () => {
      close();
      onMobileClose();
    };
    media.addEventListener('change', reset);
    return () => media.removeEventListener('change', reset);
  }, [onMobileClose]);
  useEffect(() => {
    if (!openCategory) return;
    const outside = (event) => {
      if (
        !root.current?.contains(event.target) &&
        !event.target.closest('[aria-controls="jewellery-navigation"]')
      ) {
        close();
        onMobileClose();
      }
    };
    const escape = (event) => {
      if (event.key !== 'Escape') return;
      const name = openCategory;
      const focusWasInside = root.current?.contains(document.activeElement);
      close();
      if (name && focusWasInside) triggers.current[name]?.focus();
      else if (mobileOpen) {
        onMobileClose();
        document.querySelector('[aria-controls="jewellery-navigation"]')?.focus();
      }
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [openCategory, mobileOpen, onMobileClose]);

  const content = openCategory ? getNavigationContent(openCategory, products) : null;
  const currentTab = content?.tabs[activeTab] ?? content?.tabs[0];

  return (
    <div
      id="jewellery-navigation"
      ref={root}
      className="jewellery-navigation"
      onPointerEnter={() => clearTimeout(closeTimer.current)}
      onPointerLeave={(event) => {
        clearTimeout(hoverTimer.current);
        if (canHover(event) && !root.current?.contains(document.activeElement)) {
          closeTimer.current = setTimeout(close, 220);
        }
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) close();
      }}
    >
      <nav className="jewellery-nav-row" aria-label="Jewellery categories">
        {navigationCategories.map((name, index) => (
          <React.Fragment key={name}>
            <button
              className={`nav-category${openCategory === name ? ' is-open' : ''}${category === name ? ' is-current' : ''}`}
              id={`jewellery-trigger-${index}`}
              ref={(element) => {
                triggers.current[name] = element;
              }}
              aria-expanded={openCategory === name}
              aria-controls={openCategory === name ? 'jewellery-panel' : undefined}
              onPointerEnter={(event) => {
                if (!canHover(event)) return;
                clearTimers();
                hoverTimer.current = setTimeout(() => open(name), 110);
              }}
              onFocus={clearTimers}
              onClick={() => {
                if (openCategory === name) close();
                else open(name);
              }}
              onKeyDown={(event) => {
                if (event.key === 'ArrowDown') {
                  event.preventDefault();
                  open(name);
                  requestAnimationFrame(() => tabRefs.current[0]?.focus());
                } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
                  event.preventDefault();
                  const next =
                    (index + (event.key === 'ArrowRight' ? 1 : -1) + navigationCategories.length) %
                    navigationCategories.length;
                  triggers.current[navigationCategories[next]]?.focus();
                  if (openCategory) open(navigationCategories[next]);
                }
              }}
            >
              <img src={`/assets/${getNavigationContent(name, products).image}`} alt="" />
              <span>{name}</span>
            </button>
            {openCategory === name && (
              <section
                className="mega-menu"
                id="jewellery-panel"
                aria-labelledby={`jewellery-trigger-${index}`}
                onPointerEnter={clearTimers}
              >
                <div className="mega-menu-heading">
                  <button
                    className="icon"
                    aria-label="Close jewellery panel"
                    onClick={() => {
                      close();
                      triggers.current[name]?.focus();
                    }}
                  >
                    <X />
                  </button>
                </div>
                <div className="mega-menu-body">
                  <div
                    className="mega-tabs"
                    role="tablist"
                    aria-label={`Explore ${name}`}
                    aria-orientation="vertical"
                  >
                    {content.tabs.map((tab, tabIndex) => (
                      <button
                        key={tab.label}
                        ref={(element) => {
                          tabRefs.current[tabIndex] = element;
                        }}
                        id={`jewellery-tab-${tabIndex}`}
                        role="tab"
                        aria-selected={activeTab === tabIndex}
                        aria-controls="jewellery-tab-content"
                        tabIndex={activeTab === tabIndex ? 0 : -1}
                        onClick={() => setActiveTab(tabIndex)}
                        onKeyDown={(event) => {
                          let next;
                          if (event.key === 'ArrowDown')
                            next = (tabIndex + 1) % content.tabs.length;
                          if (event.key === 'ArrowUp')
                            next = (tabIndex - 1 + content.tabs.length) % content.tabs.length;
                          if (event.key === 'Home') next = 0;
                          if (event.key === 'End') next = content.tabs.length - 1;
                          if (next !== undefined) {
                            event.preventDefault();
                            setActiveTab(next);
                            tabRefs.current[next]?.focus();
                          }
                        }}
                      >
                        {tab.label}
                        <ArrowRight weight="light" />
                      </button>
                    ))}
                  </div>
                  <div
                    className="mega-content"
                    id="jewellery-tab-content"
                    role="tabpanel"
                    aria-labelledby={`jewellery-tab-${activeTab}`}
                  >
                    <div className="mega-content-heading">
                      <p>
                        {activeTab === 0
                          ? name === 'All Jewellery'
                            ? 'Find your kind of precious'
                            : `Discover ${name.toLowerCase()}`
                          : `Shop by ${currentTab.label.toLowerCase()}`}
                      </p>
                      <span>
                        {currentTab.entries.length}{' '}
                        {currentTab.label === 'Price'
                          ? 'price bands'
                          : currentTab.entries.length === 1
                            ? 'edit'
                            : 'edits'}
                      </span>
                    </div>
                    {currentTab.note && (
                      <p className="mega-price-note" id="sample-price-note">
                        {currentTab.note}
                      </p>
                    )}
                    <div className={`mega-entries ${currentTab.layout}`}>
                      {currentTab.entries.map((entry) => (
                        <button
                          className="mega-entry"
                          key={entry.label}
                          disabled={entry.disabled}
                          aria-describedby={entry.samplePrice ? 'sample-price-note' : undefined}
                          onClick={() =>
                            choose(
                              entry.category,
                              entry.ids,
                              activeTab === 0 ? '' : `${entry.label} · ${name}`,
                              entry.filters,
                            )
                          }
                        >
                          <img src={`/assets/${entry.image}`} alt="" />
                          <span>{entry.label}</span>
                          <ArrowRight weight="light" />
                          {entry.samplePrice && (
                            <small>
                              {entry.disabled
                                ? 'No designs'
                                : `${entry.ids.length} ${entry.ids.length === 1 ? 'design' : 'designs'}`}
                            </small>
                          )}
                        </button>
                      ))}
                    </div>
                    <div className="mega-view-all">
                      <BrandMark />
                      <div>
                        <strong>
                          {name === 'All Jewellery'
                            ? 'Every piece has a story'
                            : `Your ${name.toLowerCase()} story starts here`}
                        </strong>
                        <p>
                          {content.count} {content.count === 1 ? 'design' : 'designs'}, crafted with
                          a little heritage.
                        </p>
                      </div>
                      <button onClick={() => choose(name)}>
                        View all <ArrowRight />
                      </button>
                    </div>
                  </div>
                  <aside className="mega-feature">
                    <button
                      className="mega-feature-image"
                      onClick={() => choose(name)}
                      aria-label={`Explore ${name.toLowerCase()}`}
                    >
                      <img src={`/assets/${content.image}`} alt={content.description} />
                    </button>
                    <h3>{content.title}</h3>
                    <button className="text-link" onClick={() => choose(name)}>
                      Explore this piece <ArrowRight weight="light" />
                    </button>
                  </aside>
                </div>
              </section>
            )}
          </React.Fragment>
        ))}
      </nav>
    </div>
  );
}
