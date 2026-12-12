export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly fieldErrors?: Record<string, string>,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function fetchJson(
  url: string,
  loadErrorMessage: string,
  signal?: AbortSignal,
): Promise<unknown> {
  const response = await fetch(url, { signal });
  return parseResponse(response, loadErrorMessage);
}

export async function requestJson(
  url: string,
  options: {
    method: 'POST' | 'PUT' | 'DELETE';
    body?: unknown;
    signal?: AbortSignal;
  },
): Promise<unknown> {
  const response = await fetch(url, {
    method: options.method,
    signal: options.signal,
    headers: options.body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
  return parseResponse(response, 'The request could not be completed.');
}

async function parseResponse(response: Response, fallbackMessage: string): Promise<unknown> {
  const payload = await readPayload(response);
  if (!response.ok) {
    throw new ApiError(
      extractMessage(payload, fallbackMessage),
      response.status,
      extractFieldErrors(payload),
    );
  }
  return payload;
}

async function readPayload(response: Response): Promise<unknown> {
  if (response.status === 204) {
    return null;
  }
  const text = await response.text();
  if (!text) {
    return null;
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

function extractMessage(payload: unknown, fallback: string): string {
  if (isRecord(payload) && typeof payload.message === 'string' && payload.message) {
    return payload.message;
  }
  return fallback;
}

function extractFieldErrors(payload: unknown): Record<string, string> | undefined {
  if (!isRecord(payload) || !isRecord(payload.errors)) {
    return undefined;
  }
  const errors: Record<string, string> = {};
  for (const [key, value] of Object.entries(payload.errors)) {
    if (typeof value === 'string') {
      errors[key] = value;
    }
  }
  return Object.keys(errors).length > 0 ? errors : undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

