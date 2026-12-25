import { BrandMark } from './BrandMark';
import { FilmAttribution } from './ShowcaseFilm';
import { ArrowRight } from '@phosphor-icons/react';
import { categories as defaultCategories } from '../data/catalogue';
import { defaultCategoryHeading, defaultStory, defaultFooter } from '../data/homepage';

export function CategorySection({
  category,
  onBrowse,
  items = defaultCategories,
  title = defaultCategoryHeading,
}) {
  return (
    <section className="categories">
      <div className="section-heading">
        <h2>
          {title} <BrandMark />
        </h2>
        <button className="text-link" onClick={() => onBrowse()}>
          View all <ArrowRight />
        </button>
      </div>
      <div className="category-grid">
        {items.map(([name, img, id]) => (
          <button
            key={id ?? name}
            className={'category ' + (category === name ? 'selected' : '')}
            onClick={() => onBrowse(name, id)}
          >
            <img
              src={
                img
                  ? img.startsWith('/') || img.startsWith('data:image/')
                    ? img
                    : '/assets/' + img
                  : undefined
              }
              alt={name + ' collection'}
              loading="eager"
            />
            <span>{name}</span>
          </button>
        ))}
      </div>
    </section>
  );
}
export function StorySection({ onBrowse, content = defaultStory }) {
  return (
    <section className="story">
      <h2>
        {content.heading[0]}
        {content.heading[1] && (
          <>
            <br />
            {content.heading[1]}
          </>
        )}
      </h2>
      <p>
        {content.description[0]}
        {content.description[1] && (
          <>
            <br />
            {content.description[1]}
          </>
        )}
      </p>
      <button className="text-link" onClick={() => onBrowse(content.category)}>
        {content.action} <ArrowRight />
      </button>
    </section>
  );
}
export function AppFooter({ onEnquire, content = defaultFooter, film }) {
  return (
    <footer>
      <div className="footer-brand">
        {content.brand}
        <small>{content.subtitle}</small>
      </div>
      <p>{content.tagline}</p>
      <button onClick={onEnquire}>
        {content.action} <ArrowRight />
      </button>
      <details className="demo-note">
        <summary>{content.note}</summary>
        {film?.enabled === false ? null : film?.url ? film.credit : <FilmAttribution />}
      </details>
    </footer>
  );
}
