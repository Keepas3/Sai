import Navbar from "@/components/Navbar";
import SpotifyStatus from "@/components/SpotifyStatus"; 
import FortuneSlip from "@/components/FortuneSlip";
import { client } from '@/sanity/lib/client';
import Link from 'next/link';
import SectionLabel from "@/components/SectionLabel";
import SeasonalBanner from "@/components/season/SeasonalBanner";
import styles from './home.module.css';

// Was force-dynamic + revalidate: 0 (see the fetch's cache option below) —
// that forced a live, uncached round-trip to Sanity for this whole
// combined query on every single request before any HTML could be sent,
// which is the main reason FCP on this page was slow. Sanity content here
// (profile, projects, currently-playing games/books, blog categories)
// doesn't need to be instantaneous — a short revalidation window lets
// Vercel serve a cached response immediately for most visits and only hit
// Sanity again in the background once it's stale.
export const revalidate = 60;

interface ProfileData {
  name: string;
  bio: string;
  avatarUrl: string;
  bannerUrl: string;
  winterBannerUrl?: string;
}

interface DashboardProject {
  title: string;
  description: string;
  projectLink?: string;
  slug: string;
  imageUrl?: string;
}

interface HomeMediaItem {
  title: string;
  status: string;
  imageUrl?: string;
}

interface DashboardCategory {
  title: string;
  description?: string;
  slug: string;
}

const STATUS_LABEL: Record<string, string> = {
  playing: 'Playing',
  reading: 'Reading',
  backlog: 'Backlog',
  completed: 'Completed',
};

function statusClass(status: string) {
  if (status === 'playing' || status === 'reading') return styles.statusActive;
  if (status === 'backlog') return styles.statusBacklog;
  return styles.statusDone;
}

// One game or book: cover (or a GAME/BOOK placeholder), title, status.
function MediaRow({ item, kind }: { item: HomeMediaItem; kind: string }) {
  return (
    <div className={styles.mediaRow}>
      {item.imageUrl ? (
        <img src={item.imageUrl} alt={item.title} className={styles.mediaThumb} />
      ) : (
        <div className={`${styles.mediaThumb} ${styles.coverEmpty}`}>{kind}</div>
      )}
      <div className={styles.mediaText}>
        <p className={styles.mediaTitle}>{item.title}</p>
        <p className={`${styles.mediaStatus} ${statusClass(item.status)}`}>
          {STATUS_LABEL[item.status] ?? item.status}
        </p>
      </div>
    </div>
  );
}

