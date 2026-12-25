import { describe, expect, it } from 'vitest';
import { buildEnvSnippet } from '../apps/web/src/lib/setup-config';

describe('setup config snippet generator', () => {
  it('builds a single-channel env snippet without private keys by default', () => {
    const snippet = buildEnvSnippet({
      mode: 'single',
      channel: 'my-archive',
      templateId: 'portfolio',
      title: 'My Archive',
    });

    expect(snippet).toContain('ARENA_CHANNEL="my-archive"');
    expect(snippet).toContain('SITE_TEMPLATE=portfolio');
    expect(snippet).toContain('SITE_TITLE="My Archive"');
    expect(snippet).not.toContain('ARENA_API_TOKEN=');
    expect(snippet).not.toContain('SITE_INDEX_VIEW=');
  });

  it('builds a multi-channel env snippet with pipe labels and strips delimiters', () => {
    const snippet = buildEnvSnippet({
      mode: 'multi',
      channels: [
        { input: 'are.na/alice/work', label: 'Work, Selected' },
        { input: 'notes|draft', label: 'Notes' },
      ],
      templateId: 'index',
      indexView: 'bento',
    });

    expect(snippet).toContain('ARENA_CHANNELS="are.na/alice/work|Work Selected,notesdraft|Notes"');
    expect(snippet).toContain('SITE_TEMPLATE=index');
    expect(snippet).toContain('SITE_INDEX_VIEW=bento');
  });

  it('builds a user-profile snippet with placeholder-only private token settings', () => {
    const snippet = buildEnvSnippet({
      mode: 'user',
      user: 'alice',
      indexView: 'stack',
      includePrivate: true,
    });

    expect(snippet).toContain('ARENA_USER="alice"');
    expect(snippet).toContain('SITE_TEMPLATE=index');
    expect(snippet).toContain('SITE_INDEX_VIEW=stack');
    expect(snippet).toContain('ARENA_API_TOKEN="paste-your-personal-access-token"');
    expect(snippet).toContain('ARENA_ALLOW_PRIVATE=true');
  });

  it('escapes quotes and shell-special characters in env values', () => {
    const snippet = buildEnvSnippet({
      mode: 'single',
      channel: 'demo',
      title: 'A "quoted" $title `x`',
    });

    expect(snippet).toContain('SITE_TITLE="A \\"quoted\\" \\$title \\`x\\`"');
  });
});
