import { client } from '@/sanity/lib/client';
import LibraryView from './LibraryView';
import type { Item, Kind } from './types';

// Re-fetched at most once a minute, so edits in Sanity show up shortly after
// publishing without every visit hitting the CMS.
export const revalidate = 60;

const ENTRY = `{
  title,
  "cover": coverImage.asset->url,
  "color": coverImage.asset->metadata.palette.dominant.background,
  "aspect": coverImage.asset->metadata.dimensions.aspectRatio,
  status, rating, review
}`;
const QUERY = `{
  "games": *[_type == "game" && defined(gamesList)] | order(_updatedAt desc)[0].gamesList[]{ "creator": developer, ...${ENTRY} },
  "books": *[_type == "book" && defined(booksList)] | order(_updatedAt desc)[0].booksList[]{ "creator": author, ...${ENTRY} }
}`;

interface Raw {
  title: string; creator?: string; cover?: string; color?: string; aspect?: number;
  status: Item['status']; rating?: string; review?: string;
}

// A stable 0–999 number from the title, for book heights and small tilts.
function hash(s: string) {
  let h = 7;
  for (const ch of s) h = (h * 31 + ch.codePointAt(0)!) % 1000;
  return h;
}

// Dark or white lettering, whichever reads better on a book's colour.
function inkFor(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum > 0.62 ? '#1d1216' : '#ffffff';
}

function toItem(r: Raw, kind: Kind): Item {
  const color = r.color || '#3b252d';
  return {
    title: r.title,
    creator: r.creator,
    cover: r.cover ? `${r.cover}?w=600&auto=format` : undefined,
    status: r.status,
    stars: r.rating ? (r.rating.match(/⭐/gu)?.length ?? 0) : null,
    review: r.review,
    color,
    ink: inkFor(color),
    ar: Math.min(Math.max(r.aspect || 0.7, 0.62), kind === 'games' ? 1 : 0.8),
    seed: hash(r.title),
  };
}

export default async function LibraryPage() {
  let data: { games?: Raw[]; books?: Raw[] } | null = null;
  try {
    data = await client.fetch(QUERY, {}, { next: { revalidate: 60 } });
  } catch {
    console.error('Could not load the library from Sanity');
  }
  const games = (data?.games || []).map((r) => toItem(r, 'games'));
  const books = (data?.books || []).map((r) => toItem(r, 'books'));
  return <LibraryView games={games} books={books} />;
}
