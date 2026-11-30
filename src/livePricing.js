import { rateIsStale } from './metalRates.js';
import { sampleRates, validateSampleWeight } from './samplePricing.js';

export const calculatorPurities = {
  Gold: [
    { value: '24', label: '24K', fraction: 1 },
    { value: '22', label: '22K', fraction: 22 / 24 },
    { value: '18', label: '18K', fraction: 18 / 24 },
  ],
  Silver: [
    { value: '999', label: '999', fraction: 0.999 },
    { value: '925', label: '925', fraction: 0.925 },
  ],
};

export function calculatorSelectionFor(description) {
  const metal = /silver/i.test(description) ? 'Silver' : 'Gold';
  const match =
    metal === 'Gold'
      ? description.match(/\b(24|22|18)\s*k(?:t)?\b/i)
      : description.match(/\b(999|925)\b/);
  return { metal, purity: match?.[1] ?? (metal === 'Gold' ? '24' : '999') };
}

export function getCalculatorRate(metal, purity, rates, now = Date.now()) {
  const option = calculatorPurities[metal]?.find((item) => item.value === purity);
  const feed = rates?.[metal.toLowerCase()];
  const quote = feed?.quote;
  if (
    !option ||
    !quote ||
    !Number.isFinite(quote.perGram) ||
    quote.perGram <= 0 ||
    !Number.isFinite(quote.updatedAt) ||
    quote.updatedAt > now + 60_000 ||
    rateIsStale(quote, feed.failed, now)
  )
    return null;
  return {
    rate: quote.perGram * option.fraction,
    updatedAt: quote.updatedAt,
    purity: option.label,
  };
}

export function getLiveCalculatorPrice(weight, metal, purity, rates, now = Date.now()) {
  if (validateSampleWeight(weight)) return null;
  const reference = getCalculatorRate(metal, purity, rates, now);
  if (!reference) return null;
  const toPaise = (value) => Math.round((value + Math.abs(value) * Number.EPSILON) * 100);
  const basePaise = toPaise(Number(weight) * reference.rate);
  const makingPaise = Math.round(basePaise * sampleRates.making);
  const subtotalPaise = basePaise + makingPaise;
  const taxPaise = Math.round(subtotalPaise * sampleRates.tax);
  const totalRupees = Math.round((subtotalPaise + taxPaise) / 100);
  return {
    ...reference,
    weight: Number(weight),
    basePaise,
    makingPaise,
    subtotalPaise,
    taxPaise,
    totalRupees,
    roundingPaise: totalRupees * 100 - subtotalPaise - taxPaise,
  };
}
