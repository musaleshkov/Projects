import type { Cashbox, Coin } from './domain/coins.js';
import type { ProductCategory } from './domain/productCategory.js';

export { ACCEPTED_COINS } from './domain/coins.js';
export { PRODUCT_CATEGORIES } from './domain/productCategory.js';

export type { Cashbox, Coin, ProductCategory };

export interface Product {
  id: string;
  name: string;
  priceCents: number;
  quantity: number;
  category?: ProductCategory;
  image?: string;
}

export type ProductDraft = Omit<Product, 'id'>;

export interface ProductImage {
  id: string;
  label: string;
  url: string;
}
