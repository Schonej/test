// web/src/lib/api/client.ts

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? '/api';

type JsonRecord = Record<string, unknown>;

function isRecord(v: unknown): v is JsonRecord {
  return typeof v === 'object' && v !== null;
}

function normalizeHeaders(init?: HeadersInit): Record<string, string> {
  if (!init) return {};
  if (init instanceof Headers) {
    const out: Record<string, string> = {};
    init.forEach((value, key) => {
      out[key] = value;
    });
    return out;
  }
  if (Array.isArray(init)) {
    return init.reduce<Record<string, string>>((acc, [k, v]) => {
      acc[k] = v;
      return acc;
    }, {});
  }
  return { ...init };
}

function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  const raw = window.localStorage.getItem('token');
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (isRecord(parsed) && typeof parsed.accessToken === 'string') {
      return parsed.accessToken;
    }
    // fallback: some apps store the bare JWT string
    if (typeof parsed === 'string') return parsed;
  } catch {
    // ignore malformed
  }
  return null;
}

/**
 * Performs a fetch with optional authorization and returns parsed JSON as T.
 */
export async function authorizedFetch<T>(
  endpoint: string,
  options: RequestInit = {},
  requireAuth = true
): Promise<T> {
  const token = requireAuth ? getAccessToken() : null;

  // merge headers safely (no any casts)
  const baseHeaders = normalizeHeaders(options.headers);
  const isFormData = options.body instanceof FormData;

  const headers: Record<string, string> = {
    ...baseHeaders,
    ...(requireAuth && token ? { Authorization: `Bearer ${token}` } : {}),
    // only set JSON content-type when not sending FormData and not already provided
    ...(!isFormData && !('content-type' in Object.keys(baseHeaders).reduce<Record<string, string>>((a, k) => { a[k.toLowerCase()] = baseHeaders[k]; return a; }, {}))
      ? { 'Content-Type': 'application/json' }
      : {}),
  };

  const url = endpoint.startsWith('http') ? endpoint : `${API_URL}${endpoint}`;

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  });

  if (!response.ok) {
    // try to extract a useful error message from a JSON body
    let message = response.statusText;
    try {
      const body = (await response.json()) as unknown;
      if (isRecord(body)) {
        if (typeof body.error === 'string') message = body.error;
        else if (typeof body.message === 'string') message = body.message;
      }
    } catch {
      // non-JSON error body; keep statusText
    }
    throw new Error(message);
  }

  if (response.status === 204) {
    return {} as T;
  }

  // Prefer JSON; tolerate empty bodies
  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.toLowerCase().includes('application/json')) {
    // not JSON — return empty object to satisfy type
    return {} as T;
  }

  try {
    const data = (await response.json()) as unknown;
    return data as T;
  } catch {
    // empty or invalid JSON
    return {} as T;
  }
}
