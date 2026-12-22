import Navbar from "@/components/Navbar";
import SectionLabel from "@/components/SectionLabel";
import { client } from '@/sanity/lib/client';
import { CratePicker, PodiumStage } from './SongPlayers';
import type { Playlist, Topic, Track } from './types';
import styles from './songs.module.css';

// revalidate: 0 forced a live, uncached Sanity round-trip on every request
// before any HTML could be sent — see app/page.tsx for the same fix and
// reasoning. 60s keeps content close to live without blocking every visit.
export const revalidate = 60;

// Formal numerals for numbering the playlist groups.
const NUMERALS = ['壱', '弐', '参', '肆', '伍', '陸', '漆', '捌', '玖', '拾'];
// 一 二 三 on the podium blocks.
const RANK_KANJI = ['一', '二', '三'];

interface MusicPageData {
  pageTitle?: string;
  topSongs?: { title: string; artist: string; spotifyTrackUrl?: string }[];
  playlistTopics?: { topicName: string; topicDescription?: string; urls?: string[] }[];
}

function resolveEmbedUrl(url: string | undefined): string | null {
  if (!url) return null;
  const cleanUrl = url.trim();

  if (cleanUrl.includes('spotify.com')) {
    if (cleanUrl.includes('/embed/')) return cleanUrl;
    const spotifyMatches = cleanUrl.match(/spotify\.com\/(playlist|album|track)\/([a-zA-Z0-9]+)/);
    if (spotifyMatches) {
      return `https://open.spotify.com/embed/${spotifyMatches[1]}/${spotifyMatches[2]}`;
    }
  }

  if (cleanUrl.includes('youtube.com') || cleanUrl.includes('youtu.be')) {
    if (cleanUrl.includes('/embed/')) return cleanUrl;
    const list = cleanUrl.match(/[?&]list=([a-zA-Z0-9_-]+)/)?.[1];
    const videoId = cleanUrl.includes('youtu.be/')
      ? cleanUrl.split('youtu.be/')[1]?.split(/[?#]/)[0]
      : cleanUrl.match(/[?&]v=([a-zA-Z0-9_-]+)/)?.[1];
    // "RD…" lists are YouTube's automatic mixes, built around one video, so a
    // link to one is really that song. (RDCLAK… are real curated playlists.)
    const autoMix = !!videoId && !!list?.startsWith('RD') && !list.startsWith('RDCLAK');
    if (list && !autoMix) {
      return `https://www.youtube.com/embed/videoseries?list=${list}`;
    }
    if (videoId) {
      return `https://www.youtube.com/embed/${videoId}`;
    }
  }
  return cleanUrl || null;
}

// Whether a link is a single song, an album or a playlist, from its player URL.
function typeOf(embedSrc: string): Playlist['type'] {
  if (embedSrc.includes('youtube.com')) return embedSrc.includes('videoseries') ? 'playlist' : 'song';
  if (embedSrc.includes('/track/')) return 'song';
  return embedSrc.includes('/album/') ? 'album' : 'playlist';
}

// Cover art + title for a Spotify or YouTube link, from their public oEmbed
// lookups (cached for a day). The players themselves can't be restyled, so
// the page draws its own covers and loads a player only once one is chosen.
async function oembed(url: string): Promise<{ title?: string; thumbnail_url?: string } | null> {
  const endpoint = url.includes('spotify.com')
    ? `https://open.spotify.com/oembed?url=${encodeURIComponent(url)}`
    : url.includes('youtu')
      ? `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`
      : null;
  if (!endpoint) return null;
  try {
    const res = await fetch(endpoint, { next: { revalidate: 86400 } });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

export default async function PlaylistPage() {
  let musicData: MusicPageData | null = null;
  try {
    musicData = await client.fetch(
      `*[_type == "musicPage"][0] { pageTitle, topSongs, playlistTopics }`,
      {},
      { next: { revalidate: 60 } },
    );
  } catch {
    console.error('Could not load the songs page from Sanity');
  }

  const pageTitle = musicData?.pageTitle || 'Songs';

  const tracks: Track[] = (
    await Promise.all(
      (musicData?.topSongs ?? [])
        .filter((s) => s.spotifyTrackUrl)
        .map(async (s, i): Promise<Track | null> => {
          const embedSrc = resolveEmbedUrl(s.spotifyTrackUrl);
          if (!embedSrc) return null;
          const meta = await oembed(s.spotifyTrackUrl!);
          return { rank: i + 1, title: s.title || meta?.title || 'Untitled', artist: s.artist, embedSrc, cover: meta?.thumbnail_url };
        }),
    )
  ).filter((t): t is Track => !!t);

  const topics: Topic[] = (
    await Promise.all(
      (musicData?.playlistTopics ?? []).map(async (t, ti) => ({
        name: t.topicName,
        description: t.topicDescription,
        numeral: NUMERALS[ti] ?? String(ti + 1),
        playlists: (
          await Promise.all(
            (t.urls ?? []).filter(Boolean).map(async (url): Promise<Playlist | null> => {
              const embedSrc = resolveEmbedUrl(url);
              if (!embedSrc) return null;
              const meta = await oembed(url);
              const youtube = embedSrc.includes('youtube.com');
              const type = typeOf(embedSrc);
              const kind = `${youtube ? 'YouTube' : 'Spotify'} ${type}`;
              return {
                title: meta?.title || kind,
                cover: meta?.thumbnail_url,
                kind,
                type,
                embedSrc,
                height: youtube ? 360 : 152,
              };
            }),
          )
        ).filter((x): x is Playlist => !!x),
      })),
    )
  ).filter((t) => t.playlists.length > 0);

  // "6 playlists · 5 songs": what the page actually holds, by type. The podium's
  // top tracks count as songs too.
  const entries = topics.flatMap((t) => t.playlists);
  const counts = (['playlist', 'album', 'song'] as const)
    .map((type) => [entries.filter((e) => e.type === type).length + (type === 'song' ? tracks.length : 0), type] as const)
    .filter(([n]) => n > 0)
    .map(([n, type]) => `${n} ${n === 1 ? type : `${type}s`}`)
    .join(' · ');

  return (
    <div className="content-wrapper">
      <Navbar />

      <main className="page-container">
        <header className={styles.header}>
          <span className={styles.headerKanji} lang="ja">歌</span>
          <h1 className={styles.headerTitle}>{pageTitle}</h1>
          {counts && <p className={styles.headerSub}>{counts}</p>}
        </header>

        <div className={styles.stack}>
          {tracks.length > 0 && (
            <section>
              <SectionLabel kanji="頂" text="Top tracks" />
              <PodiumStage tracks={tracks} rankKanji={RANK_KANJI} />
            </section>
          )}

          {topics.map((t) => (
            <section key={t.name}>
              <SectionLabel kanji={t.numeral} text={t.name} />
              {t.description && <p className={styles.topicDesc}>{t.description}</p>}
              <CratePicker playlists={t.playlists} />
            </section>
          ))}
        </div>
      </main>
    </div>
  );
}
