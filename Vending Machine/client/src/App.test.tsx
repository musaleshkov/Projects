import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import App from './App';

const products = [
  { id: 'water', name: 'Water', priceCents: 100, quantity: 2 },
  { id: 'tea', name: 'Tea', priceCents: 140, quantity: 0 },
];

const cashbox = { 10: 12, 20: 10, 50: 8, 100: 6, 200: 4 };

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

type Route = (url: string, init?: RequestInit) => Response | Promise<Response>;

function mockFetch(routes: Record<string, Route>) {
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = input instanceof Request ? input.url : String(input);
    const key = `${init?.method ?? 'GET'} ${url}`;
    const route = routes[key] ?? routes[url];
    return route ? route(url, init) : jsonResponse(null, 404);
  });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('App', () => {
  it('loads products and completes a purchase', async () => {
    mockFetch({
      'GET /api/products': () => jsonResponse(products),
      'GET /api/cashbox': () => jsonResponse(cashbox),
      'POST /api/purchase': () =>
        jsonResponse({
          change: [],
          product: { ...products[0], quantity: 1 },
          cashbox: { ...cashbox, 100: 7 },
        }),
    });
    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByRole('heading', { name: 'Water' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Insert €1.00' }));
    await user.click(screen.getByRole('button', { name: 'Buy Water for €1.00' }));

    expect(
      await screen.findByText('Water dispensed with exact payment.'),
    ).toBeInTheDocument();
    expect(screen.getByText('1 available')).toBeInTheDocument();
  });

  it('adds a product on the server', async () => {
    mockFetch({
      'GET /api/products': () => jsonResponse(products),
      'GET /api/cashbox': () => jsonResponse(cashbox),
      'GET /api/product-images': () => jsonResponse([]),
      'POST /api/products': () =>
        jsonResponse(
          { id: 'crackers', name: 'Crackers', priceCents: 100, quantity: 1, category: 'snacks' },
          201,
        ),
    });
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('heading', { name: 'Water' });

    await user.click(screen.getByRole('button', { name: 'Manage inventory' }));
    await user.clear(screen.getByLabelText('Product name'));
    await user.type(screen.getByLabelText('Product name'), 'Crackers');
    await user.click(screen.getByRole('button', { name: 'Add product' }));

    expect(await screen.findByRole('heading', { name: 'Crackers' })).toBeInTheDocument();
  });

  it('shows a recoverable API error', async () => {
    mockFetch({
      'GET /api/products': () => new Response(null, { status: 500 }),
      'GET /api/cashbox': () => jsonResponse(cashbox),
    });
    render(<App />);

    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent(
        'Products are temporarily unavailable',
      ),
    );
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });
});
