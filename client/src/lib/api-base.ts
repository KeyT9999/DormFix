const rawBase = import.meta.env.VITE_API_URL?.trim() ?? '';
const apiBase = rawBase.replace(/\/+$/, '');

export function apiUrl(path: string): string {
  return `${apiBase}${path}`;
}
