import { ArrowRight } from '@phosphor-icons/react';
import { formatMetalRate, formatRateDate, formatRateTime, rateIsStale } from '../metalRates';
import './MetalRates.css';

function quoteText(metal, loading, key) {
  return metal.quote
    ? formatMetalRate(metal.quote.perGram * (key === 'gold' ? 22 / 24 : 1))
    : loading
      ? 'Loading…'
      : 'Unavailable';
}

export function MetalRateStrip({ rates, onOpen }) {
  const quotes = [rates.gold, rates.silver];
  const timestamps = quotes.filter((metal) => metal.quote).map((metal) => metal.quote.updatedAt);
  const updated = timestamps.length ? Math.min(...timestamps) : null;
  const stale = quotes.some((metal) => rateIsStale(metal.quote, metal.failed, rates.now));
  const incomplete = quotes.some((metal) => !metal.quote);
  const status = stale
    ? 'Last known rates'
    : rates.loading
      ? 'Loading rates'
      : !timestamps.length
        ? 'Rates unavailable'
        : incomplete
          ? 'Rates partly unavailable'
          : 'Updated';
  return (
    <button
      className="metal-rate-strip"
      type="button"
      onClick={onOpen}
      aria-haspopup="dialog"
      aria-label={`Gold and silver reference rates in INR. Gold - 22kt ${quoteText(rates.gold, rates.loading, 'gold')}${rates.gold.quote ? ' per gram' : ''}. Silver ${quoteText(rates.silver, rates.loading, 'silver')}${rates.silver.quote ? ' per gram' : ''}. ${status}. Open rate details.`}
    >
      <span className="metal-rate-context">Reference rates · INR</span>
      <span className="metal-rate-quotes">
        {['gold', 'silver'].map((key) => {
          const metal = rates[key];
          const lastKnown = rateIsStale(metal.quote, metal.failed, rates.now);
          return (
            <span className="metal-rate-quote" key={key}>
              <span className="metal-rate-name">
                {key === 'gold' ? 'Gold - 22kt' : 'Silver'}
                {lastKnown && <span className="metal-rate-marker"> · Last known</span>}
              </span>
              <strong>
                {quoteText(metal, rates.loading, key)}
                {metal.quote && <small>/g</small>}
              </strong>
            </span>
          );
        })}
      </span>
      <span className="metal-rate-updated">
        {updated
          ? `${status} · ${formatRateTime(updated)}`
          : rates.loading
            ? 'Loading rates'
            : 'Rates unavailable'}
        <ArrowRight aria-hidden="true" />
      </span>
    </button>
  );
}

export function MetalRateDetails({ rates }) {
  return (
    <>
      <h2 id="dialog-title">Gold & silver rates</h2>
      <p className="metal-rate-description">Reference rates · INR per gram</p>
      <dl className="metal-rate-details">
        {['gold', 'silver'].map((key) => {
          const metal = rates[key];
          const stale = rateIsStale(metal.quote, metal.failed, rates.now);
          return (
            <div key={key}>
              <dt>{key === 'gold' ? 'Gold - 22kt' : 'Silver'}</dt>
              <dd>
                <strong>{quoteText(metal, rates.loading, key)}</strong>
                {metal.quote && (
                  <small>
                    {stale ? 'Last known' : 'Updated'} · {formatRateDate(metal.quote.updatedAt)}
                    <br />
                    {formatRateTime(metal.quote.updatedAt)}
                  </small>
                )}
              </dd>
            </div>
          );
        })}
      </dl>
      <p className="fine metal-rate-source">
        Source:{' '}
        <a href="https://gold-api.com/" target="_blank" rel="noreferrer">
          Gold-API.com
        </a>
        . International market reference converted to INR per gram. Local jewellery quotes may
        differ.
      </p>
    </>
  );
}
