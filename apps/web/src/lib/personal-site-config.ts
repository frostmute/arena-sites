export type SiteTemplateId = 'archive-grid' | 'portfolio' | 'blog' | 'index';

export type ConfiguredChannel = {
  input: string;
  label: string | null;
};

export type PersonalSiteConfig = {
  mode: 'single' | 'multi' | 'user';
  channel: string | null;
  channels: ConfiguredChannel[];
  user: string | null;
  includeChannels: string[];
  excludeChannels: string[];
  apiToken: string | null;
  allowPrivate: boolean;
  templateId: SiteTemplateId;
  defaultIndexView: SiteIndexView;
  title: string | null;
  description: string | null;
};

const VALID_TEMPLATES = new Set<SiteTemplateId>([
  'archive-grid',
  'portfolio',
  'blog',
  'index',
]);

function parseList(value: string | undefined): string[] {
  if (!value) return [];
  return value
    .split(/[,\n]/)
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);
}

function parseConfiguredChannels(value: string | undefined): ConfiguredChannel[] {
  if (!value) return [];
  return value
    .split(/[,\n]/)
    .map((entry) => entry.trim())
    .filter(Boolean)
    .flatMap((entry) => {
      const pipeIndex = entry.indexOf('|');
      if (pipeIndex === -1) {
        return [{ input: entry, label: null }];
      }
      const input = entry.slice(0, pipeIndex).trim();
      const label = entry.slice(pipeIndex + 1).trim() || null;
      return input ? [{ input, label }] : [];
    });
}

function parseBoolean(value: string | undefined): boolean {
  const normalized = value?.trim().toLowerCase();
  return normalized === 'true' || normalized === '1';
}

function parseTemplateId(
  value: string | undefined,
  fallback: SiteTemplateId,
): SiteTemplateId {
  const normalized = value?.trim().toLowerCase() as SiteTemplateId | undefined;
  return normalized && VALID_TEMPLATES.has(normalized) ? normalized : fallback;
}

export function getPersonalSiteConfig(
  env: NodeJS.ProcessEnv = process.env,
): PersonalSiteConfig | null {
  const user = env.ARENA_USER?.trim() || null;
  const multiChannels = parseConfiguredChannels(env.ARENA_CHANNELS);
  const singleChannel = env.ARENA_CHANNEL?.trim() || null;

  let mode: PersonalSiteConfig['mode'];
  let channel: string | null = null;
  let channels: ConfiguredChannel[] = [];

  if (user) {
    mode = 'user';
  } else if (multiChannels.length > 0) {
    mode = 'multi';
    channels = multiChannels;
    channel = multiChannels[0]?.input ?? null;
  } else if (singleChannel) {
    mode = 'single';
    channel = singleChannel;
    channels = [{ input: singleChannel, label: null }];
  } else {
    return null;
  }

  const defaultTemplate: SiteTemplateId = mode === 'user' ? 'index' : 'archive-grid';

  return {
    mode,
    channel,
    channels,
    user,
    includeChannels: parseList(env.ARENA_INCLUDE_CHANNELS),
    excludeChannels: parseList(env.ARENA_EXCLUDE_CHANNELS),
    apiToken: env.ARENA_API_TOKEN?.trim() || null,
    allowPrivate: parseBoolean(env.ARENA_ALLOW_PRIVATE),
    templateId: parseTemplateId(env.SITE_TEMPLATE, defaultTemplate),
    defaultIndexView: parseIndexView(env.SITE_INDEX_VIEW),
    title: env.SITE_TITLE?.trim() || null,
    description: env.SITE_DESCRIPTION?.trim() || null,
  };
}

export function isServerlessHost(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.VERCEL === '1';
}
export type SiteIndexView = 'mosaic' | 'bento' | 'poster' | 'stack';
const VALID_INDEX_VIEWS = new Set<SiteIndexView>([
  'mosaic',
  'bento',
  'poster',
  'stack',
]);
function parseIndexView(value: string | undefined): SiteIndexView {
  const normalized = value?.trim().toLowerCase() as SiteIndexView | undefined;
  return normalized && VALID_INDEX_VIEWS.has(normalized) ? normalized : 'mosaic';
}
