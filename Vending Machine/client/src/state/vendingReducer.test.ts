import { describe, expect, it } from 'vitest';

import type { Cashbox, Product } from '../types';
import { initialVendingState, vendingReducer, type VendingState } from './vendingReducer';

const water: Product = { id: 'water', name: 'Water', priceCents: 100, quantity: 2 };

function readyState(overrides: Partial<VendingState> = {}): VendingState {
  return { ...initialVendingState, loading: false, products: [water], ...overrides };
}

describe('vendingReducer', () => {
  it('loads products', () => {
    const state = vendingReducer(initialVendingState, {
      type: 'productsLoadSucceeded',
      products: [water],
    });
    expect(state.products).toEqual([water]);
    expect(state.loading).toBe(false);
  });

  it('rejects an invalid coin without adding credit', () => {
    const state = vendingReducer(readyState(), { type: 'coinInserted', coin: 25 });
    expect(state.insertedCoins).toEqual([]);
    expect(state.notice?.kind).toBe('error');
  });

  it('replaces the cashbox when the server reports it', () => {
    const cashbox: Cashbox = { 10: 1, 20: 2, 50: 3, 100: 4, 200: 5 };
    const state = vendingReducer(readyState(), { type: 'cashboxLoaded', cashbox });
    expect(state.cashbox).toEqual(cashbox);
  });

  it('records a successful purchase', () => {
    const cashbox: Cashbox = { 10: 12, 20: 10, 50: 8, 100: 5, 200: 5 };
    const state = vendingReducer(readyState({ insertedCoins: [200] }), {
      type: 'purchaseSucceeded',
      product: { ...water, quantity: 1 },
      change: [100],
      cashbox,
    });
    expect(state.products[0]!.quantity).toBe(1);
    expect(state.insertedCoins).toEqual([]);
    expect(state.returnedCoins).toEqual([100]);
    expect(state.cashbox).toEqual(cashbox);
    expect(state.purchaseResult).toEqual({
      kind: 'success',
      productName: 'Water',
      change: [100],
    });
  });

  it('records a failed purchase without changing stock or credit', () => {
    const before = readyState({ insertedCoins: [50] });
    const state = vendingReducer(before, {
      type: 'purchaseFailed',
      message: 'Insert more money to buy this product.',
    });
    expect(state.products).toEqual(before.products);
    expect(state.insertedCoins).toEqual([50]);
    expect(state.purchaseResult).toEqual({
      kind: 'error',
      message: 'Insert more money to buy this product.',
    });
  });

  it('returns the inserted coins without changing products', () => {
    const before = readyState({ insertedCoins: [100, 20] });
    const state = vendingReducer(before, { type: 'transactionReset' });
    expect(state.products).toEqual(before.products);
    expect(state.insertedCoins).toEqual([]);
    expect(state.returnedCoins).toEqual([100, 20]);
  });

  it('supports product CRUD', () => {
    const snack: Product = { id: 'snack', name: 'Snack', priceCents: 150, quantity: 4 };
    const added = vendingReducer(readyState(), { type: 'productAdded', product: snack });
    const updated = vendingReducer(added, {
      type: 'productUpdated',
      product: { ...snack, quantity: 5 },
    });
    const deleted = vendingReducer(updated, {
      type: 'productDeleted',
      productId: 'snack',
    });
    expect(added.products).toHaveLength(2);
    expect(updated.products.find(({ id }) => id === 'snack')?.quantity).toBe(5);
    expect(deleted.products).toEqual([water]);
  });

  it('removes an inserted coin by index', () => {
    const state = vendingReducer(readyState({ insertedCoins: [100, 20] }), {
      type: 'insertedCoinRemoved',
      index: 0,
    });
    expect(state.insertedCoins).toEqual([20]);
  });

  it('tracks loading start and failure', () => {
    const started = vendingReducer(readyState(), { type: 'productsLoadStarted' });
    expect(started.loading).toBe(true);
    expect(started.loadError).toBeNull();

    const failed = vendingReducer(started, {
      type: 'productsLoadFailed',
      error: 'boom',
    });
    expect(failed.loading).toBe(false);
    expect(failed.loadError).toBe('boom');
  });

  it('shows and dismisses notices', () => {
    const withNotice = vendingReducer(readyState(), {
      type: 'noticeShown',
      notice: { kind: 'error', text: 'Boom' },
    });
    expect(withNotice.notice).toEqual({ kind: 'error', text: 'Boom' });
    expect(vendingReducer(withNotice, { type: 'messageDismissed' }).notice).toBeNull();
  });

  it('dismisses purchase results', () => {
    const purchased = vendingReducer(readyState({ insertedCoins: [100] }), {
      type: 'purchaseSucceeded',
      product: { ...water, quantity: 1 },
      change: [],
      cashbox: initialVendingState.cashbox,
    });
    expect(purchased.purchaseResult).toBeTruthy();
    expect(
      vendingReducer(purchased, { type: 'purchaseResultDismissed' }).purchaseResult,
    ).toBeNull();
  });
});
