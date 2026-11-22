// Illustrative pricing shared by the calculator and navigation. Not live rates.
export const sampleRates = { gold: 9000, silver: 110, making: 0.12, tax: 0.03 };

export function sampleRateFor(metal) {
  return metal.includes('Gold') ? sampleRates.gold : sampleRates.silver;
}

export function calculateSamplePrice(weight, metal) {
  const base = (Number(weight) || 0) * sampleRateFor(metal);
  const making = base * sampleRates.making;
  const tax = (base + making) * sampleRates.tax;
  return { base, making, tax, total: (base + making) * (1 + sampleRates.tax) };
}

export function validateSampleWeight(weight) {
  const value = String(weight).trim();
  if (!/^\d+(\.\d{1,3})?$/.test(value)) {
    return 'Enter a weight from 0.1 to 1,000 g, without commas, using up to three decimal places.';
  }
  if (!Number.isFinite(Number(value)) || Number(value) < 0.1 || Number(value) > 1000) {
    return 'Enter a weight from 0.1 to 1,000 g.';
  }
  return '';
}

export function getSampleBreakup(weight, metal) {
  if (validateSampleWeight(weight) || !/Gold|Silver/.test(metal)) return null;
  const { base, making, tax, total } = calculateSamplePrice(weight, metal);
  const toPaise = (value) => Math.round((value + Math.abs(value) * Number.EPSILON) * 100);
  const basePaise = toPaise(base);
  const makingPaise = toPaise(making);
  const taxPaise = toPaise(tax);
  const totalRupees = Math.round(total);
  const subtotalPaise = basePaise + makingPaise;
  return {
    rate: sampleRateFor(metal),
    weight: Number(weight),
    basePaise,
    makingPaise,
    subtotalPaise,
    taxPaise,
    totalRupees,
    // Balance the displayed component amounts to the unchanged whole-rupee catalogue estimate.
    roundingPaise: totalRupees * 100 - subtotalPaise - taxPaise,
  };
}

export function samplePriceFor(product) {
  return Math.round(calculateSamplePrice(product.weight, product.metal).total);
}

export const priceBands = [
  { label: 'Under ₹25K', min: 0, max: 25000, image: 'silver.png' },
  { label: '₹25K – ₹50K', min: 25000, max: 50000, image: 'ring.png' },
  { label: '₹50K – ₹1L', min: 50000, max: 100000, image: 'earrings.png' },
  { label: '₹1L & above', min: 100000, max: Infinity, image: 'necklace.png' },
];

export function matchesPriceBand(price, band) {
  return price >= band.min && price < band.max;
}
