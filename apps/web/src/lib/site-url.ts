const DEFAULT_SITE_URL = 'http://localhost:3000';

export function getSiteBaseUrl(value = process.env.NEXT_PUBLIC_SITE_URL): string {
  const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  const candidate = value?.trim() || (vercelHost ? `https://${vercelHost}` : DEFAULT_SITE_URL);

  try {
    const url = new URL(candidate);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error('Unsupported protocol');
    return url.href.replace(/\/+$/, '');
  } catch {
    throw new Error('NEXT_PUBLIC_SITE_URL must be an absolute HTTP(S) URL.');
  }
}

export function absoluteSiteUrl(path: string, baseUrl = getSiteBaseUrl()): string {
  if (!path.startsWith('/')) throw new Error('Site paths must start with a slash.');
  return new URL(path, `${baseUrl}/`).href;
}
