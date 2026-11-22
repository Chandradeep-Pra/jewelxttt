import { ArrowRight, WhatsappLogo } from '@phosphor-icons/react';
import { FeaturedCollections } from './FeaturedCollections';
import { CategoryResults } from './CategoryResults';

export function Catalogue({
  catalogueRef,
  wishOnly,
  search,
  navigationTitle,
  category,
  isHome,
  designs,
  resultCount,
  sort,
  onSort,
  onBrowse,
  onOpenCollection,
  onBackToCollections,
  collectionReturn,
  onCollectionRestored,
  samplePriceFilter,
  filters,
  wishlist,
  onDetail,
  onToggleWishlist,
  onRates,
  onTryOn,
  onEnquire,
}) {
  return (
    <section
      className={`catalogue ${isHome ? 'catalogue--featured' : 'catalogue--results'}`}
      id="catalogue"
      ref={catalogueRef}
      tabIndex={-1}
      aria-label={isHome ? 'Featured jewellery collections' : 'Jewellery catalogue'}
    >
      {isHome ? (
        <FeaturedCollections
          onOpenCollection={onOpenCollection}
          returnPosition={collectionReturn}
          onRestored={onCollectionRestored}
          onRates={onRates}
          onTryOn={onTryOn}
        />
      ) : (
        <CategoryResults
          category={category}
          navigationTitle={navigationTitle}
          search={search}
          wishOnly={wishOnly}
          designs={designs}
          resultCount={resultCount}
          sort={sort}
          onSort={onSort}
          onBrowse={onBrowse}
          onBackToCollections={onBackToCollections}
          samplePriceFilter={samplePriceFilter}
          filters={filters}
          wishlist={wishlist}
          onDetail={onDetail}
          onToggleWishlist={onToggleWishlist}
          onRates={onRates}
          onTryOn={onTryOn}
        />
      )}
      <div className="enquiry-row">
        <button className="whatsapp" onClick={onEnquire}>
          <WhatsappLogo weight="fill" /> Enquire on WhatsApp <ArrowRight />
        </button>
      </div>
    </section>
  );
}
