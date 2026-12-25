import { seedProducts } from './products.js';
import { initialWebsite } from './websiteDraft.js';

export const storageKey = 'rajwada.admin.catalogue.v1';

export function initialCatalogue() {
  const row = (id, name, parentId = null, filters = {}) => ({ id, name, parentId, filters });
  const catalogue = {
    version: 2,
    website: initialWebsite(),
    revision: 0,
    categories: [
      row('earrings', 'Earrings'),
      row('studs', 'Studs', 'earrings'),
      row('hoops', 'Hoops', 'earrings'),
      row('jhumkas', 'Jhumkas', 'earrings', {
        metal: ['22kt Gold', '925 Silver'],
        occasion: ['Bridal', 'Everyday'],
      }),
      row('drops', 'Drops', 'earrings'),
      row('necklaces', 'Necklaces'),
      row('bangles', 'Bangles'),
      row('rings', 'Rings'),
      row('bridal', 'Bridal'),
      row('silver', 'Silver'),
    ],
    groups: [
      { id: 'metal', name: 'Metal', values: ['22kt Gold', '925 Silver', '18kt Gold', 'Platinum'] },
      { id: 'occasion', name: 'Occasion', values: ['Bridal', 'Everyday', 'Festive'] },
      { id: 'stone', name: 'Stone', values: ['Diamond', 'Emerald', 'Pearl', 'Ruby'] },
    ],
  };
  return { ...catalogue, products: seedProducts(catalogue.categories) };
}

export function readCatalogue() {
  const raw = localStorage.getItem(storageKey);
  if (!raw) return initialCatalogue();
  const data = JSON.parse(raw);
  if (
    ![1, 2].includes(data.version) ||
    !Array.isArray(data.categories) ||
    !Array.isArray(data.groups)
  ) {
    throw new Error('This draft could not be opened.');
  }
  if (data.version === 1)
    return {
      ...data,
      version: 2,
      products: seedProducts(data.categories),
      website: initialWebsite(),
    };
  if (!Array.isArray(data.products)) throw new Error('The saved product list could not be opened.');
  return { ...data, website: data.website ?? initialWebsite() };
}

export function pathTo(categories, id) {
  const byId = new Map(categories.map((row) => [row.id, row]));
  const path = [];
  const seen = new Set();
  for (let row = byId.get(id); row && !seen.has(row.id); row = byId.get(row.parentId)) {
    seen.add(row.id);
    path.unshift(row);
  }
  return path;
}

export function nameError(value, siblings) {
  const name = value.trim().toLowerCase();
  if (!name) return 'Enter a name.';
  return siblings.some((other) => other.trim().toLowerCase() === name)
    ? 'This name is already in use here.'
    : '';
}
