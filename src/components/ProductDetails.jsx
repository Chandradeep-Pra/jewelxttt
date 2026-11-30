import { useRef } from 'react';
import { CaretDown } from '@phosphor-icons/react';
import { PriceBreakup } from './PriceBreakup';

export function ProductDetails({
  estimate,
  estimateLoading,
  product,
  activeTab,
  onTabChange,
  sectionRef,
  priceTabRef,
  onCalculator,
  onEnquire,
}) {
  const tabs = useRef([]);
  const sections = [
    { key: 'details', label: 'Product Details' },
    { key: 'price', label: 'Price Breakup' },
  ];
  return (
    <section
      className="product-page-details"
      aria-labelledby="product-details-title"
      ref={sectionRef}
    >
      <div className="product-details-heading">
        <h2 id="product-details-title">Get to know your piece</h2>
        <span className="featured-emerald-rule" aria-hidden="true" />
      </div>
      <div className="product-detail-tabs" role="tablist" aria-label="Jewellery details">
        {sections.map((section, index) => (
          <button
            type="button"
            role="tab"
            key={section.key}
            id={`product-tab-${section.key}`}
            aria-controls={`product-panel-${section.key}`}
            aria-selected={activeTab === section.key}
            tabIndex={activeTab === section.key ? 0 : -1}
            ref={(element) => {
              tabs.current[index] = element;
              if (section.key === 'price') priceTabRef.current = element;
            }}
            onClick={() => onTabChange(section.key)}
            onKeyDown={(event) => {
              let next;
              if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') next = 1 - index;
              if (event.key === 'Home') next = 0;
              if (event.key === 'End') next = 1;
              if (next !== undefined) {
                event.preventDefault();
                onTabChange(sections[next].key);
                tabs.current[next]?.focus();
              }
            }}
          >
            {section.label}
          </button>
        ))}
      </div>
      <div
        className="product-detail-panel"
        id="product-panel-details"
        role="tabpanel"
        aria-labelledby="product-tab-details"
        hidden={activeTab !== 'details'}
        tabIndex={0}
      >
        <div className="product-specifications">
          <details open>
            <summary>
              Metal & weight <CaretDown aria-hidden="true" />
            </summary>
            <dl>
              <div>
                <dt>Metal & purity</dt>
                <dd>{product.metal}</dd>
              </div>
              <div>
                <dt>Approx. catalogue weight</dt>
                <dd>{product.weight} g</dd>
              </div>
            </dl>
          </details>
          <details>
            <summary>
              Design details <CaretDown aria-hidden="true" />
            </summary>
            <dl>
              <div>
                <dt>Design reference</dt>
                <dd>RJ-{String(product.id).padStart(3, '0')}</dd>
              </div>
              <div>
                <dt>Category</dt>
                <dd>{product.category}</dd>
              </div>
            </dl>
            <p>For dimensions, fit, and available sizes, enquire about this design.</p>
          </details>
          <details>
            <summary>
              Description <CaretDown aria-hidden="true" />
            </summary>
            <p>{product.description}</p>
          </details>
        </div>
      </div>
      <div
        className="product-detail-panel"
        id="product-panel-price"
        role="tabpanel"
        aria-labelledby="product-tab-price"
        hidden={activeTab !== 'price'}
        tabIndex={0}
      >
        <PriceBreakup
          product={product}
          estimate={estimate}
          loading={estimateLoading}
          onCalculator={onCalculator}
          onEnquire={onEnquire}
        />
      </div>
    </section>
  );
}
