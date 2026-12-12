import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { type AppDependencies,createApp } from './app.js';

const products = [
  { id: 'water', name: 'Water', priceCents: 100, quantity: 2, category: 'drinks' },
  { id: 'candy', name: 'Candy', priceCents: 130, quantity: 3, category: 'sweets' },
];

const images = [{ id: 'water', label: 'Water', url: '/products/water.png' }];

let dir: string;
let app: ReturnType<typeof createApp>;

function dependencies(): AppDependencies {
  return {
    productsFile: join(dir, 'products.json'),
    productImagesFile: join(dir, 'product-images.json'),
    cashboxFile: join(dir, 'cashbox.json'),
  };
}

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'vending-machine-'));
  await writeFile(join(dir, 'products.json'), JSON.stringify(products), 'utf8');
  await writeFile(join(dir, 'product-images.json'), JSON.stringify(images), 'utf8');
  app = createApp(dependencies());
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe('API', () => {
  it('reports health', async () => {
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('lists and returns individual products', async () => {
    const list = await request(app).get('/api/products');
    expect(list.status).toBe(200);
    expect(list.body).toEqual(products);

    const one = await request(app).get('/api/products/water');
    expect(one.status).toBe(200);
    expect(one.body).toEqual(products[0]);
  });

  it('returns 404 for a missing product', async () => {
    const response = await request(app).get('/api/products/missing');
    expect(response.status).toBe(404);
    expect(response.body).toEqual({ message: 'Product not found.' });
  });

  it('creates a product with a generated id', async () => {
    const response = await request(app)
      .post('/api/products')
      .send({ name: 'Sparkling Water', priceCents: 140, quantity: 4, category: 'drinks' });
    expect(response.status).toBe(201);
    expect(response.body).toEqual(
      expect.objectContaining({
        id: 'sparkling-water',
        name: 'Sparkling Water',
        priceCents: 140,
        quantity: 4,
      }),
    );
  });

  it('rejects an invalid product with field errors', async () => {
    const response = await request(app)
      .post('/api/products')
      .send({ name: '', priceCents: 105, quantity: 16 });
    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Validation failed.');
    expect(response.body.errors).toEqual({
      name: 'Enter a product name.',
      priceCents: 'Use a positive price in 10-cent increments.',
      quantity: 'Quantity must be a whole number from 0 to 15.',
    });
  });

  it('updates an existing product', async () => {
    const response = await request(app)
      .put('/api/products/water')
      .send({ name: 'Water', priceCents: 110, quantity: 5 });
    expect(response.status).toBe(200);
    expect(response.body).toEqual(
      expect.objectContaining({ id: 'water', priceCents: 110, quantity: 5 }),
    );
  });

  it('returns 404 when updating a missing product', async () => {
    const response = await request(app)
      .put('/api/products/missing')
      .send({ name: 'Missing', priceCents: 100, quantity: 1 });
    expect(response.status).toBe(404);
  });

  it('deletes a product and reports when it is already gone', async () => {
    const deleted = await request(app).delete('/api/products/water');
    expect(deleted.status).toBe(204);

    const again = await request(app).delete('/api/products/water');
    expect(again.status).toBe(404);
  });

  it('persists products across application restarts', async () => {
    await request(app)
      .post('/api/products')
      .send({ name: 'Snack', priceCents: 150, quantity: 4 });

    const restarted = createApp(dependencies());
    const response = await request(restarted).get('/api/products');
    expect(response.body).toEqual(
      expect.arrayContaining([expect.objectContaining({ name: 'Snack' })]),
    );
  });

  it('lists and creates product images', async () => {
    const list = await request(app).get('/api/product-images');
    expect(list.status).toBe(200);
    expect(list.body).toEqual(images);

    const created = await request(app)
      .post('/api/product-images')
      .send({ label: 'Sparkling water', url: '/products/sparkling-water.png' });
    expect(created.status).toBe(201);
    expect(created.body).toEqual(
      expect.objectContaining({
        id: 'sparkling-water',
        label: 'Sparkling water',
        url: '/products/sparkling-water.png',
      }),
    );
  });

  it('rejects an invalid product image', async () => {
    const response = await request(app)
      .post('/api/product-images')
      .send({ label: '', url: '' });
    expect(response.status).toBe(400);
    expect(response.body.errors).toEqual({
      label: 'Enter an image label.',
      url: 'Enter an image URL.',
    });
  });

  it('updates and deletes product images', async () => {
    const updated = await request(app)
      .put('/api/product-images/water')
      .send({ label: 'Bottled water', url: '/products/water.png' });
    expect(updated.status).toBe(200);
    expect(updated.body.label).toBe('Bottled water');

    const deleted = await request(app).delete('/api/product-images/water');
    expect(deleted.status).toBe(204);
  });

  it('exposes the machine cashbox', async () => {
    const response = await request(app).get('/api/cashbox');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ 10: 12, 20: 10, 50: 8, 100: 6, 200: 4 });
  });

  it('completes a purchase and returns change', async () => {
    const response = await request(app)
      .post('/api/purchase')
      .send({ productId: 'water', insertedCoins: [200] });
    expect(response.status).toBe(200);
    expect(response.body.change).toEqual([100]);
    expect(response.body.product.quantity).toBe(1);
    expect(response.body.cashbox[200]).toBe(5);
    expect(response.body.cashbox[100]).toBe(5);
  });

  it('rejects insufficient credit without changing stock', async () => {
    const response = await request(app)
      .post('/api/purchase')
      .send({ productId: 'water', insertedCoins: [50] });
    expect(response.status).toBe(400);
    expect(response.body).toEqual({ message: 'Insert more money to buy this product.' });

    const product = await request(app).get('/api/products/water');
    expect(product.body.quantity).toBe(2);
  });

  it('rejects a missing product and invalid coins', async () => {
    const missing = await request(app)
      .post('/api/purchase')
      .send({ productId: 'missing', insertedCoins: [100] });
    expect(missing.status).toBe(404);

    const invalid = await request(app)
      .post('/api/purchase')
      .send({ productId: 'water', insertedCoins: [25] });
    expect(invalid.status).toBe(400);
    expect(invalid.body).toEqual({ message: 'That coin is not accepted.' });
  });

  it('rejects a purchase when exact change is unavailable', async () => {
    await writeFile(
      join(dir, 'cashbox.json'),
      JSON.stringify({ 10: 0, 20: 0, 50: 0, 100: 0, 200: 1 }),
      'utf8',
    );
    const response = await request(app)
      .post('/api/purchase')
      .send({ productId: 'candy', insertedCoins: [200] });
    expect(response.status).toBe(400);
    expect(response.body).toEqual({ message: 'The machine cannot return exact change.' });

    const product = await request(app).get('/api/products/candy');
    expect(product.body.quantity).toBe(3);
  });

  it('returns a 400 for a malformed JSON body', async () => {
    const response = await request(app)
      .post('/api/products')
      .set('Content-Type', 'application/json')
      .send('{not valid json');
    expect(response.status).toBe(400);
    expect(response.body).toEqual({ message: 'Invalid JSON body.' });
  });

  it('serves the client application for html requests', async () => {
    const response = await request(app).get('/').set('Accept', 'text/html');
    expect(response.status).toBe(200);
    expect(response.type).toMatch(/html/);
  });
});
