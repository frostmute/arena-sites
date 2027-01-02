import type { Metadata } from 'next';
import { ArchiveGridTemplate } from '@arena-sites/templates';
import {
  EXAMPLE_CHANNEL_URL,
  examplePageHref,
  getExampleChannelSnapshot,
  parseExamplePageNumber,
  withExampleBlockHrefs,
} from '@/lib/landing-preview';
import { ExampleChrome, ExampleUnavailable } from './example-chrome';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[] }>;
}): Promise<Metadata> {
  const params = await searchParams;
  const page = parseExamplePageNumber(params.page);
  const snapshot = await getExampleChannelSnapshot(page);
  const title = snapshot?.channel.title ?? 'Spheres.Sphered';

  return {
    title: page > 1 ? `${title} · page ${page}` : title,
    description: snapshot?.channel.description || 'A live Are.na channel rendered as an example Are.na-Sites archive.',
    robots: { index: false, follow: false },
  };
}

export default async function ExampleArchivePage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string | string[] }>;
}) {
  const params = await searchParams;
  const pageNumber = parseExamplePageNumber(params.page);
  let snapshot = await getExampleChannelSnapshot(pageNumber);
  const requestedTotalPages = snapshot?.page.pageInfo.totalPages ?? null;
  if (
    snapshot &&
    snapshot.page.blocks.length === 0 &&
    requestedTotalPages !== null &&
    pageNumber > requestedTotalPages
  ) {
    snapshot = await getExampleChannelSnapshot(requestedTotalPages);
  }
  const channelTitle = snapshot?.channel.title ?? 'Spheres.Sphered';
  const channelUrl = snapshot?.channel.url ?? EXAMPLE_CHANNEL_URL;

  if (!snapshot) {
    return (
      <>
        <ExampleChrome channelTitle={channelTitle} channelUrl={channelUrl} />
        <ExampleUnavailable channelUrl={channelUrl} />
      </>
    );
  }

  const totalPages = snapshot.page.pageInfo.totalPages;
  const currentPage = snapshot.page.pageInfo.page;
  const prevHref = currentPage > 1 ? examplePageHref(currentPage - 1) : null;
  const nextHref =
    snapshot.page.pageInfo.hasNextPage || (totalPages !== null && currentPage < totalPages)
      ? examplePageHref(snapshot.page.pageInfo.nextPage ?? currentPage + 1)
      : null;

  return (
    <>
      <ExampleChrome channelTitle={snapshot.channel.title} channelUrl={snapshot.channel.url} />
      <ArchiveGridTemplate
        channel={snapshot.channel}
        page={withExampleBlockHrefs(snapshot.page)}
        homeHref="/example"
        pagination={{
          page: currentPage,
          totalPages,
          prevHref,
          nextHref,
        }}
      />
    </>
  );
}
