import { INITIAL_CASHBOX } from '@shared/domain/cashbox';
import { isAcceptedCoin } from '@shared/domain/money';

import type { Cashbox, Coin, Notice, Product, PurchaseResultNotice } from '../types';
import {
  coinAdded,
  coinRejected,
  coinsReturned,
  productAdded,
  productDeleted,
  productUpdated,
} from './notifications';

export interface VendingState {
  products: Product[];
  insertedCoins: Coin[];
  returnedCoins: Coin[];
  cashbox: Cashbox;
  loading: boolean;
  loadError: string | null;
  notice: Notice | null;
  purchaseResult: PurchaseResultNotice | null;
}

export type VendingAction =
  | { type: 'productsLoadStarted' }
  | { type: 'productsLoadSucceeded'; products: Product[] }
  | { type: 'productsLoadFailed'; error: string }
  | { type: 'cashboxLoaded'; cashbox: Cashbox }
  | { type: 'coinInserted'; coin: number }
  | { type: 'insertedCoinRemoved'; index: number }
  | { type: 'transactionReset' }
  | { type: 'purchaseSucceeded'; product: Product; change: Coin[]; cashbox: Cashbox }
  | { type: 'purchaseFailed'; message: string }
  | { type: 'productAdded'; product: Product }
  | { type: 'productUpdated'; product: Product }
  | { type: 'productDeleted'; productId: string }
  | { type: 'noticeShown'; notice: Notice }
  | { type: 'messageDismissed' }
  | { type: 'purchaseResultDismissed' };

export const initialVendingState: VendingState = {
  products: [],
  insertedCoins: [],
  returnedCoins: [],
  cashbox: INITIAL_CASHBOX,
  loading: true,
  loadError: null,
  notice: null,
  purchaseResult: null,
};

export function vendingReducer(state: VendingState, action: VendingAction): VendingState {
  switch (action.type) {
    case 'productsLoadStarted':
      return { ...state, loading: true, loadError: null };
    case 'productsLoadSucceeded':
      return { ...state, loading: false, loadError: null, products: action.products };
    case 'productsLoadFailed':
      return { ...state, loading: false, loadError: action.error };
    case 'cashboxLoaded':
      return { ...state, cashbox: action.cashbox };
    case 'coinInserted':
      if (!isAcceptedCoin(action.coin)) {
        return { ...state, notice: coinRejected() };
      }
      return {
        ...state,
        insertedCoins: [...state.insertedCoins, action.coin],
        returnedCoins: [],
        notice: coinAdded(action.coin),
      };
    case 'purchaseSucceeded':
      return {
        ...state,
        products: state.products.map((candidate) =>
          candidate.id === action.product.id ? action.product : candidate,
        ),
        insertedCoins: [],
        returnedCoins: action.change,
        cashbox: action.cashbox,
        notice: null,
        purchaseResult: {
          kind: 'success',
          productName: action.product.name,
          change: action.change,
        },
      };
    case 'purchaseFailed':
      return {
        ...state,
        notice: null,
        purchaseResult: { kind: 'error', message: action.message },
      };
    case 'insertedCoinRemoved':
      return {
        ...state,
        insertedCoins: state.insertedCoins.filter((_, index) => index !== action.index),
        returnedCoins: [],
      };
    case 'transactionReset':
      return {
        ...state,
        returnedCoins: state.insertedCoins,
        insertedCoins: [],
        notice: coinsReturned(state.insertedCoins.length),
      };
    case 'productAdded':
      return {
        ...state,
        products: [...state.products, action.product],
        notice: productAdded(action.product.name),
      };
    case 'productUpdated':
      return {
        ...state,
        products: state.products.map((product) =>
          product.id === action.product.id ? action.product : product,
        ),
        notice: productUpdated(action.product.name),
      };
    case 'productDeleted': {
      const deleted = state.products.find(({ id }) => id === action.productId);
      return {
        ...state,
        products: state.products.filter(({ id }) => id !== action.productId),
        notice: productDeleted(deleted?.name ?? null),
      };
    }
    case 'noticeShown':
      return { ...state, notice: action.notice };
    case 'messageDismissed':
      return { ...state, notice: null };
    case 'purchaseResultDismissed':
      return { ...state, purchaseResult: null };
    default:
      return assertNever(action);
  }
}

function assertNever(value: never): never {
  throw new Error(`Unhandled action: ${JSON.stringify(value)}`);
}
