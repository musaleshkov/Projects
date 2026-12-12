import { isProduct } from '@shared/domain/productValidation';

import type { Product, ProductDraft } from '../types';
import { fetchJson, requestJson } from './fetchJson';

const LIST_ERROR = 'The product list could not be loaded.';
const INVALID_RESPONSE = 'The product service returned an invalid response.';
const INVALID_PRODUCT = 'The product service returned invalid product data.';

export async function fetchProducts(signal?: AbortSignal): Promise<Product[]> {
  const data = await fetchJson('/api/products', LIST_ERROR, signal);

  if (!Array.isArray(data)) {
    throw new Error(INVALID_RESPONSE);
  }

  return data.map((candidate) => {
    if (!isProduct(candidate)) {
      throw new Error(INVALID_PRODUCT);
    }
    return candidate;
  });
}

export async function createProduct(draft: ProductDraft): Promise<Product> {
  const data = await requestJson('/api/products', { method: 'POST', body: draft });
  if (!isProduct(data)) {
    throw new Error(INVALID_PRODUCT);
  }
  return data;
}

export async function updateProduct(product: Product): Promise<Product> {
  const data = await requestJson(`/api/products/${encodeURIComponent(product.id)}`, {
    method: 'PUT',
    body: product,
  });
  if (!isProduct(data)) {
    throw new Error(INVALID_PRODUCT);
  }
  return data;
}

export async function deleteProduct(id: string): Promise<void> {
  await requestJson(`/api/products/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

