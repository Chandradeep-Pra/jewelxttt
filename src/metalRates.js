export const RATE_REFRESH_MS = 60_000;
export const RATE_STALE_MS = 5 * 60_000;
const GRAMS_PER_TROY_OUNCE = 31.1035;

export function parseMetalQuote(data, symbol, now = Date.now()) {
  const updatedAt = Date.parse(data?.updatedAt);
  if (
    data?.symbol !== symbol ||
    data?.currency !== 'INR' ||
    typeof data?.price !== 'number' ||
    !Number.isFinite(data.price) ||
    data.price <= 0 ||
    !Number.isFinite(updatedAt) ||
    updatedAt > now + 60_000
  ) {
    throw new Error('Invalid metal-rate response');
  }
  return { perGram: data.price / GRAMS_PER_TROY_OUNCE, updatedAt };
}

export async function fetchMetalQuotes(signal) {
  const symbols = ['XAU', 'XAG'];
  const results = await Promise.allSettled(
    symbols.map(async (symbol) => {
      const response = await fetch(`https://api.gold-api.com/price/${symbol}/INR`, {
        signal,
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
      });
      if (!response.ok) throw new Error(`Rate provider returned ${response.status}`);
      return parseMetalQuote(await response.json(), symbol);
    }),
  );
  return Object.fromEntries(
    results.map((result, index) => [
      index === 0 ? 'gold' : 'silver',
      result.status === 'fulfilled'
        ? { quote: result.value, failed: false }
        : { quote: null, failed: true },
    ]),
  );
}

export function rateIsStale(quote, failed, now) {
  return Boolean(quote && (failed || now - quote.updatedAt > RATE_STALE_MS));
}

export const formatMetalRate = (value) =>
  '₹' + value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const formatRateTime = (time) =>
  new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(time) + ' IST';

export const formatRateDate = (time) =>
  new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(time);
