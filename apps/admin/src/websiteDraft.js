import {
  defaultBanners,
  defaultCategoryHeading,
  defaultCollections,
  defaultCollectionsHeading,
  defaultEnquiry,
  defaultFooter,
  defaultStory,
  defaultUtilities,
} from '../../../src/data/homepage.js';
import { categories as storefrontCategories } from '../../../src/data/catalogue.js';

export const sections = [
  ['banners', 'Banners'],
  ['film', 'Homepage film'],
  ['tiles', 'Categories'],
  ['collections', 'Featured collections'],
  ['utilities', 'Rates and try-on'],
  ['enquiry', 'Enquiry'],
  ['story', 'Brand story'],
  ['footer', 'Footer'],
];
export const sectionNames = Object.fromEntries(sections);
export const bannerImages = defaultBanners.map((banner) => ({
  value: '/assets/banners/' + banner.image,
  label: banner.name,
}));
export const tileImages = [...new Set(storefrontCategories.map(([, image]) => image))].map(
  (image) => ({
    value: '/assets/' + image,
    label: image.replace('.png', ''),
  }),
);

export function initialWebsite() {
  return {
    banners: defaultBanners.map((banner) => ({
      ...banner,
      imageSrc: '/assets/banners/' + banner.image,
      destination: ['All Jewellery', 'Gold'].includes(banner.category)
        ? { type: 'catalogue', id: banner.category }
        : { type: 'category', id: banner.category.toLowerCase() },
    })),
    categoryHeading: defaultCategoryHeading,
    tiles: storefrontCategories.map(([name, image]) => ({
      id: name.toLowerCase(),
      image: '/assets/' + image,
      visible: true,
    })),
    collectionsHeading: defaultCollectionsHeading,
    collections: defaultCollections.map((collection) => ({
      ...collection,
      id: collection.category.toLowerCase(),
      image: '/assets/' + collection.image,
    })),
    utilities: defaultUtilities,
    enquiry: defaultEnquiry,
    story: defaultStory,
    footer: defaultFooter,
  };
}

export function websiteProblem(website, data) {
  for (const banner of website.banners) {
    if (
      !banner.name.trim() ||
      !banner.heading.some((line) => line.trim()) ||
      !banner.imageSrc ||
      !banner.action.trim()
    )
      return { id: banner.id, message: 'Enter a banner name, headline, image and button label.' };
    const { type, id } = banner.destination;
    if (
      !id ||
      (type === 'product' &&
        !data.products.some((product) => String(product.id) === id && !product.archived)) ||
      (type === 'category' && !data.categories.some((category) => category.id === id))
    )
      return { id: banner.id, message: 'Choose an available destination for this banner.' };
  }
  return null;
}

export function move(items, index, offset) {
  const next = [...items];
  const target = index + offset;
  if (!next[target]) return items;
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}
