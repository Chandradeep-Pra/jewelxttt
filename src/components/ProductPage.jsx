import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  CaretRight,
  Heart,
  MagnifyingGlassPlus,
  Scales,
} from '@phosphor-icons/react';
import { calculatorSelectionFor, getLiveCalculatorPrice } from '../livePricing';
import { formatCurrency } from '../utils/formatCurrency';
import { ProductImageZoom } from './ProductImageZoom';
import { ProductDetails } from './ProductDetails';
import './ProductPage.css';

export function ProductPage({
  rates,
  product,
  saved,
  onBack,
  onSave,
  onEnquire,
  onCalculator,
  onTryOn,
}) {
  const [zoom, setZoom] = useState(false);
  const [detailTab, setDetailTab] = useState('details');
  const detailsSection = useRef(null);
  const priceTab = useRef(null);
  const showPriceBreakup = () => {
    setDetailTab('price');
    requestAnimationFrame(() => {
      detailsSection.current?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
          ? 'instant'
          : 'smooth',
        block: 'start',
      });
      priceTab.current?.focus({ preventScroll: true });
    });
  };
  const [mainEnquiryVisible, setMainEnquiryVisible] = useState(false);
  const mainEnquiry = useRef(null);
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        setMainEnquiryVisible(entry.isIntersecting && entry.intersectionRatio === 1);
      },
      { threshold: [0, 1] },
    );
    observer.observe(mainEnquiry.current);
    return () => observer.disconnect();
  }, []);
  const code = `RJ-${String(product.id).padStart(3, '0')}`;
  const { metal, purity } = calculatorSelectionFor(product.metal);
  const estimate = getLiveCalculatorPrice(product.weight, metal, purity, rates);
  const amount = estimate
    ? formatCurrency(estimate.totalRupees)
    : rates.loading
      ? 'Loading estimate…'
      : 'Estimate unavailable';

  return (
    <main className="product-page">
      <nav className="product-breadcrumb" aria-label="Breadcrumb">
        <ol>
          <li>
            <button onClick={onBack}>
              <ArrowLeft aria-hidden="true" /> Back to designs
            </button>
          </li>
          <li aria-hidden="true">
            <CaretRight />
          </li>
          <li aria-current="page">{product.name}</li>
        </ol>
      </nav>
      <div className="product-page-layout">
        <div className="product-page-title">
          <p className="product-page-code">THE RANASARIA COLLECTION · {code}</p>
          <h1 id="product-title" tabIndex={-1}>
            {product.name}
          </h1>
          <p
            className="product-page-price"
            aria-label={`Estimated price: ${amount}`}
            aria-live="polite"
          >
            {amount}
          </p>
          <span className="featured-emerald-rule" aria-hidden="true" />
        </div>
        <figure className="product-page-gallery">
          <button
            className="product-photo"
            aria-label={`Zoom photograph of ${product.name}`}
            onClick={() => setZoom(true)}
          >
            <img src={`/assets/${product.image}`} alt={product.name} fetchPriority="high" />
            <span className="product-photo-zoom">
              <MagnifyingGlassPlus aria-hidden="true" /> Explore the details
            </span>
          </button>
        </figure>
        <section className="product-page-overview" aria-label="About this design">
          <h2>
            A little heritage.
            <br />A story of your own.
          </h2>
          <p className="product-page-description">{product.description}</p>
          <dl className="product-page-facts">
            <div>
              <dt>Metal & purity</dt>
              <dd>{product.metal}</dd>
            </div>
            <div>
              <dt>Approx. catalogue weight</dt>
              <dd>{product.weight} g</dd>
            </div>
          </dl>
          <p className="product-page-note">
            Ask us about availability, sizing, and a personalised quote for this piece.
          </p>
          <button className="primary product-main-enquiry" ref={mainEnquiry} onClick={onEnquire}>
            Enquire about this piece <ArrowRight aria-hidden="true" />
          </button>
          <div className="product-page-actions">
            <button onClick={onSave} aria-pressed={saved}>
              <Heart aria-hidden="true" weight={saved ? 'fill' : 'regular'} />
              {saved ? 'Saved design' : 'Save design'}
            </button>
            <button onClick={onTryOn}>
              <Camera aria-hidden="true" />
              Try-on preview
            </button>
            <button onClick={showPriceBreakup}>
              <Scales aria-hidden="true" />
              Estimate price
            </button>
          </div>
        </section>
      </div>
      <ProductDetails
        estimate={estimate}
        estimateLoading={rates.loading}
        product={product}
        activeTab={detailTab}
        onTabChange={setDetailTab}
        sectionRef={detailsSection}
        priceTabRef={priceTab}
        onCalculator={onCalculator}
        onEnquire={onEnquire}
      />
      <aside
        className={`product-enquiry-bar${mainEnquiryVisible ? ' is-redundant' : ''}`}
        aria-label="Design enquiry"
      >
        <div>
          <strong>{estimate ? amount : rates.loading ? 'Loading…' : 'Unavailable'}</strong>
          <span>Estimated price</span>
        </div>
        <p>
          {product.metal}
          <span>{product.weight} g · approx.</span>
        </p>
        <button className="primary" onClick={onEnquire}>
          Enquire <ArrowRight aria-hidden="true" />
        </button>
      </aside>
      {zoom && <ProductImageZoom product={product} onClose={() => setZoom(false)} />}
    </main>
  );
}
