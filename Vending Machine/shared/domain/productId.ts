import type { Product } from '../types.js';

export function createSlugId(
  name: string,
  existingIds: readonly string[],
  fallback = 'item',
): string {
  const base =
    name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || fallback;
  let id = base;
  let suffix = 2;
  while (existingIds.includes(id)) {
    id = `${base}-${suffix}`;
    suffix += 1;
  }
  return id;
}

export function createProductId(name: string, products: Product[]): string {
  return createSlugId(name, products.map((product) => product.id), 'product');
}
