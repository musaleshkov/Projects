import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { Product } from '../types';
import { ProductManager } from './ProductManager';

const products: Product[] = [
  { id: 'water', name: 'Water', priceCents: 100, quantity: 2 },
  { id: 'tea', name: 'Tea', priceCents: 140, quantity: 3 },
];

const cashbox = { 10: 1, 20: 1, 50: 1, 100: 1, 200: 1 };

function renderManager(overrides: Partial<Parameters<typeof ProductManager>[0]> = {}) {
  const props = {
    products,
    cashbox,
    onAdd: vi.fn(),
    onUpdate: vi.fn(),
    onDelete: vi.fn(),
    ...overrides,
  };
  render(<ProductManager {...props} />);
  return props;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('ProductManager', () => {
  it('deletes a product when confirmed', async () => {
    const user = userEvent.setup();
    const props = renderManager({ onConfirmDelete: () => true });

    await user.click(screen.getAllByRole('button', { name: 'Delete' })[0]!);

    expect(props.onDelete).toHaveBeenCalledWith('water');
  });

  it('keeps a product when deletion is declined', async () => {
    const user = userEvent.setup();
    const props = renderManager({ onConfirmDelete: () => false });

    await user.click(screen.getAllByRole('button', { name: 'Delete' })[1]!);

    expect(props.onDelete).not.toHaveBeenCalled();
  });

  it('updates a product through the edit form', async () => {
    const user = userEvent.setup();
    const props = renderManager();

    await user.click(screen.getAllByRole('button', { name: 'Edit' })[0]!);
    const nameInput = screen.getByLabelText('Product name');
    await user.clear(nameInput);
    await user.type(nameInput, 'Sparkling Water');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(props.onUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'water', name: 'Sparkling Water' }),
    );
  });

  it('adds and removes an image in the catalog', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = input instanceof Request ? input.url : String(input);
      const method = init?.method ?? 'GET';
      if (method === 'GET' && url === '/api/product-images') {
        return new Response(
          JSON.stringify([{ id: 'water', label: 'Water', url: '/products/water.png' }]),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (method === 'POST' && url === '/api/product-images') {
        return new Response(
          JSON.stringify({ id: 'soda', label: 'Soda', url: '/products/soda.png' }),
          { status: 201, headers: { 'Content-Type': 'application/json' } },
        );
      }
      if (method === 'DELETE' && url === '/api/product-images/water') {
        return new Response(null, { status: 204 });
      }
      return new Response(null, { status: 404 });
    });

    const user = userEvent.setup();
    renderManager();

    expect(
      await screen.findByRole('button', { name: 'Remove image Water' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Remove image Water' }));
    expect(
      screen.queryByRole('button', { name: 'Remove image Water' }),
    ).not.toBeInTheDocument();

    await user.type(screen.getByLabelText('Image label'), 'Soda');
    await user.type(screen.getByLabelText('Image URL'), '/products/soda.png');
    await user.click(screen.getByRole('button', { name: 'Add image' }));

    expect(
      await screen.findByRole('button', { name: 'Remove image Soda' }),
    ).toBeInTheDocument();
  });
});
