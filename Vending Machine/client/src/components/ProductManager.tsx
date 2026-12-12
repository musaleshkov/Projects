import { cashboxTotal } from '@shared/domain/cashbox';
import { formatMoney } from '@shared/domain/money';
import { MAX_QUANTITY } from '@shared/domain/productValidation';
import { type FormEvent, useEffect, useState } from 'react';

import {
  createProductImage,
  deleteProductImage,
  fetchProductImages,
  type ProductImageOption,
} from '../api/productImagesApi';
import { ACCEPTED_COINS, type Cashbox, type Product, type ProductDraft } from '../types';
import { ProductForm } from './ProductForm';

interface ProductManagerProps {
  products: Product[];
  cashbox: Cashbox;
  onAdd: (draft: ProductDraft) => Promise<boolean>;
  onUpdate: (product: Product) => Promise<boolean>;
  onDelete: (productId: string) => Promise<boolean>;
  onConfirmDelete?: (message: string) => boolean;
}

export function ProductManager({
  products,
  cashbox,
  onAdd,
  onUpdate,
  onDelete,
  onConfirmDelete,
}: ProductManagerProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [images, setImages] = useState<ProductImageOption[]>([]);
  const [imageLabel, setImageLabel] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imageError, setImageError] = useState<string | null>(null);
  const editingProduct = products.find(({ id }) => id === editingId);

  useEffect(() => {
    const controller = new AbortController();
    fetchProductImages(controller.signal)
      .then(setImages)
      .catch(() => {});
    return () => controller.abort();
  }, []);

  async function handleSave(draft: ProductDraft, id?: string): Promise<boolean> {
    if (id) {
      const updated = await onUpdate({ ...draft, id });
      if (updated) {
        setEditingId(null);
      }
      return updated;
    }
    return onAdd(draft);
  }

  async function handleDelete(product: Product) {
    const confirm = onConfirmDelete ?? ((message: string) => window.confirm(message));
    if (confirm(`Delete ${product.name}? This removes it from the machine.`)) {
      if (await onDelete(product.id)) {
        if (editingId === product.id) {
          setEditingId(null);
        }
      }
    }
  }

  async function handleAddImage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setImageError(null);
    try {
      const image = await createProductImage({
        label: imageLabel.trim(),
        url: imageUrl.trim(),
      });
      setImages((current) => [...current, image]);
      setImageLabel('');
      setImageUrl('');
    } catch (error) {
      setImageError(messageOf(error));
    }
  }

  async function handleDeleteImage(id: string) {
    setImageError(null);
    try {
      await deleteProductImage(id);
      setImages((current) => current.filter((image) => image.id !== id));
    } catch (error) {
      setImageError(messageOf(error));
    }
  }

  return (
    <section className="manager" aria-labelledby="manager-title">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Server-backed inventory</p>
          <h2 id="manager-title">Manage inventory</h2>
        </div>
        <p>Changes are saved to the server and persist across reloads.</p>
      </div>

      <div className="manager__form-card">
        <h3>{editingProduct ? `Edit ${editingProduct.name}` : 'Add a product'}</h3>
        <ProductForm
          key={editingProduct?.id ?? 'new-product'}
          product={editingProduct}
          onSave={handleSave}
          onCancel={() => setEditingId(null)}
        />
      </div>

      <section className="cashbox-summary" aria-labelledby="cashbox-title">
        <div>
          <p className="eyebrow">Machine funds</p>
          <h3 id="cashbox-title">Change reserve</h3>
          <p>{formatMoney(cashboxTotal(cashbox))} available for future transactions</p>
        </div>
        <dl>
          {ACCEPTED_COINS.map((coin) => (
            <div key={coin}>
              <dt>{formatMoney(coin)}</dt>
              <dd>{cashbox[coin]}</dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="inventory-list" aria-label="Current products">
        {products.map((product) => (
          <article className="inventory-row" key={product.id}>
            <div className="inventory-row__identity">
              {product.image ? (
                <img className="inventory-row__image" src={product.image} alt="" />
              ) : (
                <span className="inventory-row__mark" aria-hidden="true">
                  {product.name.slice(0, 1).toUpperCase()}
                </span>
              )}
              <div>
                <h3>{product.name}</h3>
                <p>{product.id}</p>
              </div>
            </div>
            <dl className="inventory-row__stats">
              <div>
                <dt>Price</dt>
                <dd>{formatMoney(product.priceCents)}</dd>
              </div>
              <div>
                <dt>Stock</dt>
                <dd>
                  {product.quantity} / {MAX_QUANTITY}
                </dd>
              </div>
            </dl>
            <div className="inventory-row__actions">
              <button
                className="button button--ghost"
                type="button"
                onClick={() => setEditingId(product.id)}
              >
                Edit
              </button>
              <button
                className="button button--danger"
                type="button"
                onClick={() => handleDelete(product)}
              >
                Delete
              </button>
            </div>
          </article>
        ))}
      </div>

      <section className="image-catalog" aria-labelledby="image-catalog-title">
        <h3 id="image-catalog-title">Image catalog</h3>
        <form className="image-catalog__form" onSubmit={handleAddImage}>
          <input
            value={imageLabel}
            onChange={(event) => setImageLabel(event.target.value)}
            aria-label="Image label"
            placeholder="Label"
            required
          />
          <input
            value={imageUrl}
            onChange={(event) => setImageUrl(event.target.value)}
            aria-label="Image URL"
            placeholder="/products/name.png"
            required
          />
          <button className="button button--ghost" type="submit">
            Add image
          </button>
        </form>
        {imageError && <p className="image-catalog__error">{imageError}</p>}
        <ul className="image-catalog__list">
          {images.map((image) => (
            <li key={image.id}>
              <img src={image.url} alt="" />
              <span>{image.label}</span>
              <button
                className="button button--ghost"
                type="button"
                onClick={() => handleDeleteImage(image.id)}
                aria-label={`Remove image ${image.label}`}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      </section>
    </section>
  );
}

function messageOf(error: unknown): string {
  return error instanceof Error && error.message ? error.message : 'Something went wrong.';
}
