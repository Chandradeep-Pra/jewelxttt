import { useCallback, useState } from 'react';
import { matchesCategory } from './navigation';
import { matchesSearch } from './catalogueSearch';
import {
  createCatalogueFilters,
  filterCatalogue,
  getCatalogueFilterChips,
  hasPriceFilter,
  removeCatalogueFilter,
} from './catalogueFilters';

export function useCatalogueFilters({
  products,
  category,
  search,
  wishlist,
  wishOnly,
  navigationIds,
}) {
  const [applied, setApplied] = useState(createCatalogueFilters);
  const [open, setOpen] = useState(false);
  const scope = products.filter(
    (product) =>
      matchesCategory(product, category) &&
      (navigationIds === null || navigationIds.includes(product.id)) &&
      (!wishOnly || wishlist.includes(product.id)) &&
      matchesSearch(product, search),
  );
  const close = useCallback(() => setOpen(false), []);
  const show = useCallback(() => setOpen(true), []);
  const replace = useCallback((values) => {
    setApplied(createCatalogueFilters(values));
    setOpen(false);
  }, []);
  const clear = useCallback(() => setApplied(createCatalogueFilters()), []);
  const remove = useCallback((key, value) => {
    setApplied((previous) => removeCatalogueFilter(previous, key, value));
  }, []);

  return {
    applied,
    open,
    scope,
    designs: filterCatalogue(scope, applied),
    chips: getCatalogueFilterChips(applied),
    samplePrice: hasPriceFilter(applied),
    close,
    show,
    replace,
    clear,
    remove,
  };
}
