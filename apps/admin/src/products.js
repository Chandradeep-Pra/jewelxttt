import { products as storefrontProducts } from '../../../src/data/catalogue.js';
export const covers = storefrontProducts.map((product) => ({
  file: product.image,
  label: product.name,
  url: coverUrl(product.image),
}));
export function coverUrl(file) {
  return file ? (/^(data:image\/|\/)/.test(file) ? file : '/assets/' + file) : undefined;
}
export function reference(id) {
  return 'RJ-' + String(id).padStart(3, '0');
}

export function blankProduct(id, name) {
  return {
    id,
    name,
    categoryId: '',
    metal: '',
    purity: '',
    weight: '',
    weightStatus: 'approximate',
    image: '',
    description: '',
    dimensions: '',
    variants: '',
    stones: '',
    archived: false,
  };
}
export function seedProducts(categories) {
  return storefrontProducts.map((source) => {
    const metal = source.metal.endsWith('Gold') ? 'Gold' : 'Silver';
    const categoryId = source.category.toLowerCase();
    return {
      ...blankProduct(source.id, source.name),
      description: source.description,
      image: source.image,
      metal,
      purity: source.metal.slice(0, -metal.length).trim(),
      weight: String(source.weight),
      categoryId: categories.some((row) => row.id === categoryId) ? categoryId : '',
    };
  });
}
export function productError(product) {
  if (!product.name.trim()) return 'Enter a product name.';
  if (
    product.weight !== '' &&
    (!Number.isFinite(Number(product.weight)) || Number(product.weight) <= 0)
  )
    return 'Enter a weight above zero, or leave it blank if unknown.';
  return '';
}
export function metalLabel(product) {
  return [product.purity.trim(), product.metal.trim()].filter(Boolean).join(' ');
}
