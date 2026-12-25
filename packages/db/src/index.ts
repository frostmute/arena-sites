import { mkdir, open, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import type { FileHandle } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { randomUUID } from 'node:crypto';

export type SiteStatus = 'draft' | 'published' | 'suspended';
export type StoredTemplateId = 'archive-grid' | 'portfolio' | 'blog' | 'index';
export type StoredSourceType = 'public_channel' | 'private_channel' | 'user_profile';

export type SiteRecord = {
  id: string;
  name: string;
  slug: string;
  status: SiteStatus;
  templateId: StoredTemplateId;
  themeSettings: Record<string, unknown>;
  seoSettings: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
};

export type SourceConnectionRecord = {
  id: string;
  siteId: string;
  provider: 'arena';
  sourceType: StoredSourceType;
  channelSlug: string;
  ownerSlug: string | null;
  syncStatus: 'synced' | 'failed' | 'pending';
  lastSyncedAt: string | null;
  lastError: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ContentSnapshotRecord<TSnapshot = unknown> = {
  id: string;
  siteId: string;
  sourceConnectionId: string;
  version: number;
  status: 'current' | 'previous' | 'failed';
  snapshot: TSnapshot;
  fetchedAt: string;
  createdAt: string;
};

export type StoredSite<TSnapshot = unknown> = {
  site: SiteRecord;
  sourceConnection: SourceConnectionRecord;
  currentSnapshot: ContentSnapshotRecord<TSnapshot>;
  sourceConnections?: SourceConnectionRecord[];
  currentSnapshots?: ContentSnapshotRecord<TSnapshot>[];
};

type DatabaseFile = {
  sites: SiteRecord[];
  sourceConnections: SourceConnectionRecord[];
  contentSnapshots: ContentSnapshotRecord[];
};

const EMPTY_DB: DatabaseFile = {
  sites: [],
  sourceConnections: [],
  contentSnapshots: [],
};

const LOCK_TIMEOUT_MS = 5_000;
const STALE_LOCK_MS = 30_000;

function dbPath() {
  const configuredPath = process.env.ARENA_SITES_DB_PATH;
  return configuredPath
    ? resolve(configuredPath)
    : resolve(process.cwd(), '.data/arena-sites.json');
}

function sleep(ms: number) {
  return new Promise<void>((done) => setTimeout(done, ms));
}

async function acquireFileLock(lockPath: string): Promise<FileHandle> {
  const deadline = Date.now() + LOCK_TIMEOUT_MS;

  while (true) {
    try {
      return await open(lockPath, 'wx');
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;

      try {
        const lockStat = await stat(lockPath);
        if (Date.now() - lockStat.mtimeMs > STALE_LOCK_MS) {
          await rm(lockPath, { force: true });
          continue;
        }
      } catch {
        // The lock was released between failures; retry immediately.
      }

      if (Date.now() >= deadline) {
        throw new Error('The local site database is busy. Try again in a moment.');
      }
      await sleep(25);
    }
  }
}

async function withFileLock<T>(operation: () => Promise<T>): Promise<T> {
  const path = dbPath();
  await mkdir(dirname(path), { recursive: true });

  const lock = await acquireFileLock(`${path}.lock`);
  try {
    return await operation();
  } finally {
    await lock.close();
    await rm(`${path}.lock`, { force: true });
  }
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'site';
}

function parseDatabase(value: string): DatabaseFile {
  const parsed: unknown = JSON.parse(value);

  if (
    !parsed ||
    typeof parsed !== 'object' ||
    !Array.isArray((parsed as Partial<DatabaseFile>).sites) ||
    !Array.isArray((parsed as Partial<DatabaseFile>).sourceConnections) ||
    !Array.isArray((parsed as Partial<DatabaseFile>).contentSnapshots)
  ) {
    throw new Error('The local site database has an unsupported shape.');
  }

  return parsed as DatabaseFile;
}

async function readDb(): Promise<DatabaseFile> {
  try {
    return parseDatabase(await readFile(dbPath(), 'utf8'));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return structuredClone(EMPTY_DB);
    throw error;
  }
}

async function writeDb(db: DatabaseFile) {
  const path = dbPath();
  const temporaryPath = `${path}.${process.pid}.${randomUUID()}.tmp`;
  await mkdir(dirname(path), { recursive: true });
  await writeFile(temporaryPath, `${JSON.stringify(db, null, 2)}\n`);
  await rename(temporaryPath, path);
}

function uniqueSiteSlug(base: string, existing: SiteRecord[]) {
  const root = slugify(base);
  let candidate = root;
  let index = 2;

  while (existing.some((site) => site.slug === candidate)) {
    candidate = `${root}-${index}`;
    index += 1;
  }

  return candidate;
}

export type DraftChannelInput<TSnapshot> = {
  channelSlug: string;
  ownerSlug?: string | null;
  sourceType?: StoredSourceType;
  snapshot: TSnapshot;
  fetchedAt: string;
};

export async function createDraftSite<TSnapshot>(input: {
  name: string;
  channelSlug: string;
  ownerSlug?: string | null;
  templateId?: StoredTemplateId;
  sourceType?: StoredSourceType;
  snapshot: TSnapshot;
  fetchedAt: string;
  additionalChannels?: DraftChannelInput<TSnapshot>[];
}): Promise<StoredSite<TSnapshot>> {
  return withFileLock(async () => {
    const db = await readDb();
    const now = new Date().toISOString();
    const siteId = randomUUID();

    const site: SiteRecord = {
      id: siteId,
      name: input.name,
      slug: uniqueSiteSlug(input.name, db.sites),
      status: 'draft',
      templateId: input.templateId ?? 'archive-grid',
      themeSettings: {},
      seoSettings: {},
      createdAt: now,
      updatedAt: now,
    };

    const entries: DraftChannelInput<TSnapshot>[] = [
      {
        channelSlug: input.channelSlug,
        ownerSlug: input.ownerSlug ?? null,
        sourceType: input.sourceType ?? 'public_channel',
        snapshot: input.snapshot,
        fetchedAt: input.fetchedAt,
      },
      ...(input.additionalChannels ?? []),
    ];

    const sourceConnections: SourceConnectionRecord[] = [];
    const currentSnapshots: ContentSnapshotRecord<TSnapshot>[] = [];

    for (const entry of entries) {
      const sourceConnectionId = randomUUID();
      const snapshotId = randomUUID();

      const sourceConnection: SourceConnectionRecord = {
        id: sourceConnectionId,
        siteId,
        provider: 'arena',
        sourceType: entry.sourceType ?? 'public_channel',
        channelSlug: entry.channelSlug,
        ownerSlug: entry.ownerSlug ?? null,
        syncStatus: 'synced',
        lastSyncedAt: entry.fetchedAt,
        lastError: null,
        createdAt: now,
        updatedAt: now,
      };

      const currentSnapshot: ContentSnapshotRecord<TSnapshot> = {
        id: snapshotId,
        siteId,
        sourceConnectionId,
        version: 1,
        status: 'current',
        snapshot: entry.snapshot,
        fetchedAt: entry.fetchedAt,
        createdAt: now,
      };

      db.sourceConnections.push(sourceConnection);
      db.contentSnapshots.push(currentSnapshot as ContentSnapshotRecord);
      sourceConnections.push(sourceConnection);
      currentSnapshots.push(currentSnapshot);
    }

    db.sites.push(site);
    await writeDb(db);

    return {
      site,
      sourceConnection: sourceConnections[0]!,
      currentSnapshot: currentSnapshots[0]!,
      sourceConnections,
      currentSnapshots,
    };
  });
}

function storedSiteFromDb<TSnapshot>(
  db: DatabaseFile,
  site: SiteRecord,
): StoredSite<TSnapshot> | null {
  const sourceConnections = db.sourceConnections.filter((candidate) => candidate.siteId === site.id);
  const currentSnapshots = db.contentSnapshots.filter(
    (candidate) => candidate.siteId === site.id && candidate.status === 'current',
  ) as ContentSnapshotRecord<TSnapshot>[];

  const sourceConnection = sourceConnections[0];
  const currentSnapshot = currentSnapshots[0];
  if (!sourceConnection || !currentSnapshot) return null;

  return {
    site,
    sourceConnection,
    currentSnapshot,
    sourceConnections,
    currentSnapshots,
  };
}

export async function getStoredSiteBySlug<TSnapshot = unknown>(slug: string): Promise<StoredSite<TSnapshot> | null> {
  const db = await readDb();
  const site = db.sites.find((candidate) => candidate.slug === slug);
  return site ? storedSiteFromDb<TSnapshot>(db, site) : null;
}

export async function listStoredSites<TSnapshot = unknown>(): Promise<StoredSite<TSnapshot>[]> {
  const db = await readDb();
  return db.sites.flatMap((site) => {
    const stored = storedSiteFromDb<TSnapshot>(db, site);
    return stored ? [stored] : [];
  });
}
export async function updateStoredSnapshot(
  siteSlug: string,
  updater: (snapshot: unknown) => unknown | null,
): Promise<boolean> {
  return withFileLock(async () => {
    const db = await readDb();
    const site = db.sites.find((candidate) => candidate.slug === siteSlug);
    if (!site) return false;
    const record = db.contentSnapshots.find(
      (candidate) => candidate.siteId === site.id && candidate.status === 'current',
    );
    if (!record) return false;
    const next = updater(record.snapshot);
    if (next === null) return false;
    record.snapshot = next;
    site.updatedAt = new Date().toISOString();
    await writeDb(db);
    return true;
  });
}
