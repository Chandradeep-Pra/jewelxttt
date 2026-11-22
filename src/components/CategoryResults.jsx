import {
  ArrowLeft,
  ArrowRight,
  Camera,
  CaretDown,
  CaretRight,
  Heart,
  Scales,
  Funnel,
  X,
} from '@phosphor-icons/react';
import { useRef } from 'react';
import { ProductCard } from './ProductCard';
import { FilterDrawer } from './FilterDrawer';
import './CategoryResults.css';

export function CategoryResults({
  category,
  navigationTitle,
  search,
  wishOnly,
  designs,
  resultCount,
  sort,
  onSort,
  onBrowse,
  onBackToCollections,
  samplePriceFilter,
  filters,
  wishlist,
  onDetail,
  onToggleWishlist,
  onRates,
  onTryOn,
}) {
  const filterButton = useRef(null);
  const hasFilters = filters.chips.length > 0;
  const title = wishOnly
    ? 'Your little treasures'
    : search
      ? 'Find your next favourite'
      : navigationTitle || category;
  const breadcrumb = wishOnly ? 'Saved designs' : search ? 'Search results' : title;
  const description = wishOnly
    ? 'The designs you’ve saved, all in one place.'
    : search
      ? `Designs matching “${search}”`
      : '';

  return (
    <>
      <nav className="category-breadcrumbs" aria-label="Breadcrumb">
        <ol>
          <li>
            <button className="text-link collection-back" onClick={onBackToCollections}>
              <ArrowLeft aria-hidden="true" /> Back to collections
            </button>
          </li>
          <li aria-hidden="true">
            <CaretRight />
          </li>
          <li aria-current="page">{breadcrumb}</li>
        </ol>
      </nav>

      <div className="category-results">
        <div className="category-results-heading">
          <div className="category-title-row">
            <h2 id="catalogue-results-title">{title}</h2>
            <span className="category-result-count" role="status">
              {resultCount} {resultCount === 1 ? 'design' : 'designs'}
            </span>
          </div>
          {description && <p className="category-description">{description}</p>}
          <span className="featured-emerald-rule category-emerald-rule" aria-hidden="true" />
        </div>

        <div className="category-toolbar">
          <div className="category-filter-tools">
            <button
              className={`category-filter-button${hasFilters ? ' has-filters' : ''}`}
              ref={filterButton}
              onClick={filters.show}
              aria-label={`Filter jewellery, ${filters.chips.length} active filters`}
              aria-haspopup="dialog"
              aria-expanded={filters.open}
              aria-controls={filters.open ? 'catalogue-filter-drawer' : undefined}
            >
              <Funnel aria-hidden="true" />
              <span className="filter-button-label">Filter</span>
              {hasFilters && (
                <span className="filter-count" aria-hidden="true">
                  {filters.chips.length}
                </span>
              )}
            </button>
            <button className="category-all" onClick={() => onBrowse()}>
              <ArrowLeft aria-hidden="true" /> All jewellery
            </button>
          </div>
          <label className="category-sort">
            <span className="category-sort-label">Sort by</span>
            <select
              aria-label="Sort jewellery"
              value={sort}
              onChange={(event) => onSort(event.target.value)}
            >
              <option value="featured">Featured</option>
              <option value="az">Name: A–Z</option>
              <option value="weight">Weight: low to high</option>
            </select>
            <CaretDown aria-hidden="true" />
          </label>
        </div>

        {hasFilters && (
          <div className="category-applied-filters" aria-label="Applied filters" role="group">
            {filters.chips.map((chip) => (
              <button
                className="applied-filter-chip"
                key={`${chip.key}-${chip.value}`}
                aria-label={`Remove ${chip.group}: ${chip.label}`}
                onClick={() => filters.remove(chip.key, chip.value)}
              >
                <span>{chip.label}</span>
                <X aria-hidden="true" />
              </button>
            ))}
            <button className="applied-filter-clear" onClick={filters.clear}>
              Clear all filters
            </button>
          </div>
        )}

        {designs.length > 0 && (
          <p className="category-estimate-summary">
            {samplePriceFilter ? 'Designs in your selected sample budget. ' : ''}
            Sample estimates only · not live quotations.
          </p>
        )}

        <div className="product-grid">
          {designs.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              saved={wishlist.includes(product.id)}
              onDetail={onDetail}
              onToggleWishlist={onToggleWishlist}
            />
          ))}
        </div>

        {!designs.length && (
          <div className="empty">
            <Heart size={32} aria-hidden="true" />
            <h3>
              {hasFilters
                ? 'No designs match these filters'
                : wishOnly
                  ? 'A collection of your own'
                  : 'No matching designs'}
            </h3>
            <p>
              {hasFilters
                ? 'Adjust your choices or clear the filters to see this collection again.'
                : wishOnly
                  ? 'Tap the heart on a piece you love to save it here.'
                  : 'Try another search or explore all our jewellery.'}
            </p>
            <button className="primary" onClick={hasFilters ? filters.clear : () => onBrowse()}>
              {hasFilters ? 'Clear filters' : 'Explore jewellery'} <ArrowRight aria-hidden="true" />
            </button>
          </div>
        )}

        {designs.length > 0 && (
          <p className="category-pricing-note">
            Estimates include sample making charges and tax. Stones and additional wastage are
            excluded; final quotes vary.
          </p>
        )}

        <div className="tools category-services">
          <button onClick={onRates}>
            <Scales aria-hidden="true" /> Gold & silver rates <ArrowRight aria-hidden="true" />
          </button>
          <button onClick={onTryOn}>
            <Camera aria-hidden="true" /> Virtual Try-On <ArrowRight aria-hidden="true" />
          </button>
        </div>
      </div>
      {filters.open && (
        <FilterDrawer
          scope={filters.scope}
          applied={filters.applied}
          onApply={filters.replace}
          onClose={filters.close}
          openerRef={filterButton}
        />
      )}
    </>
  );
}
