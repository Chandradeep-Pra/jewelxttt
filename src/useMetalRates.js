import { useEffect, useState } from 'react';
import { fetchMetalQuotes, RATE_REFRESH_MS } from './metalRates';

export function useMetalRates() {
  const [state, setState] = useState({
    gold: { quote: null, failed: false },
    silver: { quote: null, failed: false },
    loading: true,
    now: Date.now(),
  });
  useEffect(() => {
    let active = true;
    let fetching = false;
    let attemptedAt = 0;
    let controller;
    const refresh = async () => {
      const now = Date.now();
      setState((previous) => ({ ...previous, now }));
      if (document.hidden || fetching || now - attemptedAt < RATE_REFRESH_MS) return;
      attemptedAt = now;
      fetching = true;
      controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      try {
        const result = await fetchMetalQuotes(controller.signal);
        if (active) {
          setState((previous) => ({
            gold: { ...result.gold, quote: result.gold.quote ?? previous.gold.quote },
            silver: { ...result.silver, quote: result.silver.quote ?? previous.silver.quote },
            loading: false,
            now: Date.now(),
          }));
        }
      } finally {
        clearTimeout(timeout);
        fetching = false;
      }
    };
    // Defer the first request so React's development effect replay does not double-fetch.
    const first = setTimeout(refresh, 0);
    const interval = setInterval(refresh, RATE_REFRESH_MS);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('online', refresh);
    return () => {
      active = false;
      clearTimeout(first);
      clearInterval(interval);
      controller?.abort();
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('online', refresh);
    };
  }, []);
  return state;
}
