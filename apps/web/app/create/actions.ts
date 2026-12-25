'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import {
  ArenaInputError,
  getArenaSnapshot,
  getArenaUser,
  getArenaUserChannels,
  parseArenaChannelInput,
  parseArenaUserInput,
  type ArenaChannelSummary,
  type ArenaSnapshot,
  type ArenaUser, getArenaChannelPreviewImages, type ArenaImage } from '@arena-sites/arena';
import {
  createDraftSite,
  type StoredSourceType,
  type StoredTemplateId,
} from '@arena-sites/db';
import { clientRateLimitKey, createSiteRateLimiter } from '@/lib/create-rate-limit';
import { isServerlessHost } from '@/lib/personal-site-config';

export type CreateSiteMode = 'single' | 'multi' | 'user';

export type UserIndexSnapshot = {
  kind: 'user-index';
  user: ArenaUser;
  channels: ArenaChannelSummary[];
  channelSnapshots?: Record<string, ArenaSnapshot>;
  fetchedAt: string;
};

export type StoredDraftSnapshot = ArenaSnapshot | UserIndexSnapshot;

export type CreateSiteState =
  | { status: 'idle' }
  | {
      status: 'error';
      message: string;
      channel: string;
      mode?: CreateSiteMode;
      templateId?: StoredTemplateId;
    };

const VALID_MODES = new Set<CreateSiteMode>(['single', 'multi', 'user']);
const VALID_TEMPLATES = new Set<StoredTemplateId>([
  'archive-grid',
  'portfolio',
  'blog',
  'index',
]);
const MAX_MULTI_CHANNELS = 8;

function parseMode(value: FormDataEntryValue | null): CreateSiteMode {
  const normalized = String(value ?? 'single').trim() as CreateSiteMode;
  return VALID_MODES.has(normalized) ? normalized : 'single';
}

function parseTemplateId(value: FormDataEntryValue | null, mode: CreateSiteMode): StoredTemplateId {
  const normalized = String(value ?? '').trim() as StoredTemplateId;
  if (VALID_TEMPLATES.has(normalized)) return normalized;
  return mode === 'user' ? 'index' : 'archive-grid';
}

function sourceTypeForVisibility(visibility: string | null): StoredSourceType {
  return visibility === 'private' ? 'private_channel' : 'public_channel';
}

