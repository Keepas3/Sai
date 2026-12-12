import Navbar from "@/components/Navbar";
import BlogLinkButton from '@/components/BlogLinkButton';
import { client } from '@/sanity/lib/client';
import { PortableText, type PortableTextComponents } from '@portabletext/react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import styles from './post.module.css';

// A single blog post as a diary (日記) page: the date written the Japanese
// way, the text beside a pink notebook-margin line, a cover photo taped in as
// a snapshot, then 終 ("end") and links to the older and newer posts.

// Content can be up to a minute stale.
export const revalidate = 60;

interface Category {
  title: string;
  slug: string;
}

interface NeighborPost {
  title: string;
  slug: string;
}

interface Post {
  title: string;
  slug: string;
  publishedAt: string;
  excerpt?: string;
  // PortableText blocks; only the text spans are read here (word count).
  body?: { _type: string; children?: { text?: string }[] }[];
  imageUrl?: string;
  categories?: Category[];
  older?: NeighborPost;
  newer?: NeighborPost;
}

// Posts are written in New York, but the server renders in UTC (on Vercel):
// one published the evening of Oct 18 is stored as Oct 19 UTC. Pin the zone
// so dates read as they were written (same as the /blog index).
const TIME_ZONE = 'America/New_York';
const fmt = (iso: string, opts: Intl.DateTimeFormatOptions, locale = 'en-US') =>
  new Date(iso).toLocaleDateString(locale, { ...opts, timeZone: TIME_ZONE });

function readMinutes(post: Post) {
  const words = (post.body ?? [])
    .flatMap((b) => b.children ?? [])
    .reduce((n, c) => n + (c.text?.split(/\s+/).filter(Boolean).length ?? 0), 0);
  return Math.max(1, Math.round(words / 200));
}

const text: PortableTextComponents = {
  block: {
    normal: ({ children }) => <p className={styles.p}>{children}</p>,
    h1: ({ children }) => <h2 className={styles.h1}>{children}</h2>,
    h2: ({ children }) => <h3 className={styles.h2}>{children}</h3>,
    blockquote: ({ children }) => <blockquote className={styles.quote}>{children}</blockquote>,
  },
  list: {
    bullet: ({ children }) => <ul className={styles.ul}>{children}</ul>,
    number: ({ children }) => <ol className={styles.ol}>{children}</ol>,
  },
  listItem: {
    bullet: ({ children }) => <li>{children}</li>,
    number: ({ children }) => <li>{children}</li>,
  },
  marks: {
    strong: ({ children }) => <strong className={styles.strong}>{children}</strong>,
    code: ({ children }) => <code className={styles.code}>{children}</code>,
    link: ({ children, value }) => (
      <BlogLinkButton href={value?.href} variant="diary">{children}</BlogLinkButton>
    ),
  },
};

function Body({ post }: { post: Post }) {
  return post.body?.length ? (
    <div className={styles.body}>
      <PortableText value={post.body as never} components={text} />
    </div>
  ) : (
    <p className={styles.emptyBody}>Nothing written here yet.</p>
  );
}

function Tags({ post }: { post: Post }) {
  return (
    <>
      {post.categories?.map((c) => (
        <Link key={c.slug} href={`/blog?category=${c.slug}`} className={styles.tag}>
          {c.title}
        </Link>
      ))}
    </>
  );
}

function BackLink() {
  return (
    <Link href="/blog" className={styles.back}>
      <span aria-hidden>←</span> All posts
    </Link>
  );
}

// 終 ("end"), as at the close of a Japanese film, between two bead lines.
function EndMark() {
  return (
    <div className={styles.end} aria-hidden>
      <span className={styles.endRule} />
      <span className={styles.endKanji} lang="ja">終</span>
      <span className={`${styles.endRule} ${styles.endRuleRight}`} />
    </div>
  );
}

function PostNav({ post }: { post: Post }) {
  if (!post.older && !post.newer) return null;
  return (
    <nav className={styles.postNav} aria-label="More posts">
      {post.older ? (
        <Link href={`/blog/${post.older.slug}`} className={styles.navLink}>
          <span className={styles.navDir}>← Older</span>
          <span className={styles.navTitle}>{post.older.title}</span>
        </Link>
      ) : <span />}
      {post.newer ? (
        <Link href={`/blog/${post.newer.slug}`} className={`${styles.navLink} ${styles.navNewer}`}>
          <span className={styles.navDir}>Newer →</span>
          <span className={styles.navTitle}>{post.newer.title}</span>
        </Link>
      ) : <span />}
    </nav>
  );
}

/* A 日記 page: Japanese-style date, notebook margin, taped-in photo. */
function Diary({ post }: { post: Post }) {
  const y = fmt(post.publishedAt, { year: 'numeric' });
  const m = fmt(post.publishedAt, { month: 'numeric' });
  const d = fmt(post.publishedAt, { day: 'numeric' });
  const wd = fmt(post.publishedAt, { weekday: 'short' }, 'ja-JP');
  return (
    <article className={styles.diary}>
      <BackLink />
      <header className={styles.diaryHead}>
        <p className={styles.diaryDate} lang="ja">
          {y}<small>年</small>{m}<small>月</small>{d}<small>日</small>
          <span className={styles.diaryWeekday}>（{wd}）</span>
        </p>
        <p className={styles.metaLine}>
          {fmt(post.publishedAt, { weekday: 'long', month: 'long', day: 'numeric' })} · {readMinutes(post)} min read
        </p>
        <h1 className={styles.diaryTitle}>{post.title}</h1>
        <div className={styles.tags}><Tags post={post} /></div>
      </header>
      <div className={styles.paper}>
        {post.imageUrl && (
          <figure className={styles.snapshot}>
            <img src={post.imageUrl} alt="" />
          </figure>
        )}
        <Body post={post} />
      </div>
      <EndMark />
      <PostNav post={post} />
    </article>
  );
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const post: Post | null = await client.fetch(
    `*[_type == "post" && slug.current == $slug][0] {
      title, "slug": slug.current, publishedAt, excerpt, body,
      "imageUrl": mainImage.asset->url,
      "categories": categories[0..2]-> { title, "slug": slug.current },
      "older": *[_type == "post" && defined(publishedAt) && publishedAt < ^.publishedAt] | order(publishedAt desc)[0] { title, "slug": slug.current },
      "newer": *[_type == "post" && defined(publishedAt) && publishedAt > ^.publishedAt] | order(publishedAt asc)[0] { title, "slug": slug.current }
    }`,
    { slug },
    { next: { revalidate: 60 } },
  );
  if (!post) notFound();

  return (
    <div className="content-wrapper">
      <Navbar />

      <main className="page-container">
        <Diary post={post} />
      </main>
    </div>
  );
}
