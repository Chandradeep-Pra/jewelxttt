import { ArrowRight } from '@phosphor-icons/react';
import { getSampleBreakup, sampleRates, validateSampleWeight } from '../samplePricing';
import { formatCurrency, formatPaise } from '../utils/formatCurrency';
import './PriceBreakup.css';

export function SampleCalculator({ weight, metal, onWeightChange, onMetalChange, onEnquire }) {
  const error = validateSampleWeight(weight);
  const price = getSampleBreakup(weight, metal);
  return (
    <div className="sample-calculator">
      <p className="eyebrow">PLAN YOUR PERFECT PIECE</p>
      <h2 id="dialog-title">A clearer picture of price</h2>
      <p className="fine">
        Sample estimate only · not a current quotation. Exploring another weight does not change
        catalogue estimates.
      </p>
      <div className="form-row">
        <label htmlFor="calculator-metal">
          Metal
          <select
            id="calculator-metal"
            value={metal}
            onChange={(event) => onMetalChange(event.target.value)}
          >
            <option>Gold</option>
            <option>Silver</option>
          </select>
        </label>
        <label htmlFor="calculator-weight">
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
      </div>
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
            <span>Illustrative metal value</span>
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
            <span>Sample total (rounded)</span>
            <strong>{formatCurrency(price.totalRupees)}</strong>
          </div>
        </>
      )}
      <p className="fine">
        Assumes the entered weight is metal for this illustration; it is not verified net metal
        weight. Stones are not estimated and additional wastage is excluded. Sample rates: gold{' '}
        {formatCurrency(sampleRates.gold)}/g; silver {formatCurrency(sampleRates.silver)}/g. Final
        quotes vary.
      </p>
      <button className="primary full" disabled={!price} onClick={onEnquire}>
        Ask for an exact quote <ArrowRight aria-hidden="true" />
      </button>
    </div>
  );
}