export async function createSiteAction(
  _previousState: CreateSiteState,
  formData: FormData,
): Promise<CreateSiteState> {
  const mode = parseMode(formData.get('mode'));
  const channel = String(formData.get('channel') ?? '').trim();
  const templateId = parseTemplateId(formData.get('templateId'), mode);
  // Ephemeral local-only token: used solely for the outbound fetch and never stored or echoed.
  const ephemeralToken = String(formData.get('apiToken') ?? '').trim() || undefined;

  if (isServerlessHost()) {
    return {
      status: 'error',
      message: 'Draft creation is only available locally. Configure ARENA_CHANNEL, ARENA_CHANNELS, or ARENA_USER to run your own hosted archive.',
      channel,
      mode,
      templateId,
    };
  }

  let siteSlug: string;

  try {
    const requestHeaders = await headers();
    const rateLimit = createSiteRateLimiter.check(
      clientRateLimitKey(
        requestHeaders.get('x-forwarded-for') ?? requestHeaders.get('x-real-ip'),
      ),
    );

    if (!rateLimit.allowed) {
      return {
        status: 'error',
        message: `Too many create attempts. Try again in ${rateLimit.retryAfterSeconds}s.`,
        channel,
        mode,
        templateId,
      };
    }

    if (mode === 'user') {
      const userRef = parseArenaUserInput(channel);
      const [user, userChannels] = await Promise.all([
        getArenaUser(userRef.slug, ephemeralToken),
        getArenaUserChannels(userRef.slug, {
          perPage: 100,
          sort: 'updated_at_desc',
          token: ephemeralToken,
        }),
      ]);
      const visibleChannels = ephemeralToken
        ? userChannels.channels
        : userChannels.channels.filter((item) => item.visibility !== 'private');
      const previewTargets = visibleChannels.slice(0, ephemeralToken ? 60 : 20);
      const previewMap = new Map<string, ArenaImage[]>();
      for (let i = 0; i < previewTargets.length; i += 4) {
        const batch = previewTargets.slice(i, i + 4);
        const settled = await Promise.allSettled(
          batch.map((ch) =>
            getArenaChannelPreviewImages(ch.slug, {
              perPage: 8,
              maxImages: 4,
              sort: 'created_at_desc',
              token: ephemeralToken,
            }),
          ),
        );
        for (let j = 0; j < batch.length; j += 1) {
          const result = settled[j];
          if (result?.status === 'fulfilled') {
            previewMap.set(batch[j]!.slug, result.value);
          }
        }
      }
      const hydratedChannels = visibleChannels.map((item) =>
        previewMap.has(item.slug)
          ? { ...item, previewImages: previewMap.get(item.slug) ?? [] }
          : item,
      );
      const snapshot: UserIndexSnapshot = {
        kind: 'user-index',
        user,
        channels: hydratedChannels,
        fetchedAt: new Date().toISOString(),
      };
      const stored = await createDraftSite<StoredDraftSnapshot>({
        name: user.name,
        channelSlug: user.slug,
        ownerSlug: user.slug,
        templateId,
        sourceType: 'user_profile',
        snapshot,
        fetchedAt: snapshot.fetchedAt,
      });
      siteSlug = stored.site.slug;
    } else if (mode === 'multi') {
      const rawInputs = channel
        .split(/[,\n]/)
        .map((entry) => entry.trim())
        .filter(Boolean);
      if (rawInputs.length === 0) {
        throw new ArenaInputError('Enter at least one Are.na channel URL or slug.');
      }
      if (rawInputs.length > MAX_MULTI_CHANNELS) {
        throw new ArenaInputError(`Enter up to ${MAX_MULTI_CHANNELS} channels per local draft.`);
      }

      const refs = rawInputs.map((entry) => parseArenaChannelInput(entry));
      const uniqueSlugs = Array.from(new Set(refs.map((ref) => ref.slug)));
      const settled = await Promise.allSettled(
        uniqueSlugs.map((slug) => getArenaSnapshot(slug, ephemeralToken)),
      );
      const snapshots = settled.flatMap((result) =>
        result.status === 'fulfilled' ? [result.value] : [],
      );
      if (snapshots.length === 0) {
        throw new Error('Could not load any of the requested channels.');
      }

      const [first, ...rest] = snapshots;
      const stored = await createDraftSite<StoredDraftSnapshot>({
        name: first!.channel.title,
        channelSlug: first!.channel.slug,
        ownerSlug: first!.channel.ownerSlug,
        templateId,
        sourceType: sourceTypeForVisibility(first!.channel.visibility),
        snapshot: first!,
        fetchedAt: first!.fetchedAt,
        additionalChannels: rest.map((snapshot) => ({
          channelSlug: snapshot.channel.slug,
          ownerSlug: snapshot.channel.ownerSlug,
          sourceType: sourceTypeForVisibility(snapshot.channel.visibility),
          snapshot,
          fetchedAt: snapshot.fetchedAt,
        })),
      });
      siteSlug = stored.site.slug;
    } else {
      const ref = parseArenaChannelInput(channel);
      const snapshot = await getArenaSnapshot(ref.slug, ephemeralToken);
      const stored = await createDraftSite<StoredDraftSnapshot>({
        name: snapshot.channel.title,
        channelSlug: snapshot.channel.slug,
        ownerSlug: snapshot.channel.ownerSlug,
        templateId,
        sourceType: sourceTypeForVisibility(snapshot.channel.visibility),
        snapshot,
        fetchedAt: snapshot.fetchedAt,
      });
      siteSlug = stored.site.slug;
    }
  } catch (error) {
    if (error instanceof ArenaInputError) {
      return { status: 'error', message: error.message, channel, mode, templateId };
    }

    return {
      status: 'error',
      message: 'Could not create the draft site right now. Check the input and try again.',
      channel,
      mode,
      templateId,
    };
  }

  redirect(`/s/${siteSlug}`);
}
