import type { Cashbox, Coin, Product } from '../types';
import { fetchJson, requestJson } from './fetchJson';

export interface PurchaseResponse {
  change: Coin[];
  product: Product;
  cashbox: Cashbox;
}

export async function fetchCashbox(signal?: AbortSignal): Promise<Cashbox> {
  const data = await fetchJson(
    '/api/cashbox',
    'The machine cashbox could not be loaded.',
    signal,
  );
  return data as Cashbox;
}

export async function purchaseProduct(
  productId: string,
  insertedCoins: readonly Coin[],
): Promise<PurchaseResponse> {
  const data = await requestJson('/api/purchase', {
    method: 'POST',
    body: { productId, insertedCoins },
  });
  return data as PurchaseResponse;
}
