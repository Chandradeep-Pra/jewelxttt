import { occasionEdits } from './navigation.js';
import { matchesPriceBand, priceBands, samplePriceFor } from './samplePricing.js';

const filterKeys = ['priceBands', 'categories', 'metals', 'occasions'];

export function createCatalogueFilters(values = {}) {
  return {
    ...Object.fromEntries(filterKeys.map((key) => [key, [...(values?.[key] ?? [])]])),
    min: String(values?.min ?? ''),
    max: String(values?.max ?? ''),
  };
}

export function hasCustomPrice(filters) {
  return filters.min.trim() !== '' || filters.max.trim() !== '';
}

export function hasPriceFilter(filters) {
  return filters.priceBands.length > 0 || hasCustomPrice(filters);
}

export function validatePriceRange(filters) {
  const amounts = [filters.min.trim(), filters.max.trim()];
  if (amounts.some((value) => value !== '' && !/^\d+(\.\d{1,2})?$/.test(value))) {
    return 'Enter a price of ₹0 or more, without commas, using up to two decimal places.';
  }
  if (amounts.some((value) => value !== '' && !Number.isFinite(Number(value)))) {
    return 'Enter a valid price.';
  }
  if (amounts.every((value) => value !== '') && Number(amounts[0]) > Number(amounts[1])) {
    return 'Minimum price must be no greater than maximum price.';
  }
  return '';
}

export function filterCatalogue(products, filters) {
  if (validatePriceRange(filters)) return [];
  return products.filter((product) => {
    const price = samplePriceFor(product);
    const matchesPrice = hasCustomPrice(filters)
      ? (filters.min.trim() === '' || price >= Number(filters.min)) &&
        (filters.max.trim() === '' || price <= Number(filters.max))
      : !filters.priceBands.length ||
        priceBands.some(
          (band) => filters.priceBands.includes(band.label) && matchesPriceBand(price, band),
        );
    return (
      matchesPrice &&
      (!filters.categories.length || filters.categories.includes(product.category)) &&
      (!filters.metals.length || filters.metals.includes(product.metal)) &&
      (!filters.occasions.length ||
        occasionEdits.some(
          (edit) => filters.occasions.includes(edit.label) && edit.ids.includes(product.id),
        ))
    );
  });
}

export function toggleCatalogueFilter(filters, key, value) {
  const selected = filters[key];
  return {
    ...filters,
    [key]: selected.includes(value)
      ? selected.filter((item) => item !== value)
      : [...selected, value],
    ...(key === 'priceBands' ? { min: '', max: '' } : {}),
  };
}

export function removeCatalogueFilter(filters, key, value) {
  return key === 'range'
    ? { ...filters, min: '', max: '' }
    : { ...filters, [key]: filters[key].filter((item) => item !== value) };
}

export function getCatalogueFilterGroups(products, filters) {
  const groups = [
    { key: 'priceBands', label: 'Price', values: priceBands.map((band) => band.label) },
    { key: 'categories', label: 'Category', values: [...new Set(products.map((p) => p.category))] },
    { key: 'metals', label: 'Metal', values: [...new Set(products.map((p) => p.metal))] },
    {
      key: 'occasions',
      label: 'Occasion',
      values: occasionEdits
        .filter((edit) => products.some((product) => edit.ids.includes(product.id)))
        .map((edit) => edit.label),
    },
  ];
  return groups.map(({ values, ...group }) => ({
    ...group,
    entries: values.map((value) => ({
      value,
      count: filterCatalogue(products, {
        ...filters,
        [group.key]: [value],
        ...(group.key === 'priceBands' ? { min: '', max: '' } : {}),
      }).length,
    })),
  }));
}

export function getCatalogueFilterChips(filters) {
  const labels = {
    priceBands: 'Price',
    categories: 'Category',
    metals: 'Metal',
    occasions: 'Occasion',
  };
  const chips = filterKeys.flatMap((key) =>
    filters[key].map((value) => ({ key, value, label: value, group: labels[key] })),
  );
  if (hasCustomPrice(filters)) {
    const money = (value) =>
      '₹' + Number(value).toLocaleString('en-IN', { maximumFractionDigits: 2 });
    const min = filters.min.trim();
    const max = filters.max.trim();
    chips.push({
      key: 'range',
      value: 'range',
      group: 'Price',
      label:
        min && max
          ? `${money(min)} – ${money(max)}`
          : min
            ? `From ${money(min)}`
            : `Up to ${money(max)}`,
    });
  }
  return chips;
}
