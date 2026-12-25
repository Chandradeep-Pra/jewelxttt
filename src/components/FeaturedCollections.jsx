import { ArrowRight, Camera, Scales } from '@phosphor-icons/react';
import { useLayoutEffect, useRef } from 'react';
import './FeaturedCollections.css';

import { defaultCollections, defaultCollectionsHeading, defaultUtilities } from '../data/homepage';

export function FeaturedUtilities({ onRates, onTryOn, labels = defaultUtilities }) {
  return (
    <div className="tools featured-utilities">
      <button onClick={onRates}>
        <Scales /> {labels.rates} <ArrowRight />
      </button>
      <button onClick={onTryOn}>
        <Camera /> {labels.tryOn} <ArrowRight />
      </button>
    </div>
  );
}

export function FeaturedCollections({
  onOpenCollection,
  returnPosition,
  onRestored,
  onRates,
  onTryOn,
  collections = defaultCollections,
  title = defaultCollectionsHeading,
  showUtilities = true,
}) {
  const rail = useRef(null);
  const heading = useRef(null);
  const tiles = useRef({});

  useLayoutEffect(() => {
    if (!returnPosition?.restore) return;

    rail.current.scrollLeft = returnPosition.scrollLeft;
    const target = tiles.current[returnPosition.category] ?? heading.current;
    target.focus({ preventScroll: true });

    const section = rail.current.closest('.catalogue');
    window.scrollTo({
      top: section.getBoundingClientRect().top + window.scrollY - returnPosition.sectionTop,
      behavior: 'auto',
    });
    onRestored();
  }, [returnPosition, onRestored]);

  const openCollection = (category, name) => {
    onOpenCollection(category, name, {
      scrollLeft: rail.current.scrollLeft,
      sectionTop: rail.current.closest('.catalogue').getBoundingClientRect().top,
    });
  };

  return (
    <div className="featured-collections">
      <div className="featured-heading">
        <h2 id="featured-collections-title" ref={heading} tabIndex={-1}>
          {title}
        </h2>
        <span className="featured-emerald-rule" aria-hidden="true" />
      </div>

      <ul className="featured-collection-grid" aria-label="Featured collections" ref={rail}>
        {collections.map(({ id, name, category, image }) => (
          <li key={id || category}>
            <button
              className="featured-collection"
              ref={(element) => {
                tiles.current[category] = element;
              }}
              aria-label={`Explore ${name} collection`}
              onClick={() => openCollection(category, name)}
            >
              <span className="featured-collection-image">
                <img
                  src={
                    image.startsWith('/') || image.startsWith('data:image/')
                      ? image
                      : `/assets/${image}`
                  }
                  alt=""
                  loading="lazy"
                />
              </span>
              <span className="featured-collection-caption">{name}</span>
            </button>
          </li>
        ))}
      </ul>

      {showUtilities && <FeaturedUtilities onRates={onRates} onTryOn={onTryOn} />}
    </div>
  );
}
