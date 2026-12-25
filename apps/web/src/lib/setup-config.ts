import type { SiteIndexView, SiteTemplateId } from './personal-site-config';

export type SetupMode = 'single' | 'multi' | 'user';

export type EnvSnippetInput = {
  mode: SetupMode;
  channel?: string | null;
  channels?: Array<{ input: string; label?: string | null }>;
  user?: string | null;
  templateId?: SiteTemplateId | null;
  indexView?: SiteIndexView | null;
  title?: string | null;
  description?: string | null;
  includePrivate?: boolean;
};

export type SourceModeGuide = {
  id: SetupMode;
  label: string;
  envKey: string;
  summary: string;
  routes: string;
  defaultTemplate: SiteTemplateId;
  snippet: string;
};

export type CustomizationEntry = {
  path: string;
  role: string;
  editWhen: string;
};

function quoteEnvValue(value: string): string {
  const sanitized = value.replace(/[\r\n]+/g, ' ').trim();
  const escaped = sanitized
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\$/g, '\\$')
    .replace(/`/g, '\\`');
  return `"${escaped}"`;
}

export function buildEnvSnippet(input: EnvSnippetInput): string {
  const lines: string[] = [];

  if (input.mode === 'user') {
    const userValue = input.user?.trim() || 'your-arena-username';
    lines.push(`ARENA_USER=${quoteEnvValue(userValue)}`);
    lines.push('# ARENA_INCLUDE_CHANNELS="portfolio,writing"');
    lines.push('# ARENA_EXCLUDE_CHANNELS="scratch,inbox"');
  } else if (input.mode === 'multi') {
    const list = (input.channels ?? []).filter((entry) => entry.input.trim().length > 0);
    const formatted =
      list.length > 0
        ? list
            .map((entry) => {
              const cleanInput = entry.input.replace(/[|,\r\n]/g, '').trim();
              const cleanLabel = entry.label?.replace(/[|,\r\n]/g, '').trim();
              return cleanLabel ? `${cleanInput}|${cleanLabel}` : cleanInput;
            })
            .filter(Boolean)
            .join(',')
        : 'research-slug|Research,notes-slug|Notes';
    lines.push(`ARENA_CHANNELS=${quoteEnvValue(formatted)}`);
  } else {
    const channelValue = input.channel?.trim() || 'your-channel-slug';
    lines.push(`ARENA_CHANNEL=${quoteEnvValue(channelValue)}`);
  }

  const defaultTemplate: SiteTemplateId = input.mode === 'user' ? 'index' : 'archive-grid';
  const templateId = input.templateId ?? defaultTemplate;
  lines.push(`SITE_TEMPLATE=${templateId}`);

  if (templateId === 'index' || input.mode === 'user') {
    lines.push(`SITE_INDEX_VIEW=${input.indexView ?? 'mosaic'}`);
  }

  if (input.title?.trim()) {
    lines.push(`SITE_TITLE=${quoteEnvValue(input.title)}`);
  } else {
    lines.push('# SITE_TITLE="Your Site Name"');
  }

  if (input.description?.trim()) {
    lines.push(`SITE_DESCRIPTION=${quoteEnvValue(input.description)}`);
  } else {
    lines.push('# SITE_DESCRIPTION="Short site intro"');
  }

  if (input.includePrivate) {
    lines.push('');
    lines.push('# Private channels (server-only — never commit real tokens):');
    lines.push('ARENA_API_TOKEN="paste-your-personal-access-token"');
    lines.push('ARENA_ALLOW_PRIVATE=true');
  }

  lines.push('# NEXT_PUBLIC_SITE_URL="https://yourdomain.com"');

  return lines.join('\n');
}

export const SOURCE_MODE_GUIDES: SourceModeGuide[] = [
  {
    id: 'single',
    label: 'Single channel',
    envKey: 'ARENA_CHANNEL',
    summary:
      'Turn one Are.na channel into a focused standalone archive, portfolio, or reading column.',
    routes: '/',
    defaultTemplate: 'archive-grid',
    snippet: buildEnvSnippet({
      mode: 'single',
      channel: 'your-channel-slug',
      templateId: 'archive-grid',
    }),
  },
  {
    id: 'multi',
    label: 'Multi-channel nav',
    envKey: 'ARENA_CHANNELS',
    summary:
      'Combine several curated channels into one site. Navigation links derive automatically, and optional |Label overrides customize link text.',
    routes: '/, /c/[channelSlug]',
    defaultTemplate: 'archive-grid',
    snippet: buildEnvSnippet({
      mode: 'multi',
      channels: [
        { input: 'are.na/you/work', label: 'Work' },
        { input: 'are.na/you/writing', label: 'Notes' },
        { input: 'are.na/you/references', label: 'Archive' },
      ],
      templateId: 'portfolio',
    }),
  },
  {
    id: 'user',
    label: 'User profile index',
    envKey: 'ARENA_USER',
    summary:
      'Build a personal homepage from an Are.na profile. Channels load lazily on /c/[channelSlug] to keep initial renders fast and rate-limit friendly.',
    routes: '/, /c/[channelSlug]',
    defaultTemplate: 'index',
    snippet: buildEnvSnippet({
      mode: 'user',
      user: 'are.na/your-username',
      templateId: 'index',
      indexView: 'mosaic',
    }),
  },
];

