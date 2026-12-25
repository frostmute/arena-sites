import sanitizeHtml from 'sanitize-html';

const SANITIZE_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    'a',
    'blockquote',
    'br',
    'code',
    'em',
    'h2',
    'h3',
    'img',
    'li',
    'ol',
    'p',
    'pre',
    's',
    'strong',
    'u',
    'ul',
  ],
  allowedAttributes: {
    a: ['href', 'rel', 'target', 'title'],
    img: ['src', 'alt', 'width', 'height'],
  },
  allowedSchemes: ['http', 'https'],
  allowProtocolRelative: false,
  disallowedTagsMode: 'discard',
  enforceHtmlBoundary: true,
  transformTags: {
    a: (_tagName, attribs) => ({
      tagName: 'a',
      attribs: {
        ...attribs,
        rel: 'nofollow ugc noopener noreferrer',
        target: '_blank',
      },
    }),
  },
};

export function sanitizeArenaHtml(html: string | null | undefined): string {
  return sanitizeHtml(html ?? '', SANITIZE_OPTIONS);
}

export function toSafeHttpUrl(value: string | null | undefined): string | null {
  if (!value) return null;

  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
  } catch {
    return null;
  }
}

export function toSafeSrcset(value: string | null | undefined): string {
  if (!value) return '';

  return value
    .split(',')
    .flatMap((candidate) => {
      const match = /^(\S+)\s+(\d+w)$/.exec(candidate.trim());
      if (!match) return [];

      const [, src, descriptor] = match;
      const safeSrc = toSafeHttpUrl(src);
      return safeSrc && descriptor ? [`${safeSrc} ${descriptor}`] : [];
    })
    .join(', ');
}
