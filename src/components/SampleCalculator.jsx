import { ArrowRight } from '@phosphor-icons/react';
import { sampleRates, validateSampleWeight } from '../samplePricing';
import { calculatorPurities, getCalculatorRate, getLiveCalculatorPrice } from '../livePricing';
import { formatMetalRate, formatRateDate, formatRateTime } from '../metalRates';
import { formatCurrency, formatPaise } from '../utils/formatCurrency';
import './PriceBreakup.css';

export function SampleCalculator({
  rates,
  weight,
  metal,
  purity,
  onWeightChange,
  onMetalChange,
  onPurityChange,
  onEnquire,
}) {
  const error = validateSampleWeight(weight);
  const now = Date.now();
  const reference = getCalculatorRate(metal, purity, rates, now);
  const price = getLiveCalculatorPrice(weight, metal, purity, rates, now);
  const quote = rates[metal.toLowerCase()]?.quote;
  return (
    <div className="sample-calculator">
      <p className="eyebrow">PLAN YOUR PERFECT PIECE</p>
      <h2 id="dialog-title">A clearer picture of price</h2>
      <p className="fine">Live metal rate · illustrative making charges and tax.</p>
      <div className="form-row">
        <label htmlFor="calculator-metal">
          Metal
          <select
            id="calculator-metal"
            aria-label="Metal"
            value={metal}
            onChange={(event) => onMetalChange(event.target.value)}
          >
            <option>Gold</option>
            <option>Silver</option>
          </select>
        </label>
        <label htmlFor="calculator-purity">
          Purity
          <select
            id="calculator-purity"
            aria-label="Purity"
            value={purity}
            onChange={(event) => onPurityChange(event.target.value)}
          >
            {calculatorPurities[metal].map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="calculator-live-rate" role="status">
        {reference ? (
          <>
            <span>
              {metal} · {reference.purity} ·{' '}
              {purity === '24' ? 'Reference rate' : 'Purity-adjusted rate'}
            </span>
            <strong>{formatMetalRate(reference.rate)}/g</strong>
            <small>
              Gold-API.com · {formatRateDate(reference.updatedAt)} ·{' '}
              {formatRateTime(reference.updatedAt)}
            </small>
          </>
        ) : (
          <>
            <span>
              {rates.loading
                ? `Loading live ${metal.toLowerCase()} rate…`
                : `Waiting for a current ${metal.toLowerCase()} rate. Calculation paused.`}
            </span>
            {quote && (
              <small>
                Last update · {formatRateDate(quote.updatedAt)} · {formatRateTime(quote.updatedAt)}
              </small>
            )}
          </>
        )}
      </div>
      <label htmlFor="calculator-weight" className="calculator-weight-field">
        Weight (grams)
        <input
          id="calculator-weight"
          type="text"
          inputMode="decimal"
          value={weight}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'calculator-weight-error' : 'calculator-range-help'}
          onChange={(event) => onWeightChange(event.target.value)}
        />
      </label>
      {error && (
        <p className="calculator-error" id="calculator-weight-error" role="alert">
          {error}
        </p>
      )}
      <input
        className="range"
        aria-label="Jewellery weight"
        aria-describedby="calculator-range-help"
        type="range"
        min="0.1"
        max="60"
        step="0.1"
        value={error ? 0.1 : Math.min(Number(weight), 60)}
        onChange={(event) => onWeightChange(event.target.value)}
      />
      <p className="calculator-range-help" id="calculator-range-help">
        Quick adjustment: 0.1–60 g. Use the field for weights up to 1,000 g.
      </p>
      {price && (
        <>
          <div className="price-line">
            <span>Metal value</span>
            <span>{formatPaise(price.basePaise)}</span>
          </div>
          <div className="price-line">
            <span>Making · sample {sampleRates.making * 100}%</span>
            <span>{formatPaise(price.makingPaise)}</span>
          </div>
          <div className="price-line">
            <span>Subtotal · excludes stones</span>
            <span>{formatPaise(price.subtotalPaise)}</span>
          </div>
          <div className="price-line">
            <span>Tax · sample {sampleRates.tax * 100}%</span>
            <span>{formatPaise(price.taxPaise)}</span>
          </div>
          <div className="price-line total" aria-live="polite" aria-atomic="true">
            <span>Estimated total (rounded)</span>
            <strong>{formatCurrency(price.totalRupees)}</strong>
          </div>
        </>
      )}
      <p className="fine">
        Entered weight is treated as metal. Stones and additional wastage are excluded. Final quotes
        vary.
      </p>
      <button className="primary full" disabled={!price} onClick={onEnquire}>
        Ask for an exact quote <ArrowRight aria-hidden="true" />
      </button>
    </div>
  );
}
