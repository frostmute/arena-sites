import { describe, expect, it } from 'vitest';
import { getArchiveCoverage } from '../packages/templates/src/archive-coverage';
import type { ArenaChannel, ArenaPage } from '../packages/arena/src/index';

const channel = { totalBlocks: 60 } as ArenaChannel;
const page = { blocks: Array.from({ length: 50 }, (_, id) => ({ id: String(id) })), pageInfo: { totalCount: 60, hasNextPage: true } } as ArenaPage;

describe('archive coverage', () => {
  it('marks a first page as incomplete and reports shown and total entries', () => {
    expect(getArchiveCoverage(channel, page)).toEqual({ shown: 50, total: 60, incomplete: true });
  });
  it('recognizes a complete archive', () => {
    expect(getArchiveCoverage({ ...channel, totalBlocks: 50 }, { ...page, pageInfo: { ...page.pageInfo, hasNextPage: false } })).toEqual({ shown: 50, total: 50, incomplete: false });
  });
  it('uses page metadata and detects a count mismatch even without a next page flag', () => {
    expect(getArchiveCoverage({ ...channel, totalBlocks: null }, { ...page, pageInfo: { ...page.pageInfo, hasNextPage: false } })).toEqual({ shown: 50, total: 60, incomplete: true });
  });
  it('does not invent a total when none is available', () => {
    expect(getArchiveCoverage({ ...channel, totalBlocks: null }, { ...page, pageInfo: { ...page.pageInfo, totalCount: null, hasNextPage: false } })).toEqual({ shown: 50, total: null, incomplete: false });
  });
});
