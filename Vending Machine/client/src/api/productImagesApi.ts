import type { ProductImage } from '../types';
import { fetchJson, requestJson } from './fetchJson';

export type ProductImageOption = ProductImage;

export interface ProductImageDraft {
  label: string;
  url: string;
}

const LIST_ERROR = 'The product image catalog could not be loaded.';
const INVALID_RESPONSE = 'The product image catalog returned an invalid response.';

export async function fetchProductImages(
  signal?: AbortSignal,
): Promise<ProductImageOption[]> {
  const data = await fetchJson('/api/product-images', LIST_ERROR, signal);

  if (!Array.isArray(data) || !data.every(isProductImageOption)) {
    throw new Error(INVALID_RESPONSE);
  }
  return data;
}

export async function createProductImage(
  draft: ProductImageDraft,
): Promise<ProductImageOption> {
  const data = await requestJson('/api/product-images', { method: 'POST', body: draft });
  if (!isProductImageOption(data)) {
    throw new Error(INVALID_RESPONSE);
  }
  return data;
}

export async function deleteProductImage(id: string): Promise<void> {
  await requestJson(`/api/product-images/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

function isProductImageOption(value: unknown): value is ProductImageOption {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.label === 'string' &&
    typeof candidate.url === 'string'
  );
}

