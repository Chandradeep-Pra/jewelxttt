import { ArrowRight, Scales } from '@phosphor-icons/react';
import { sampleRates } from '../samplePricing';
import { formatMetalRate, formatRateDate, formatRateTime } from '../metalRates';
import { formatCurrency, formatPaise } from '../utils/formatCurrency';
import './PriceBreakup.css';

export function PriceBreakup({ product, estimate: price, loading, onCalculator, onEnquire }) {
  const rows = price
    ? [
        {
          key: 'metal',
          label: 'Metal value',
          basis: `${product.metal} · ${price.weight} g × ${formatMetalRate(price.rate)}/g`,
          amount: price.basePaise,
        },
        {
          key: 'stones',
          label: 'Stones',
          basis: 'Stone weight and value are not supplied.',
          amount: null,
        },
        {
          key: 'making',
          label: 'Making charges',
          basis: `Sample ${sampleRates.making * 100}% of metal value`,
          amount: price.makingPaise,
        },
        {
          key: 'subtotal',
          label: 'Subtotal',
          basis: 'Metal + making · excludes stones',
          amount: price.subtotalPaise,
        },
        {
          key: 'tax',
          label: 'Sample tax',
          basis: `${sampleRates.tax * 100}% of subtotal`,
          amount: price.taxPaise,
        },
      ]
    : [];
  const amount = (row) => (row.amount === null ? 'Not estimated' : formatPaise(row.amount));
  return (
    <section className="price-breakup" aria-label={`Estimated price breakup for ${product.name}`}>
      <div className="breakup-intro">
        <p className="breakup-label">Live-rate estimate</p>
        <h3>A clearer picture of price</h3>
        <p>{product.name}</p>
        {price && (
          <p className="breakup-rate-source">
            Gold-API.com · {formatRateDate(price.updatedAt)} · {formatRateTime(price.updatedAt)}
          </p>
        )}
      </div>
      {price ? (
        <div className="breakup-layout">
          <div className="breakup-figures">
            <table className="breakup-table">
              <caption className="breakup-sr-only">
                Estimated components for {product.name}. Stone charges are not included.
              </caption>
              <thead>
                <tr>
                  <th scope="col">Component</th>
                  <th scope="col">Illustrative basis</th>
                  <th scope="col">Estimated amount</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.key} data-component={row.key}>
                    <th scope="row">{row.label}</th>
                    <td>{row.basis}</td>
                    <td>{amount(row)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row" colSpan={2}>
                    Estimated total (rounded)<small>Excludes stones and additional wastage</small>
                  </th>
                  <td>{formatCurrency(price.totalRupees)}</td>
                </tr>
              </tfoot>
            </table>
            <dl className="breakup-mobile">
              {rows.map((row) => (
                <div className="breakup-mobile-row" key={row.key} data-component={row.key}>
                  <dt>{row.label}</dt>
                  <dd className="breakup-mobile-basis">{row.basis}</dd>
                  <dd className="breakup-mobile-amount">{amount(row)}</dd>
                </div>
              ))}
              <div className="breakup-mobile-total">
                <dt>
                  Estimated total (rounded)<small>Excludes stones and additional wastage</small>
                </dt>
                <dd>{formatCurrency(price.totalRupees)}</dd>
              </div>
            </dl>
          </div>
          <figure className="breakup-design">
            <img src={`/assets/${product.image}`} alt={product.name} loading="lazy" />
            <figcaption>
              {product.name}
              <span>
                {product.metal} · RJ-{String(product.id).padStart(3, '0')}
              </span>
            </figcaption>
          </figure>
        </div>
      ) : (
        <p className="breakup-rate-status" role="status">
          {loading
            ? 'Loading live estimate…'
            : 'A current metal rate is unavailable. Please enquire for a quote.'}
        </p>
      )}
      <div className="breakup-actions">
        <button className="breakup-calculator" onClick={onCalculator}>
          <Scales aria-hidden="true" />
          Explore a different weight
          <ArrowRight aria-hidden="true" />
        </button>
        <button className="primary" onClick={onEnquire}>
          Ask for an exact quote
          <ArrowRight aria-hidden="true" />
        </button>
      </div>
      <p className="breakup-final-note">
        Final prices depend on confirmed net metal weight, stone details, current rates and
        applicable charges. Enquire for a personalised quote.
      </p>
    </section>
  );
}
