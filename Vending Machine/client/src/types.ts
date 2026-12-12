import type { Coin } from '@shared/types';

export type {
  Cashbox,
  Coin,
  Product,
  ProductCategory,
  ProductDraft,
  ProductImage,
} from '@shared/types';
export {
  ACCEPTED_COINS,
  PRODUCT_CATEGORIES,
} from '@shared/types';

export type MessageKind = 'success' | 'error' | 'info';

export interface Notice {
  kind: MessageKind;
  text: string;
}

export type PurchaseResultNotice =
  | { kind: 'success'; productName: string; change: Coin[] }
  | { kind: 'error'; message: string };
