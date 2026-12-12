import { afterEach, describe, expect, it, vi } from 'vitest';

import { fetchCashbox, purchaseProduct } from './machineApi';

const cashbox = { 10: 12, 20: 10, 50: 8, 100: 6, 200: 4 };
const product = { id: 'water', name: 'Water', priceCents: 100, quantity: 1 };

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('fetchCashbox', () => {
  it('returns the machine cashbox', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse(cashbox));
    await expect(fetchCashbox()).resolves.toEqual(cashbox);
  });
});

describe('purchaseProduct', () => {
  it('posts the purchase and returns the result', async () => {
    const result = { change: [100], product: { ...product, quantity: 0 }, cashbox };
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(jsonResponse(result));

    await expect(purchaseProduct('water', [200])).resolves.toEqual(result);
  });

  it('surfaces the server failure message', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      jsonResponse({ message: 'Insert more money to buy this product.' }, 400),
    );

    await expect(purchaseProduct('water', [50])).rejects.toThrow(
      'Insert more money to buy this product.',
    );
  });
});
