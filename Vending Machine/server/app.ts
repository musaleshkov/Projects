import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';

import { isAcceptedCoin } from '../shared/domain/money.js';
import { PRODUCT_CATEGORIES, type ProductCategory } from '../shared/domain/productCategory.js';
import { createProductId, createSlugId } from '../shared/domain/productId.js';
import { validateProduct } from '../shared/domain/productValidation.js';
import { processPurchase } from '../shared/domain/vendingTransaction.js';
import type {
  Coin,
  Product,
  ProductDraft,
  ProductImage,
} from '../shared/types.js';
import { CashboxStore, CollectionStore, JsonFile } from './store.js';

export interface AppDependencies {
  productsFile?: string;
  productImagesFile?: string;
  cashboxFile?: string;
}

export function createApp(deps: AppDependencies = {}) {
  const productsFile =
    deps.productsFile ?? fileURLToPath(new URL('./data/products.json', import.meta.url));
  const productImagesFile =
    deps.productImagesFile ??
    fileURLToPath(new URL('./data/product-images.json', import.meta.url));
  const cashboxFile =
    deps.cashboxFile ?? fileURLToPath(new URL('./data/cashbox.json', import.meta.url));

  const products = new CollectionStore<Product>(new JsonFile<Product[]>(productsFile));
  const images = new CollectionStore<ProductImage>(
    new JsonFile<ProductImage[]>(productImagesFile),
  );
  const cashbox = new CashboxStore(cashboxFile);

  const clientPath = fileURLToPath(new URL('../client', import.meta.url));

  const app = express();
  app.use(cors());
  app.use(express.json());


  app.get('/api/health', (_request, response) => {
    response.json({ status: 'ok' });
  });

  app.get('/api/products', async (_request, response, next) => {
    try {
      response.json(await products.list());
    } catch (error) {
      next(error);
    }
  });

  app.get('/api/products/:id', async (request, response, next) => {
    try {
      const product = await products.get(request.params.id ?? '');
      if (!product) {
        response.status(404).json({ message: 'Product not found.' });
        return;
      }
      response.json(product);
    } catch (error) {
      next(error);
    }
  });

  app.post('/api/products', async (request, response, next) => {
    try {
      const draft = parseProductDraft(request.body);
      const result = validateProduct(draft);
      if (!result.valid) {
        response.status(400).json({ message: 'Validation failed.', errors: result.errors });
        return;
      }
      const product: Product = {
        ...draft,
        id: createProductId(draft.name, await products.list()),
      };
      response.status(201).json(await products.create(product));
    } catch (error) {
      next(error);
    }
  });

  app.put('/api/products/:id', async (request, response, next) => {
    try {
      const draft = parseProductDraft(request.body);
      const result = validateProduct(draft);
      if (!result.valid) {
        response.status(400).json({ message: 'Validation failed.', errors: result.errors });
        return;
      }
      const product: Product = { ...draft, id: request.params.id ?? '' };
      const updated = await products.update(product.id, product);
      if (!updated) {
        response.status(404).json({ message: 'Product not found.' });
        return;
      }
      response.json(updated);
    } catch (error) {
      next(error);
    }
  });

  app.delete('/api/products/:id', async (request, response, next) => {
    try {
      const deleted = await products.delete(request.params.id ?? '');
      if (!deleted) {
        response.status(404).json({ message: 'Product not found.' });
        return;
      }
      response.status(204).end();
    } catch (error) {
      next(error);
    }
  });

  app.get('/api/product-images', async (_request, response, next) => {
    try {
      response.json(await images.list());
    } catch (error) {
      next(error);
    }
  });

  app.post('/api/product-images', async (request, response, next) => {
    try {
      const draft = parseImageDraft(request.body);
      const errors = validateImageDraft(draft);
      if (Object.keys(errors).length > 0) {
        response.status(400).json({ message: 'Validation failed.', errors });
        return;
      }
      const image: ProductImage = {
        ...draft,
        id: createSlugId(draft.label, (await images.list()).map((item) => item.id), 'image'),
      };
      response.status(201).json(await images.create(image));
    } catch (error) {
      next(error);
    }
  });

  app.put('/api/product-images/:id', async (request, response, next) => {
    try {
      const draft = parseImageDraft(request.body);
      const errors = validateImageDraft(draft);
      if (Object.keys(errors).length > 0) {
        response.status(400).json({ message: 'Validation failed.', errors });
        return;
      }
      const image: ProductImage = { ...draft, id: request.params.id ?? '' };
      const updated = await images.update(image.id, image);
      if (!updated) {
        response.status(404).json({ message: 'Product image not found.' });
        return;
      }
      response.json(updated);
    } catch (error) {
      next(error);
    }
  });

  app.delete('/api/product-images/:id', async (request, response, next) => {
    try {
      const deleted = await images.delete(request.params.id ?? '');
      if (!deleted) {
        response.status(404).json({ message: 'Product image not found.' });
        return;
      }
      response.status(204).end();
    } catch (error) {
      next(error);
    }
  });

  app.get('/api/cashbox', async (_request, response, next) => {
    try {
      response.json(await cashbox.read());
    } catch (error) {
      next(error);
    }
  });

  app.post('/api/purchase', async (request, response, next) => {
    try {
      const body = isRecord(request.body) ? request.body : {};
      const productId = typeof body.productId === 'string' ? body.productId : '';
      if (!productId) {
        response.status(400).json({ message: 'A product id is required.' });
        return;
      }

      const rawCoins = body.insertedCoins;
      if (!Array.isArray(rawCoins) || !rawCoins.every(isValidInsertedCoin)) {
        response.status(400).json({ message: 'That coin is not accepted.' });
        return;
      }
      const insertedCoins = rawCoins as Coin[];

      const product = await products.get(productId);
      if (!product) {
        response.status(404).json({ message: 'Product not found.' });
        return;
      }

      const currentCashbox = await cashbox.read();
      const result = processPurchase(product, insertedCoins, currentCashbox);
      if (!result.success) {
        response.status(400).json({ message: result.reason });
        return;
      }

      const updatedProduct: Product = { ...product, quantity: product.quantity - 1 };
      await products.update(product.id, updatedProduct);
      await cashbox.write(result.cashbox);
      response.json({
        change: result.change,
        product: updatedProduct,
        cashbox: result.cashbox,
      });
    } catch (error) {
      next(error);
    }
  });

  if (existsSync(join(clientPath, 'index.html'))) {
    app.use(express.static(clientPath));
    app.use((request, response, next) => {
      if (request.method === 'GET' && request.accepts('html')) {
        response.sendFile(join(clientPath, 'index.html'));
        return;
      }
      next();
    });
  }

  app.use(
    (error: unknown, _request: Request, response: Response, _next: NextFunction) => {
      const parseFailed =
        typeof error === 'object' &&
        error !== null &&
        (error as { type?: unknown }).type === 'entity.parse.failed';
      if (!parseFailed) {
        console.error(error);
      }
      const status = parseFailed ? 400 : 500;
      const message = parseFailed
        ? 'Invalid JSON body.'
        : error instanceof Error
          ? error.message
          : 'Internal server error.';
      response.status(status).json({ message });
    },
  );

  return app;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isProductCategory(value: unknown): ProductCategory | undefined {
  if (typeof value !== 'string') return undefined;
  return PRODUCT_CATEGORIES.includes(value as ProductCategory)
    ? (value as ProductCategory)
    : undefined;
}

function parseProductDraft(body: unknown): ProductDraft {
  const record = isRecord(body) ? body : {};
  const category = isProductCategory(record.category);
  const image =
    typeof record.image === 'string' && record.image.trim() ? record.image : undefined;
  return {
    name: typeof record.name === 'string' ? record.name : '',
    priceCents: typeof record.priceCents === 'number' ? record.priceCents : Number.NaN,
    quantity: typeof record.quantity === 'number' ? record.quantity : Number.NaN,
    ...(category ? { category } : {}),
    ...(image ? { image } : {}),
  };
}

function parseImageDraft(body: unknown): { label: string; url: string } {
  const record = isRecord(body) ? body : {};
  return {
    label: typeof record.label === 'string' ? record.label : '',
    url: typeof record.url === 'string' ? record.url : '',
  };
}

function validateImageDraft(draft: { label: string; url: string }): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!draft.label.trim()) errors.label = 'Enter an image label.';
  if (!draft.url.trim()) errors.url = 'Enter an image URL.';
  return errors;
}

function isValidInsertedCoin(value: unknown): value is Coin {
  return typeof value === 'number' && isAcceptedCoin(value);
}
