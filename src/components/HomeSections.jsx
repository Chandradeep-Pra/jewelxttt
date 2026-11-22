import { ArrowRight, FlowerLotus } from '@phosphor-icons/react';
import { categories } from '../data/catalogue';

export function CategorySection({ category, onBrowse }) {
  return (
    <section className="categories">
      <div className="section-heading">
        <h2>
          What catches your eye? <FlowerLotus weight="thin" />
        </h2>
        <button className="text-link" onClick={() => onBrowse()}>
          View all <ArrowRight />
        </button>
      </div>
      <div className="category-grid">
        {categories.map(([name, img]) => (
          <button
            key={name}
            className={'category ' + (category === name ? 'selected' : '')}
            onClick={() => onBrowse(name)}
          >
            <img src={'/assets/' + img} alt={name + ' collection'} loading="eager" />
            <span>{name}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
export function StorySection({ onBrowse }) {
  return (
    <section className="story">
      <h2>
        Rooted in tradition.
        <br />
        Made for your story.
      </h2>
      <p>
        From a little everyday joy to the celebrations of a lifetime,
        <br />
        find jewellery that becomes a part of you.
      </p>
      <button className="text-link" onClick={() => onBrowse('Bridal')}>
        Explore our bridal edit <ArrowRight />
      </button>
    </section>
  );
}
export function AppFooter({ onEnquire }) {
  return (
    <footer>
      <div className="footer-brand">
        RAJWADA<small>JEWELLERS</small>
      </div>
      <p>Indian heritage. Your story.</p>
      <button onClick={onEnquire}>
        Let’s find your perfect piece <ArrowRight />
      </button>
      <small className="demo-note">
        Design preview · Illustrative collection and sample pricing
      </small>
    </footer>
  );
}
