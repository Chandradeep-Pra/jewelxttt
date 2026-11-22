export function matchesSearch(product, query) {
  const words = (value) =>
    value
      .toLocaleLowerCase()
      .split(/[^\p{L}\p{N}]+/u)
      .filter(Boolean);
  const terms = words(query);
  const fields = words(`${product.name} ${product.category} ${product.metal}`);
  return terms.length
    ? terms.every((term) => fields.some((word) => word.startsWith(term)))
    : query.trim() === '';
}