export const LAYOUT_GUIDES: Array<{
  id: SiteTemplateId;
  name: string;
  bestFor: string;
  description: string;
}> = [
  {
    id: 'archive-grid',
    name: 'Archive Grid',
    bestFor: 'Research boards, visual collections, mixed blocks',
    description: 'Responsive multi-column editorial grid for images, links, and sanitized text blocks.',
  },
  {
    id: 'portfolio',
    name: 'Portfolio',
    bestFor: 'Selected works, case studies, image-first sites',
    description: 'Larger plates with generous breathing room and structured captions.',
  },
  {
    id: 'blog',
    name: 'Blog',
    bestFor: 'Essays, notebooks, link logs, text-heavy channels',
    description: 'Single reading column with dates, descriptions, and full sanitized HTML content.',
  },
  {
    id: 'index',
    name: 'Index',
    bestFor: 'User profiles and multi-channel hubs',
    description: 'Directory of channels with cover previews and live view switching.',
  },
];

export const INDEX_VIEW_GUIDES: Array<{
  id: SiteIndexView;
  name: string;
  description: string;
}> = [
  { id: 'mosaic', name: 'Mosaic', description: '2×2 contact-sheet thumbnail previews per channel.' },
  { id: 'bento', name: 'Bento', description: 'Asymmetric 3-column grid featuring the lead channel.' },
  { id: 'poster', name: 'Posters', description: 'Typographic color-blocked poster cards.' },
  { id: 'stack', name: 'Stack', description: 'Layered cover card that fans out on hover.' },
];

export const CUSTOMIZATION_MAP: CustomizationEntry[] = [
  {
    path: 'packages/templates/src/index.tsx',
    role: 'Layout components & nav',
    editWhen: 'Changing markup, headers, captions, block cards, or adding a new template ID.',
  },
  {
    path: 'apps/web/app/globals.css',
    role: 'Tokens, typography & themes',
    editWhen: 'Adjusting colors, fonts, spacing, dark theme, [data-template], or [data-index-view] styles.',
  },
  {
    path: 'apps/web/app/index-directory-client.tsx',
    role: 'Interactive channel directory',
    editWhen: 'Changing view-switcher controls, preview throttling, or card behavior.',
  },
  {
    path: 'apps/web/app/layout.tsx',
    role: 'Root shell & metadata',
    editWhen: 'Updating default title template, fonts, meta description, or the theme toggle mount.',
  },
  {
    path: 'apps/web/app/site-header.tsx',
    role: 'Demo header links',
    editWhen: 'Customizing the landing/demo navigation bar.',
  },
  {
    path: 'apps/web/src/lib/personal-site-config.ts',
    role: 'Environment config parser',
    editWhen: 'Adding new env options or changing default template / index-view behavior.',
  },
  {
    path: 'apps/web/src/lib/personal-archive.ts',
    role: 'Caching & data loading',
    editWhen: 'Adjusting cache revalidate windows, channel filtering, or nav label derivation.',
  },
  {
    path: 'apps/web/app/page.tsx',
    role: 'Home route dispatcher',
    editWhen: 'Changing the landing page or how single/multi/user modes render on /.',
  },
  {
    path: 'apps/web/app/c/[channelSlug]/page.tsx',
    role: 'Hosted channel route',
    editWhen: 'Customizing individual channel pages or allowlist behavior.',
  },
  {
    path: 'packages/arena/src/index.ts',
    role: 'Are.na v3 API client',
    editWhen: 'Changing page size, timeouts, User-Agent, URL parsing, or block normalization.',
  },
  {
    path: 'SECURITY.md',
    role: 'Security boundaries',
    editWhen: 'Reviewing private-token rules, HTML sanitization, and noindex defaults before deploying.',
  },
];

export const PRIVATE_TOKEN_SNIPPET = `# Server-only credentials — never use NEXT_PUBLIC_* and never commit real values.
ARENA_API_TOKEN="paste-your-personal-access-token"
ARENA_ALLOW_PRIVATE=true

# Optional: restrict which channels are exposed when a token is active.
# ARENA_INCLUDE_CHANNELS="public-work,selected-notes"
# ARENA_EXCLUDE_CHANNELS="scratch,private-inbox"

# Optional: identify your deployment to Are.na's API.
# ARENA_USER_AGENT="MySite/1.0 (+https://yourdomain.com; you@yourdomain.com)"`;
