import Navbar from "@/components/Navbar";
import { client } from '@/sanity/lib/client';
import Link from 'next/link';
import SectionLabel from "@/components/SectionLabel";
import { CollapsibleMonth, CollapsibleSection } from './Collapsible';
import styles from './blog.module.css';

// Blog index: kanji headings, no outer boxes, the categories as tabs
// (?category=<slug>, the same links the home page uses), pinned posts on top,
// then every post grouped by month. Pinned and each month fold away on click.
// A post's image shows wherever it has one.

// Rendered on the server, so content can be up to a minute stale.
export const revalidate = 60;

interface Post {
  _id: string;
  title: string;
  slug: string;
  publishedAt: string;
  excerpt?: string;
  isPinned?: boolean;
  categorySlug?: string;
  categoryTitle?: string;
  imageUrl?: string;
}

interface Category {
  title: string;
  slug: string;
}

// Dates render on the server (UTC on Vercel), but posts are written in New
// York: one published the evening of Oct 18 is stored as Oct 19 UTC. Pin the
// zone so dates read as they were written.
const TIME_ZONE = 'America/New_York';
const monthKey = (iso: string) =>
  new Date(iso).toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: TIME_ZONE });
const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: TIME_ZONE });
const dayNum = (iso: string) =>
  new Date(iso).toLocaleDateString('en-US', { day: '2-digit', timeZone: TIME_ZONE });

function groupByMonth(posts: Post[]) {
  const groups: { month: string; posts: Post[] }[] = [];
  for (const p of posts) {
    const m = monthKey(p.publishedAt);
    const last = groups[groups.length - 1];
    if (last?.month === m) last.posts.push(p);
    else groups.push({ month: m, posts: [p] });
  }
  return groups;
}

function CategoryTag({ post }: { post: Post }) {
  return post.categoryTitle ? <span className={styles.tag}>{post.categoryTitle}</span> : null;
}

/* Pinned strip + month-by-month table of contents. */
function IndexLayout({ posts, pinned }: { posts: Post[]; pinned: Post[] }) {
  return (
    <div className={styles.stack}>
      {pinned.length > 0 && (
        <CollapsibleSection kanji="栞" text="Pinned">
          <div className={styles.pinnedRow}>
            {pinned.map((p) => (
              <Link
                key={p._id}
                href={`/blog/${p.slug}`}
                className={`${styles.pinnedCard} ${p.imageUrl ? styles.pinnedCardImage : ''}`}
              >
                {p.imageUrl && <img src={p.imageUrl} alt="" className={styles.pinnedCover} />}
                <div className={styles.pinnedBody}>
                  <p className={styles.meta}>{shortDate(p.publishedAt)} <CategoryTag post={p} /></p>
                  <h3 className={styles.cardTitle}>{p.title}</h3>
                  {p.excerpt && <p className={styles.excerpt}>{p.excerpt}</p>}
                </div>
              </Link>
            ))}
          </div>
        </CollapsibleSection>
      )}

      <section>
        <SectionLabel kanji="暦" text="Archive" />
        {groupByMonth(posts).map((g) => (
          <CollapsibleMonth key={g.month} month={g.month} count={g.posts.length}>
            <ul className={styles.rows}>
              {g.posts.map((p) => (
                <li key={p._id}>
                  <Link href={`/blog/${p.slug}`} className={styles.row}>
                    <span className={styles.rowDay}>{dayNum(p.publishedAt)}</span>
                    <span className="min-w-0">
                      <span className={styles.rowTitle}>
                        {p.isPinned && <span className={styles.pin} title="Pinned">栞</span>}
                        {p.title}
                      </span>
                      {p.excerpt && <span className={styles.rowExcerpt}>{p.excerpt}</span>}
                    </span>
                    <span className={styles.rowThumbSlot}>
                      {p.imageUrl && <img src={p.imageUrl} alt="" className={styles.rowThumb} />}
                    </span>
                    {/* Slots stay even when empty so every row's arrow lines up. */}
                    <span className={styles.rowTagSlot}><CategoryTag post={p} /></span>
                    <span className={styles.rowArrow} aria-hidden>→</span>
                  </Link>
                </li>
              ))}
            </ul>
          </CollapsibleMonth>
        ))}
      </section>
    </div>
  );
}

export default async function BlogPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { category } = await searchParams;

  const data: { posts: Post[]; categories: Category[] } = await client.fetch(`{
    "posts": *[_type == "post" && defined(publishedAt)] | order(publishedAt desc) {
      _id, title, "slug": slug.current, publishedAt, excerpt, isPinned,
      "categorySlug": categories[0]->slug.current,
      "categoryTitle": categories[0]->title,
      "imageUrl": mainImage.asset->url
    },
    "categories": *[_type == "category" && defined(slug.current)] | order(title asc) { title, "slug": slug.current }
  }`, {}, { next: { revalidate: 60 } });

  const allPosts = data.posts || [];
  const categories = data.categories || [];
  const active = categories.some((c) => c.slug === category) ? (category as string) : 'all';
  const posts = active === 'all' ? allPosts : allPosts.filter((p) => p.categorySlug === active);
  const pinned = posts.filter((p) => p.isPinned).slice(0, 3);
  const firstMonth = allPosts.length ? monthKey(allPosts[allPosts.length - 1].publishedAt) : '';

  const href = (c: string) => (c === 'all' ? '/blog' : `/blog?category=${c}`);

  return (
    <div className="content-wrapper">
      <Navbar />

      <main className="page-container">
        <header className={styles.header}>
          <span className={styles.headerKanji} lang="ja">記</span>
          <h1 className={styles.headerTitle}>Blog</h1>
          <p className={styles.headerSub}>
            {allPosts.length} posts{firstMonth && ` · since ${firstMonth}`}
          </p>
        </header>

        <nav className={styles.tabs} aria-label="Categories">
          <Link href={href('all')} className={`${styles.tab} ${active === 'all' ? styles.tabActive : ''}`}>
            All <span className={styles.tabCount}>{allPosts.length}</span>
          </Link>
          {categories.map((c) => (
            <Link
              key={c.slug}
              href={href(c.slug)}
              className={`${styles.tab} ${active === c.slug ? styles.tabActive : ''}`}
            >
              {c.title}{' '}
              <span className={styles.tabCount}>{allPosts.filter((p) => p.categorySlug === c.slug).length}</span>
            </Link>
          ))}
        </nav>

        {posts.length === 0 ? (
          <p className={styles.empty}>No posts in this category yet.</p>
        ) : (
          <IndexLayout posts={posts} pinned={pinned} />
        )}
      </main>
    </div>
  );
}