export default async function Home() {
  const data = await client.fetch(`{
    "profile": *[_id == "profile"][0] {
      name,
      bio,
      "avatarUrl": avatar.asset->url,
      "bannerUrl": banner.asset->url,
      "winterBannerUrl": winterBanner.asset->url
    },
    "fortuneSlip": *[_type == "fortuneSlip"][0]{
      fortuneSlips
    },
    "featuredProjects": *[_id == "profile"][0].featuredProjects[]-> {
      title,
      description,
      projectLink,
      "slug": slug.current,
      "imageUrl": images[0].asset->url
    },
    
    "gamesData": *[_type == "game" && defined(gamesList)][0] {
      "gamesList": (
        gamesList[] {
          title,
          status,
          "imageUrl": coverImage.asset->url,
          "weight": select(
            status == "playing" => 1,
            status == "backlog" => 2,
            status == "completed" => 3,
            4
          )
        }
      ) | order(weight asc)[0..1]
    },

    "booksData": *[_type == "book" && defined(booksList)][0] {
      "booksList": (
        booksList[] {
          title,
          status,
          "imageUrl": coverImage.asset->url,
          "weight": select(
            status == "reading" => 1,
            status == "backlog" => 2,
            status == "completed" => 3,
            4
          )
        }
      ) | order(weight asc)[0..1]
    },
    
    "categories": *[_type == "category" && defined(slug.current)][0..3] {
      title,
      description,
      "slug": slug.current
    }
  }`, {}, { next: { revalidate: 60 } });

  const profile: ProfileData | null = data.profile;
  const fortuneSlip = data.fortuneSlip;
  const projects: DashboardProject[] = data.featuredProjects || [];
  
  const games: HomeMediaItem[] = data.gamesData?.gamesList || [];
  const books: HomeMediaItem[] = data.booksData?.booksList || [];
  const categories: DashboardCategory[] = data.categories || []; 
  
  const activeProject = projects[0];

  return (
    <div className="content-wrapper">
      <Navbar />

      {/* --- BACKGROUND BANNER --- */}
      <div className="banner-container">
        <SeasonalBanner
          src={profile?.bannerUrl || "/banner.png"}
          winterSrc={profile?.winterBannerUrl}
        />
        <div className="banner-fade-overlay"></div>
      </div>

      <main className="portfolio-main">
        
        {/* --- PROFILE HEADER --- */}
        <div className="profile-header">
          <div className="profile-title-row">
            <div className="avatar-container">
              <img 
                src={profile?.avatarUrl || "/profile.jpg"} 
                alt="My Avatar" 
                className="avatar-image" 
              /> 
            </div>
            <div className="flex items-center gap-3">
              <h1 className="profile-name">{profile?.name || "Sai"}</h1>
              <FortuneSlip
                slips={fortuneSlip?.fortuneSlips || []}
                inline
              />
            </div>
          </div>
          
          <div className="profile-bio-wrapper">
            <p className="profile-bio">
              {profile?.bio || "愛がなければ視えない。Without love, it cannot be seen."}
            </p>
          </div>
        </div>

        <div className={styles.sections}>
          {/* 今 Status: what I'm listening to, playing and reading */}
          <section>
            <SectionLabel kanji="今" text="Status" />
            <div className={styles.status}>
              <div className={styles.listening}>
                <p className={styles.miniLabel}>Listening</p>
                <SpotifyStatus />
              </div>
              <div className={styles.activity}>
                <div className={styles.group}>
                  <p className={styles.miniLabel}>Playing</p>
                  {games.length === 0 ? (
                    <p className={styles.empty}>Nothing at the moment.</p>
                  ) : (
                    games.map((game) => <MediaRow key={game.title} item={game} kind="GAME" />)
                  )}
                </div>
                <div className={styles.group}>
                  <p className={styles.miniLabel}>Reading</p>
                  {books.length === 0 ? (
                    <p className={styles.empty}>Nothing at the moment.</p>
                  ) : (
                    books.map((book) => <MediaRow key={book.title} item={book} kind="BOOK" />)
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* 作 Building: the featured project */}
          {activeProject && (
            <section>
              <SectionLabel kanji="作" text="Building" />
              <Link
                href={`/projects/${activeProject.slug}`}
                className={`${styles.project} ${activeProject.imageUrl ? '' : styles.projectNoImage}`}
              >
                {activeProject.imageUrl && <img src={activeProject.imageUrl} alt={activeProject.title} />}
                <div>
                  <p className={styles.miniLabel}>Active project</p>
                  <h4>
                    <span className={styles.projectTitle}>{activeProject.title}</span>{' '}
                    <span className={styles.titleArrow} aria-hidden>→</span>
                  </h4>
                  <p>{activeProject.description}</p>
                </div>
              </Link>
            </section>
          )}

          {/* 記 Writing: blog categories */}
          {categories.length > 0 && (
            <section>
              <SectionLabel kanji="記" text="Writing" />
              <ol className={styles.topics}>
                {categories.map((category, i) => (
                  <li key={category.slug}>
                    <Link href={`/blog?category=${category.slug}`}>
                      <span className={styles.topicNum}>{String(i + 1).padStart(2, '0')}</span>
                      <span className={styles.topicTitle}>{category.title}</span>
                      <span className={styles.topicBlurb}>
                        {category.description || `Notes on ${category.title}.`}
                      </span>
                      <span className={styles.topicArrow} aria-hidden>→</span>
                    </Link>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}