import { ArrowRight, Heart } from '@phosphor-icons/react';
import { samplePriceFor } from '../samplePricing';
import { formatCurrency } from '../utils/formatCurrency';

export function ProductCard({ product, saved, onDetail, onToggleWishlist }) {
  return (
    <article className="product">
      <div className="product-image">
        <button
          className="image-button"
          onClick={() => onDetail(product)}
          aria-label={`View ${product.name}`}
        >
          <img src={'/assets/' + product.image} alt={product.name} loading="lazy" />
        </button>
        <button
          className={'save ' + (saved ? 'saved' : '')}
          aria-label={`${saved ? 'Remove' : 'Save'} ${product.name}`}
          aria-pressed={saved}
          onClick={() => onToggleWishlist(product)}
        >
          <Heart weight={saved ? 'fill' : 'regular'} />
        </button>
      </div>
      <button className="product-name" onClick={() => onDetail(product)}>
        {product.name}
      </button>
      <p className="product-meta">
        {product.metal}
        <span aria-hidden="true">·</span>
        {product.category === 'Earrings' ? 'Jhumkas' : product.category}
      </p>
      <p className="sample-price">
        {formatCurrency(samplePriceFor(product))}
        <small>Sample estimate</small>
      </p>
      <button
        className="product-detail-action"
        aria-label={`View details for ${product.name}`}
        onClick={() => onDetail(product)}
      >
        View details <ArrowRight aria-hidden="true" />
      </button>
    </article>
  );
}
