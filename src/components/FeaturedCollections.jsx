import { ArrowRight, Camera, Scales } from '@phosphor-icons/react';
import { useLayoutEffect, useRef } from 'react';
import './FeaturedCollections.css';

const collections = [
  { name: 'Bridal Polki', category: 'Bridal', image: 'necklace.png' },
  { name: 'Gold Heirlooms', category: 'Gold', image: 'bangles.png' },
  { name: 'Everyday Silver', category: 'Silver', image: 'silver.png' },
];

export function FeaturedCollections({
  onOpenCollection,
  returnPosition,
  onRestored,
  onRates,
  onTryOn,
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
          Pieces to fall in love with
        </h2>
        <span className="featured-emerald-rule" aria-hidden="true" />
      </div>

      <ul className="featured-collection-grid" aria-label="Featured collections" ref={rail}>
        {collections.map(({ name, category, image }) => (
          <li key={category}>
            <button
              className="featured-collection"
              ref={(element) => {
                tiles.current[category] = element;
              }}
              aria-label={`Explore ${name} collection`}
              onClick={() => openCollection(category, name)}
            >
              <span className="featured-collection-image">
                <img src={`/assets/${image}`} alt="" loading="lazy" />
              </span>
              <span className="featured-collection-caption">{name}</span>
            </button>
          </li>
        ))}
      </ul>

      <div className="tools featured-utilities">
        <button onClick={onRates}>
          <Scales /> Gold & silver rates <ArrowRight />
        </button>
        <button onClick={onTryOn}>
          <Camera /> Virtual Try-On <ArrowRight />
        </button>
      </div>
    </div>
  );
}
