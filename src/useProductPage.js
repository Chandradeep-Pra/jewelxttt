import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

function productFromHash(products) {
  const match = window.location.hash.match(/^#design\/RJ-(\d+)$/i);
  return match ? (products.find((product) => product.id === Number(match[1])) ?? null) : null;
}

export function useProductPage(products, catalogueRef, onNavigate) {
  const [product, setProduct] = useState(() => productFromHash(products));
  const returnPosition = useRef(null);
  const previousProduct = useRef(null);
  const originalTitle = useRef(document.title);

  useEffect(() => {
    const sync = () => {
      onNavigate();
      setProduct(productFromHash(products));
    };
    window.addEventListener('popstate', sync);
    window.addEventListener('hashchange', sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener('hashchange', sync);
    };
  }, [products, onNavigate]);

  useLayoutEffect(() => {
    if (product) {
      document.title = `${product.name} · Ranasaria Jewellers`;
      window.scrollTo({ top: 0, behavior: 'instant' });
      document.getElementById('product-title')?.focus({ preventScroll: true });
    } else {
      document.title = originalTitle.current;
      if (previousProduct.current && returnPosition.current) {
        const { scrollY, element } = returnPosition.current;
        const target = element?.isConnected ? element : catalogueRef.current;
        target?.focus({ preventScroll: true });
        window.scrollTo({ top: scrollY, behavior: 'instant' });
      }
    }
    previousProduct.current = product;
  }, [product, catalogueRef]);

  const open = useCallback(
    (design) => {
      onNavigate();
      returnPosition.current = {
        scrollY: window.scrollY,
        element: document.activeElement,
        url: window.location.pathname + window.location.search + window.location.hash,
      };
      window.history.pushState(
        { ...window.history.state, rajwadaProduct: true },
        '',
        `#design/RJ-${String(design.id).padStart(3, '0')}`,
      );
      setProduct(design);
    },
    [onNavigate],
  );

  const dismiss = useCallback(() => {
    if (!productFromHash(products)) return;
    onNavigate();
    const url = returnPosition.current?.url ?? window.location.pathname + window.location.search;
    const state = { ...window.history.state };
    delete state.rajwadaProduct;
    window.history.replaceState(state, '', url);
    returnPosition.current = null;
    setProduct(null);
  }, [products, onNavigate]);

  const back = useCallback(() => {
    if (returnPosition.current && window.history.state?.rajwadaProduct) {
      window.history.back();
      return true;
    }
    dismiss();
    return false;
  }, [dismiss]);

  return { product, open, dismiss, back };
}
