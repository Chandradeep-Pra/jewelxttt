import { nameError, pathTo } from './catalogue.js';
import { reference, productError, metalLabel } from './products.js';
import { websiteProblem } from './websiteDraft.js';
import { rewardCampaign } from '../../../src/data/rewardCampaign.js';
import { eligibleRewards } from '../../../src/rewardWheel.js';
import { occasionEdits } from '../../../src/navigation.js';
import { samplePriceFor, validateSampleWeight } from '../../../src/samplePricing.js';
import { normaliseIndianMobile } from '../../../src/contactValidation.js';

export const stations = { Rings: 3, Bangles: 4, Necklaces: 2, Earrings: 1 };
export const pathName = (data, id) =>
  pathTo(data.categories, id)
    .map((c) => c.name)
    .join(' / ');
export const formatDate = (time) =>
  new Date(time).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
export const rupees = (n) => '₹' + n.toLocaleString('en-IN');
export function estimate(p) {
  if (!p || !/^(gold|silver)$/i.test(p.metal.trim()) || validateSampleWeight(p.weight)) return null;
  return samplePriceFor({
    ...p,
    metal: p.metal.trim().toLowerCase() === 'gold' ? 'Gold' : 'Silver',
  });
}
export function upgrade(data) {
  const website = data.website;
  const link = (item) => ({
    ...item,
    target:
      item.target ??
      (item.category === 'Gold'
        ? '@gold'
        : (data.categories.find((c) => c.name === item.category)?.id ?? '')),
  });
  return {
    ...data,
    website: {
      ...website,
      story: link(website.story),
      collections: website.collections.map(link),
      film: website.film ?? { enabled: true, url: '', fallback: '', poster: '', credit: '' },
    },
    groups: data.groups.map((g) =>
      g.id === 'occasion'
        ? { ...g, values: [...new Set([...g.values, ...occasionEdits.map((x) => x.label)])] }
        : g,
    ),
    products: data.products.map((p, i) => ({
      ...p,
      rank: p.rank ?? i + 1,
      attributes: p.attributes ?? {
        occasion: occasionEdits.filter((e) => e.ids.includes(p.id)).map((e) => e.label),
      },
    })),
    media: data.media ?? [],
    showroom: data.showroom ?? { ...stations },
    campaign: data.campaign ?? {
      ...rewardCampaign,
      id: 'shop-preview',
      start: '',
      end: '',
      terms: '',
    },
    preferences: data.preferences ?? { phone: '', tryOn: true, includeChildren: true },
  };
}

export function productsFor(data, key) {
  const children = data.preferences.includeChildren;
  return data.products
    .filter(
      (p) =>
        !p.archived &&
        (!key ||
          key === 'All Jewellery' ||
          (key === '@gold' || key === 'Gold'
            ? p.metal.trim().toLowerCase() === 'gold'
            : key === 'bridal'
              ? pathTo(data.categories, p.categoryId).some((c) =>
                  ['necklaces', 'bangles', 'bridal'].includes(c.id),
                )
              : p.categoryId === key ||
                (children && pathTo(data.categories, p.categoryId).some((c) => c.id === key)))),
    )
    .sort((a, b) => a.rank - b.rank || a.id - b.id);
}
export function problems(data, publish = false) {
  const issues = [];
  const flag = (route, message) => issues.push({ route, message });
  for (const c of data.categories) {
    const error = nameError(
      c.name,
      data.categories.filter((x) => x.id !== c.id && x.parentId === c.parentId).map((x) => x.name),
    );
    if (error) flag('category/' + c.id, error);
    if (
      c.parentId &&
      (!data.categories.some((x) => x.id === c.parentId) ||
        pathTo(data.categories, c.parentId).some((x) => x.id === c.id))
    )
      flag('category/' + c.id, 'Choose a valid parent for ' + c.name);
  }
  for (const p of data.products) {
    const ref = reference(p.id),
      error = productError(p);
    if (error) flag('product/' + ref, ref + ' · ' + error);
    if (publish && !p.archived && (!p.image || !data.categories.some((c) => c.id === p.categoryId)))
      flag('product/' + ref, ref + ' · Choose a category and cover for ' + p.name + '.');
  }
  if (!publish) return issues;
  if (data.media.some((image) => !image.label.trim()))
    flag('media', 'Give every uploaded photo a name.');
  const w = data.website;
  const invalid = websiteProblem(w, data);
  if (invalid) flag('web/edit/banners/' + invalid.id, invalid.message);
  if (w.tiles.some((x) => x.visible && (!x.image || !pathName(data, x.id))))
    flag('web/edit/tiles', 'Choose an image and category for every visible tile.');
  const valid = (entry) =>
    entry.target === '@gold' || data.categories.some((c) => c.id === entry.target);
  if (w.collections.some((x) => !x.name.trim() || !x.image || !valid(x)))
    flag('web/edit/collections', 'Give every collection a name, cover and destination.');
  if (!valid(w.story)) flag('web/edit/story', 'Choose a destination for the brand story.');
  if (w.film.enabled && [w.film.url, w.film.fallback].some((url) => url && !isStream(url)))
    flag('web/edit/film', 'Use a secure HTTPS video address.');
  for (const [section, id] of Object.entries(data.showroom)) {
    if (id && !data.products.some((p) => p.id === id && !p.archived))
      flag('showroom', 'Choose an active design or clear the ' + section + ' display.');
  }
  const camp = data.campaign;
  if (camp.enabled) {
    if (!eligibleRewards(camp).length)
      flag('rewards', 'Enable a prize with a positive weight or turn off the wheel.');
    if (
      camp.rewards.some(
        (r) => r.enabled !== false && (!r.title.trim() || !r.label[0].trim() || !(r.weight > 0)),
      )
    )
      flag('rewards', 'Each enabled reward needs a title, a wheel label and a positive weight.');
    if (camp.start && camp.end && camp.end < camp.start)
      flag('rewards', 'The campaign must end on or after its start date.');
    if (camp.autoOpenAfterMs < 0) flag('rewards', 'Choose a positive delay or zero.');
  }
  if (data.preferences.phone && !normaliseIndianMobile(data.preferences.phone))
    flag('settings', 'Check the 10-digit Indian WhatsApp number.');
  return issues;
}
export function isStream(url) {
  try {
    return new URL(url).protocol === 'https:';
  } catch {
    return false;
  }
}
export function campaignActive(c, now = new Date()) {
  const today = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
  return (
    c.enabled &&
    (!c.start || c.start <= today) &&
    (!c.end || today <= c.end) &&
    eligibleRewards(c).length > 0
  );
}
export const sectionMap = {
  products: 'Products',
  categories: 'Categories',
  groups: 'Filters',
  media: 'Media',
  website: 'Homepage',
  showroom: 'Showroom',
  preferences: 'Shop settings',
  campaign: 'Spin wheel',
};
export function changes(data, prev) {
  return Object.keys(sectionMap)
    .filter((k) => JSON.stringify(data[k]) !== JSON.stringify(prev?.[k]))
    .map((k) => sectionMap[k]);
}
export const displayProduct = (p) => ({ ...p, metal: metalLabel(p), sample: estimate(p) });
