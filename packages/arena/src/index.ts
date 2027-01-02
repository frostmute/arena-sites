export const ARENA_API_BASE = 'https://api.are.na/v3';
export const ARENA_WEB_BASE = 'https://www.are.na';
export const ARENA_PAGE_SIZE = 50;
export const ARENA_REQUEST_TIMEOUT_MS = 10_000;
export const DEFAULT_ARENA_USER_AGENT = 'ArenaSites/0.1 (+https://github.com/frostmute/arena-sites)';
export const MAX_CHANNEL_INPUT_LENGTH = 300;

const CHANNEL_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/i;
const MAX_SLUG_LENGTH = 200;

export type ArenaChannelRef = {
  slug: string;
  ownerSlug?: string;
  source: 'channel-url' | 'profile-channel-url' | 'slug';
};

export type ArenaImage = {
  src: string;
  srcset: string;
  width: number | null;
  height: number | null;
  alt: string;
};

export type ArenaBlockType =
  | 'Image'
  | 'Text'
  | 'Link'
  | 'Channel'
  | 'Media'
  | 'Attachment'
  | 'Embed'
  | 'Unknown';

export type ArenaBlock = {
  id: string;
  type: ArenaBlockType;
  title: string | null;
  description: string | null;
  image: ArenaImage | null;
  /**
   * Untrusted HTML from Are.na. Consumers must sanitize before rendering.
   */
  contentHtml: string | null;
  href: string | null;
  hrefLabel: string | null;
  rawUpdatedAt: string | null;
  rawCreatedAt?: string | null;
};

export type ArenaChannel = {
  id: string | null;
  slug: string;
  title: string;
  description: string | null;
  ownerName: string | null;
  ownerSlug: string | null;
  totalBlocks: number | null;
  blockCount?: number | null;
  connectedChannelCount?: number | null;
  coverUrl?: string | null;
  previewImages?: ArenaImage[];
  visibility: string | null;
  url: string;
  rawUpdatedAt: string | null;
};

export type ArenaPage = {
  blocks: ArenaBlock[];
  pageInfo: {
    page: number;
    perPage: number;
    totalPages: number | null;
    totalCount: number | null;
    hasNextPage: boolean;
    nextPage: number | null;
  };
};

export type ArenaSnapshot = {
  channel: ArenaChannel;
  page: ArenaPage;
  fetchedAt: string;
};

type ImageVariant = { src?: string | null; width?: number | null; height?: number | null };
type RawImage = {
  alt_text?: string | null;
  width?: number | null;
  height?: number | null;
  src?: string | null;
  small?: ImageVariant | null;
  medium?: ImageVariant | null;
  large?: ImageVariant | null;
};
type RawBlock = Record<string, unknown>;
type RawRecord = Record<string, unknown>;

export class ArenaInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ArenaInputError';
  }
}

function inputError(message: string): Error {
  return new ArenaInputError(message);
}

function normalizeSlug(value: string): string {
  const slug = value.trim().replace(/^\/+|\/+$/g, '');

  if (!slug || slug.length > MAX_SLUG_LENGTH || /\s/.test(slug) || !CHANNEL_SLUG_PATTERN.test(slug)) {
    throw inputError('Channel references may only contain letters, numbers, and hyphens.');
  }

  return slug;
}

function isAllowedArenaHost(hostname: string): boolean {
  const normalized = hostname.toLowerCase().replace(/\.$/, '');
  return normalized === 'are.na' || normalized === 'www.are.na';
}

