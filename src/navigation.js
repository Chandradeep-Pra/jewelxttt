// Curated edits for the sample collection. Entries always resolve to real designs.
import { matchesPriceBand, priceBands, samplePriceFor } from './samplePricing.js';

export const navigationCategories = [
  'All Jewellery',
  'Necklaces',
  'Earrings',
  'Bangles',
  'Rings',
  'Bridal',
  'Silver',
];

const categoryImages = {
  'All Jewellery': 'earrings.png',
  Necklaces: 'necklace.png',
  Earrings: 'earrings.png',
  Bangles: 'bangles.png',
  Rings: 'ring.png',
  Bridal: 'necklace.png',
  Silver: 'silver.png',
};

export const occasionEdits = [
  { label: 'Wedding', image: 'necklace.png', ids: [1, 2, 4] },
  { label: 'Celebrations', image: 'earrings.png', ids: [1, 2, 3, 4] },
  { label: 'Everyday', image: 'silver.png', ids: [3, 5] },
];

const stories = {
  'All Jewellery': [
    'A little heritage. A lifetime of stories.',
    'Discover the Ranasaria collection.',
  ],
  Necklaces: ['A statement close to your heart.', 'Discover our polki necklace edit.'],
  Earrings: ['For every turn of the head.', 'Discover our heritage jhumkas.'],
  Bangles: ['Tradition, wrapped around you.', 'Discover our intricate gold bangles.'],
  Rings: ['A little detail. An enduring story.', 'Discover our floral ring edit.'],
  Bridal: ['For the moments you will always keep.', 'Discover our bridal heirlooms.'],
  Silver: ['Everyday joy, cast in silver.', 'Discover our silver collection.'],
};

export function matchesCategory(product, category) {
  if (category === 'All Jewellery') return true;
  if (category === 'Bridal') return ['Necklaces', 'Bangles'].includes(product.category);
  if (category === 'Gold') return product.metal.includes('Gold');
  return product.category === category;
}

export function getNavigationContent(category, products) {
  const designs = products.filter((product) => matchesCategory(product, category));
  const entry = (label, image, subset, target = category) => ({
    label,
    image,
    category: target,
    ids: subset.map((product) => product.id),
  });
  const categories =
    category === 'All Jewellery'
      ? navigationCategories.slice(1).map((name) =>
          entry(
            name,
            categoryImages[name],
            products.filter((product) => matchesCategory(product, name)),
            name,
          ),
        )
      : designs.map((product) => entry(product.name, product.image, [product]));
  const metals = [...new Set(designs.map((product) => product.metal))].map((metal) => {
    const subset = designs.filter((product) => product.metal === metal);
    return { ...entry(metal, subset[0].image, subset), filters: { metals: [metal] } };
  });
  const occasions = occasionEdits.flatMap((edit) => {
    const subset = designs.filter((product) => edit.ids.includes(product.id));
    return subset.length
      ? [{ ...entry(edit.label, subset[0].image, subset), filters: { occasions: [edit.label] } }]
      : [];
  });
  const prices = priceBands.map((band) => {
    const subset = designs.filter((product) => matchesPriceBand(samplePriceFor(product), band));
    return {
      ...entry(band.label, subset[0]?.image ?? band.image, subset),
      disabled: subset.length === 0,
      samplePrice: true,
      filters: { priceBands: [band.label] },
    };
  });
  return {
    image: categoryImages[category],
    title: stories[category][0],
    description: stories[category][1],
    count: designs.length,
    tabs: [
      {
        label: category === 'All Jewellery' ? 'Category' : 'Designs',
        entries: categories,
        layout: 'list',
      },
      {
        label: 'Price',
        entries: prices,
        layout: 'tiles price-tiles',
        note: 'Sample estimates only. Includes sample making charges and tax; excludes stones and additional wastage. Final quotes vary.',
      },
      { label: 'Metal', entries: metals, layout: 'tiles' },
      { label: 'Occasion', entries: occasions, layout: 'tiles' },
    ],
  };
}
