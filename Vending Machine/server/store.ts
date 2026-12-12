import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

import { INITIAL_CASHBOX } from '../shared/domain/cashbox.js';
import type { Cashbox } from '../shared/types.js';

/**
 * A tiny JSON file store. The first `read` loads the file into memory; `write`
 * persists via an atomic temp-file + rename so a crash mid-write never leaves a
 * half-written data file. When `createDefault` is provided, a missing file is
 * treated as that default value instead of an error.
 */
export class JsonFile<T> {
  private cached: T | null = null;

  constructor(
    private readonly filePath: string,
    private readonly createDefault?: () => T,
  ) {}

  async read(): Promise<T> {
    if (this.cached !== null) {
      return this.cached;
    }
    try {
      this.cached = JSON.parse(await readFile(this.filePath, 'utf8')) as T;
    } catch (error) {
      if (this.createDefault) {
        this.cached = this.createDefault();
      } else {
        throw error;
      }
    }
    return this.cached;
  }

  async write(value: T): Promise<void> {
    this.cached = value;
    await mkdir(dirname(this.filePath), { recursive: true });
    const tempPath = `${this.filePath}.tmp`;
    await writeFile(tempPath, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
    await rename(tempPath, this.filePath);
  }
}

/** A persisted, id-keyed collection of records. */
export class CollectionStore<T extends { id: string }> {
  constructor(private readonly file: JsonFile<T[]>) {}

  async list(): Promise<T[]> {
    return [...(await this.file.read())];
  }

  async get(id: string): Promise<T | undefined> {
    return (await this.file.read()).find((item) => item.id === id);
  }

  async create(item: T): Promise<T> {
    const items = await this.file.read();
    items.push(item);
    await this.file.write(items);
    return item;
  }

  async update(id: string, item: T): Promise<T | undefined> {
    const items = await this.file.read();
    const index = items.findIndex((candidate) => candidate.id === id);
    if (index === -1) {
      return undefined;
    }
    items[index] = item;
    await this.file.write(items);
    return item;
  }

  async delete(id: string): Promise<boolean> {
    const items = await this.file.read();
    const next = items.filter((item) => item.id !== id);
    if (next.length === items.length) {
      return false;
    }
    await this.file.write(next);
    return true;
  }
}

/** The machine's coin reserve, persisted with a sensible starting balance. */
export class CashboxStore {
  private readonly file: JsonFile<Cashbox>;

  constructor(filePath: string) {
    this.file = new JsonFile<Cashbox>(filePath, () => ({ ...INITIAL_CASHBOX }));
  }

  async read(): Promise<Cashbox> {
    return this.file.read();
  }

  async write(cashbox: Cashbox): Promise<void> {
    await this.file.write(cashbox);
  }
}