export function parseArenaChannelInput(input: string): ArenaChannelRef {
  const value = input.trim();

  if (!value) throw inputError('Enter an Are.na channel URL or slug.');
  if (value.length > MAX_CHANNEL_INPUT_LENGTH) {
    throw inputError('The Are.na channel reference is too long.');
  }
  if (/[\u0000-\u001f\u007f]/.test(value)) {
    throw inputError('The Are.na channel reference contains unsupported characters.');
  }

  if (!/^https?:\/\//i.test(value)) {
    return { slug: normalizeSlug(value), source: 'slug' };
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw inputError('Enter a valid Are.na channel URL.');
  }

  if ((url.protocol !== 'https:' && url.protocol !== 'http:') || !isAllowedArenaHost(url.hostname)) {
    throw inputError('URL must be an Are.na channel URL.');
  }
  if (url.username || url.password || url.search || url.hash) {
    throw inputError('Enter a plain Are.na channel URL.');
  }

  const parts = url.pathname.split('/').filter(Boolean);

  if (parts.length === 2 && parts[0] === 'channel' && parts[1]) {
    return { slug: normalizeSlug(parts[1]), source: 'channel-url' };
  }

  if (parts.length === 2 && parts[0] && parts[1]) {
    return { ownerSlug: normalizeSlug(parts[0]), slug: normalizeSlug(parts[1]), source: 'profile-channel-url' };
  }

  throw inputError('Could not parse this Are.na channel URL.');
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

export async function arenaFetch<T>(path: string, token?: string, init?: RequestInit): Promise<T> {
  if (!path.startsWith('/')) throw inputError('Are.na request paths must start with a slash.');

  const headers = new Headers(init?.headers);
  if (!headers.has('User-Agent')) {
    const proc = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process;
    const envUserAgent = proc?.env?.ARENA_USER_AGENT?.trim();
    headers.set('User-Agent', envUserAgent || DEFAULT_ARENA_USER_AGENT);
  }
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(`${ARENA_API_BASE}${path}`, {
    ...init,
    headers,
    signal: init?.signal ?? AbortSignal.timeout(ARENA_REQUEST_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error(`Are.na request to ${path} failed: ${response.status} ${response.statusText}`);
  }

  return response.json() as Promise<T>;
}

function stringValue(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

function numberValue(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function recordValue(value: unknown): RawRecord | null {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as RawRecord) : null;
}

function hostOf(url: string | null | undefined) {
  const safeUrl = toSafeHttpUrl(url);
  if (!safeUrl) return null;

  try {
    return new URL(safeUrl).hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}

function toImage(image: unknown): ArenaImage | null {
  const raw = recordValue(image) as RawImage | null;
  if (!raw) return null;

  const orderedVariants = [raw.medium, raw.large, raw.small].filter(
    (variant): variant is ImageVariant => Boolean(variant),
  );
  const primary = orderedVariants.find((variant) => toSafeHttpUrl(variant.src));
  const safeVariants = orderedVariants.flatMap((variant) => {
    const src = toSafeHttpUrl(variant.src);
    return src && variant.width ? [{ src, width: variant.width }] : [];
  });

  const primarySrc = toSafeHttpUrl(primary?.src);
  if (primarySrc) {
    return {
      src: primarySrc,
      srcset: safeVariants.map((variant) => `${variant.src} ${variant.width}w`).join(', '),
      width: primary?.width ?? null,
      height: primary?.height ?? null,
      alt: raw.alt_text ?? '',
    };
  }

  const fallbackSrc = toSafeHttpUrl(raw.src);
  if (!fallbackSrc) return null;

  return {
    src: fallbackSrc,
    srcset: '',
    width: raw.width ?? null,
    height: raw.height ?? null,
    alt: raw.alt_text ?? '',
  };
}

function blockType(value: unknown): ArenaBlockType {
  const type = stringValue(value);
  if (
    type === 'Image' ||
    type === 'Text' ||
    type === 'Link' ||
    type === 'Channel' ||
    type === 'Media' ||
    type === 'Attachment' ||
    type === 'Embed'
  ) {
    return type;
  }
  return 'Unknown';
}

export function normalizeArenaBlock(raw: RawBlock): ArenaBlock {
  const type = blockType(raw.type);
  const id = String(raw.id ?? raw.slug ?? crypto.randomUUID());
  const title = stringValue(raw.title);
  const description = stringValue(recordValue(raw.description)?.plain) ?? stringValue(raw.description);
  const blockUrl = `${ARENA_WEB_BASE}/block/${encodeURIComponent(id)}`;
  const source = recordValue(raw.source);
  const attachment = recordValue(raw.attachment);
  const embed = recordValue(raw.embed);

  if (type === 'Text') {
    return {
      id,
      type,
      title,
      description,
      image: null,
      contentHtml: stringValue(recordValue(raw.content)?.html),
      href: null,
      hrefLabel: null,
      rawUpdatedAt: stringValue(raw.updated_at),
      rawCreatedAt: stringValue(raw.created_at),
    };
  }

  if (type === 'Channel') {
    const slug = stringValue(raw.slug);
    return {
      id,
      type,
      title,
      description,
      image: toImage(raw.image),
      contentHtml: null,
      href: slug
        ? `${ARENA_WEB_BASE}/channel/${encodeURIComponent(slug)}`
        : blockUrl,
      hrefLabel: 'Channel',
      rawUpdatedAt: stringValue(raw.updated_at),
      rawCreatedAt: stringValue(raw.created_at),
    };
  }

  const href =
    toSafeHttpUrl(stringValue(source?.url)) ??
    toSafeHttpUrl(stringValue(attachment?.url)) ??
    toSafeHttpUrl(stringValue(embed?.url)) ??
    (type === 'Unknown' ? blockUrl : null);

  return {
    id,
    type,
    title,
    description,
    image: toImage(raw.image),
    contentHtml: null,
    href,
    hrefLabel: stringValue(attachment?.content_type) ?? hostOf(href) ?? (href === blockUrl ? 'are.na' : null),
    rawUpdatedAt: stringValue(raw.updated_at),
    rawCreatedAt: stringValue(raw.created_at),
  };
}

export function normalizeArenaChannel(raw: RawRecord, fallbackSlug: string): ArenaChannel {
  const owner = recordValue(raw.owner);
  const counts = recordValue(raw.counts);
  const metadata = recordValue(raw.metadata);
  const slug = stringValue(raw.slug) ?? fallbackSlug;
  const safeSlug = CHANNEL_SLUG_PATTERN.test(slug) ? slug : fallbackSlug;
  const coverUrl = toSafeHttpUrl(stringValue(metadata?.cover_url) ?? stringValue(metadata?.cover));

  return {
    id: raw.id === undefined || raw.id === null ? null : String(raw.id),
    slug: safeSlug,
    title: stringValue(raw.title) ?? safeSlug,
    description: stringValue(recordValue(raw.description)?.plain) ?? stringValue(raw.description),
    ownerName: stringValue(owner?.name) ?? stringValue(owner?.slug),
    ownerSlug: stringValue(owner?.slug),
    totalBlocks: numberValue(counts?.contents) ?? numberValue(counts?.blocks),
    blockCount: numberValue(counts?.blocks),
    connectedChannelCount: numberValue(counts?.channels),
    coverUrl,
    visibility: stringValue(raw.visibility),
    url: `${ARENA_WEB_BASE}/channel/${encodeURIComponent(safeSlug)}`,
    rawUpdatedAt: stringValue(raw.updated_at),
  };
}

export async function getArenaChannel(slug: string, token?: string): Promise<ArenaChannel> {
  const safeSlug = normalizeSlug(slug);
  const channel = await arenaFetch<RawRecord>(`/channels/${encodeURIComponent(safeSlug)}`, token);
  return normalizeArenaChannel(channel, safeSlug);
}

export async function getArenaChannelPage(
  slug: string,
  page = 1,
  perPage = ARENA_PAGE_SIZE,
  token?: string,
): Promise<ArenaPage> {
  const safeSlug = normalizeSlug(slug);
  const query = new URLSearchParams({ per: String(perPage), page: String(page) });
  const payload = await arenaFetch<RawRecord>(`/channels/${encodeURIComponent(safeSlug)}/contents?${query}`, token);
  const meta = recordValue(payload.meta) ?? {};
  const data = Array.isArray(payload.data) ? payload.data : [];

  return {
    blocks: data.map((block) => normalizeArenaBlock(recordValue(block) ?? {})),
    pageInfo: {
      page: numberValue(meta.current_page) ?? page,
      perPage: numberValue(meta.per_page) ?? perPage,
      totalPages: numberValue(meta.total_pages),
      totalCount: numberValue(meta.total_count),
      hasNextPage: Boolean(meta.has_more_pages),
      nextPage: numberValue(meta.next_page),
    },
  };
}

export async function getArenaSnapshot(
  slug: string,
  token?: string,
  page = 1,
): Promise<ArenaSnapshot> {
  const safeSlug = normalizeSlug(slug);
  const safePage = Number.isInteger(page) && page > 0 ? page : 1;
  const [channel, channelPage] = await Promise.all([
    getArenaChannel(safeSlug, token),
    getArenaChannelPage(safeSlug, safePage, ARENA_PAGE_SIZE, token),
  ]);

  return { channel, page: channelPage, fetchedAt: new Date().toISOString() };
}

export async function getArenaBlock(id: string, token?: string): Promise<ArenaBlock> {
  const safeId = id.trim();
  if (!/^\d+$/.test(safeId)) {
    throw inputError('Are.na block IDs must be numeric.');
  }
  const block = await arenaFetch<RawBlock>(`/blocks/${encodeURIComponent(safeId)}`, token);
  return normalizeArenaBlock(block);
}
const RESERVED_USER_PATHS = new Set([
  'about',
  'block',
  'channel',
  'channels',
  'developers',
  'explore',
  'feed',
  'group',
  'groups',
  'login',
  'me',
  'notifications',
  'oauth',
  'pricing',
  'search',
  'settings',
  'signup',
  'tools',
]);

export type ArenaChannelVisibility = 'public' | 'private' | 'closed';

export type ArenaUserRef = {
  slug: string;
  source: 'profile-url' | 'slug';
};

export type ArenaUser = {
  id: string | null;
  slug: string;
  name: string;
  username: string | null;
  avatar: string | null;
  initials: string | null;
  bio: string | null;
  /**
   * Untrusted HTML from Are.na. Consumers must sanitize before rendering.
   */
  bioHtml: string | null;
  channelCount: number | null;
  followersCount: number | null;
  followingCount: number | null;
  url: string;
  rawUpdatedAt: string | null;
};

export type ArenaChannelSummary = ArenaChannel;

export type ArenaPageInfo = {
  page: number;
  perPage: number;
  totalPages: number | null;
  totalCount: number | null;
  hasNextPage: boolean;
  nextPage: number | null;
};

export type ArenaUserChannelsPage = {
  channels: ArenaChannelSummary[];
  pageInfo: ArenaPageInfo;
};

export type ArenaContentSort =
  | 'created_at_asc'
  | 'created_at_desc'
  | 'updated_at_asc'
  | 'updated_at_desc';
export function parseArenaUserInput(input: string): ArenaUserRef {
  const value = input.trim();

  if (!value) throw inputError('Enter an Are.na user URL or slug.');
  if (value.length > MAX_CHANNEL_INPUT_LENGTH) {
    throw inputError('The Are.na user reference is too long.');
  }
  if (/[\u0000-\u001f\u007f]/.test(value)) {
    throw inputError('The Are.na user reference contains unsupported characters.');
  }

  if (!/^https?:\/\//i.test(value)) {
    const slug = normalizeSlug(value);
    if (RESERVED_USER_PATHS.has(slug.toLowerCase())) {
      throw inputError('Enter a valid Are.na user slug.');
    }
    return { slug, source: 'slug' };
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw inputError('Enter a valid Are.na user profile URL.');
  }

  if ((url.protocol !== 'https:' && url.protocol !== 'http:') || !isAllowedArenaHost(url.hostname)) {
    throw inputError('URL must be an Are.na user profile URL.');
  }
  if (url.username || url.password || url.search || url.hash) {
    throw inputError('Enter a plain Are.na user profile URL.');
  }

  const parts = url.pathname.split('/').filter(Boolean);
  if (parts.length === 1 && parts[0]) {
    const slug = normalizeSlug(parts[0]);
    if (RESERVED_USER_PATHS.has(slug.toLowerCase())) {
      throw inputError('URL points to a reserved Are.na route, not a user profile.');
    }
    return { slug, source: 'profile-url' };
  }

  throw inputError('Enter an Are.na user profile URL (are.na/username) or slug.');
}
export function normalizeArenaUser(raw: RawRecord, fallbackSlug: string): ArenaUser {
  const counts = recordValue(raw.counts);
  const bio = recordValue(raw.bio);
  const slug = stringValue(raw.slug) ?? fallbackSlug;
  const safeSlug = CHANNEL_SLUG_PATTERN.test(slug) ? slug : fallbackSlug;

  return {
    id: raw.id === undefined || raw.id === null ? null : String(raw.id),
    slug: safeSlug,
    name: stringValue(raw.name) ?? safeSlug,
    username: stringValue(raw.username),
    avatar: toSafeHttpUrl(stringValue(raw.avatar)),
    initials: stringValue(raw.initials),
    bio: stringValue(bio?.plain) ?? stringValue(raw.bio),
    bioHtml: stringValue(bio?.html),
    channelCount: numberValue(counts?.channels),
    followersCount: numberValue(counts?.followers),
    followingCount: numberValue(counts?.following),
    url: `${ARENA_WEB_BASE}/${encodeURIComponent(safeSlug)}`,
    rawUpdatedAt: stringValue(raw.updated_at),
  };
}
export async function getArenaUser(slug: string, token?: string): Promise<ArenaUser> {
  const safeSlug = normalizeSlug(slug);
  const user = await arenaFetch<RawRecord>(`/users/${encodeURIComponent(safeSlug)}`, token);
  return normalizeArenaUser(user, safeSlug);
}
export async function getArenaUserChannels(
  slug: string,
  options: {
    page?: number | undefined;
    perPage?: number | undefined;
    sort?: ArenaContentSort | undefined;
    token?: string | undefined;
  } = {},
): Promise<ArenaUserChannelsPage> {
  const safeSlug = normalizeSlug(slug);
  const page = Math.max(1, options.page ?? 1);
  const perPage = Math.min(100, Math.max(1, options.perPage ?? ARENA_PAGE_SIZE));
  const sort = options.sort ?? 'updated_at_desc';
  const query = new URLSearchParams({
    type: 'Channel',
    sort,
    per: String(perPage),
    page: String(page),
  });
  const payload = await arenaFetch<RawRecord>(
    `/users/${encodeURIComponent(safeSlug)}/contents?${query}`,
    options.token,
  );
  const meta = recordValue(payload.meta) ?? {};
  const data = Array.isArray(payload.data) ? payload.data : [];

  const channels = data.flatMap((item) => {
    const raw = recordValue(item);
    if (!raw) return [];
    const rawSlug = stringValue(raw.slug);
    if (!rawSlug || !CHANNEL_SLUG_PATTERN.test(rawSlug)) return [];
    return [normalizeArenaChannel(raw, rawSlug)];
  });

  return {
    channels,
    pageInfo: {
      page: numberValue(meta.current_page) ?? page,
      perPage: numberValue(meta.per_page) ?? perPage,
      totalPages: numberValue(meta.total_pages),
      totalCount: numberValue(meta.total_count),
      hasNextPage: Boolean(meta.has_more_pages),
      nextPage: numberValue(meta.next_page),
    },
  };
}
export async function getArenaChannelPreviewImages(
  slug: string,
  options: {
    perPage?: number | undefined;
    maxImages?: number | undefined;
    sort?: 'created_at_desc' | 'position_asc' | 'updated_at_desc' | undefined;
    token?: string | undefined;
  } = {},
): Promise<ArenaImage[]> {
  const safeSlug = normalizeSlug(slug);
  const perPage = Math.min(24, Math.max(1, options.perPage ?? 8));
  const maxImages = Math.min(8, Math.max(1, options.maxImages ?? 4));
  const sort = options.sort ?? 'created_at_desc';
  const query = new URLSearchParams({
    per: String(perPage),
    page: '1',
    sort,
  });
  const payload = await arenaFetch<RawRecord>(
    `/channels/${encodeURIComponent(safeSlug)}/contents?${query}`,
    options.token,
  );
  const data = Array.isArray(payload.data) ? payload.data : [];

  const images: ArenaImage[] = [];
  for (const item of data) {
    const raw = recordValue(item);
    if (!raw) continue;
    const image = toImage(raw.image);
    if (image) {
      images.push(image);
      if (images.length >= maxImages) break;
    }
  }
  return images;
}


