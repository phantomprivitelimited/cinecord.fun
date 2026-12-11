const rawApiBase = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
const rawWsBase = (import.meta.env.VITE_WS_URL || '').trim().replace(/\/+$/, '');

export function getApiUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return rawApiBase ? `${rawApiBase}${normalized}` : normalized;
}

export function getWsUrl(): string {
  if (rawWsBase) {
    return rawWsBase.endsWith('/ws') ? rawWsBase : `${rawWsBase}/ws`;
  }
  if (rawApiBase) {
    const wsOrigin = rawApiBase.replace(/^http:\/\//i, 'ws://').replace(/^https:\/\//i, 'wss://');
    return `${wsOrigin}/ws`;
  }
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}/ws`;
}

export function resolveMediaUrl(url?: string): string {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (trimmed.startsWith('/uploads/')) {
    return getApiUrl(trimmed);
  }
  return trimmed;
}
