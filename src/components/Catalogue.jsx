import { ArrowRight, WhatsappLogo } from '@phosphor-icons/react';
import { FeaturedCollections } from './FeaturedCollections';
import { CategoryResults } from './CategoryResults';
import { defaultEnquiry } from '../data/homepage';

export function EnquiryRow({ onEnquire, label = defaultEnquiry }) {
  return (
    <div className="enquiry-row">
      <button className="whatsapp" onClick={onEnquire}>
        <WhatsappLogo weight="fill" /> {label} <ArrowRight />
      </button>
    </div>
  );
}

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
      <EnquiryRow onEnquire={onEnquire} />
    </section>
  );
}
