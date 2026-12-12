import Navbar from "@/components/Navbar";
import { client } from '@/sanity/lib/client';
import { ProjectsView } from './ProjectsView';
import type { Project } from './types';
import styles from './projects.module.css';

interface RawProject {
  title: string;
  description?: string;
  category?: string;
  slug: string;
  imageUrl?: string;
  photos?: number;
  projectLink?: string;
  text?: string;
}

// The sliding gallery needs a real image per panel — this inline SVG covers
// projects with no photo uploaded yet.
const PLACEHOLDER_IMAGE =
  'data:image/svg+xml;utf8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1200">' +
    '<rect width="100%" height="100%" fill="#141018"/>' +
    '<text x="50%" y="50%" fill="rgba(255,255,255,0.25)" font-family="monospace" font-size="28" text-anchor="middle" dominant-baseline="middle">No Preview</text>' +
    '</svg>'
  );

// The first non-empty paragraph of the write-up, trimmed to a short quote.
function excerptOf(text?: string) {
  const first = text?.split(/\n+/).map((t) => t.trim()).find(Boolean);
  if (!first) return undefined;
  if (first.length <= 200) return first;
  return first.slice(0, 200).replace(/\s+\S*$/, '') + '…';
}

export default async function WorkPage() {
  const data: RawProject[] | null = await client.fetch(`
    *[_type == "projectEntry"] | order(order asc, _createdAt asc) {
      title,
      description,
      category,
      "slug": slug.current,
      "imageUrl": images[0].asset->url,
      "photos": count(images),
      projectLink,
      "text": pt::text(body)
    }
  `, {}, { next: { revalidate: 60 } });

  const projects: Project[] = (data || []).map((r) => ({
    title: r.title,
    description: r.description,
    category: r.category,
    slug: r.slug,
    image: r.imageUrl ?? PLACEHOLDER_IMAGE,
    photos: r.photos ?? 0,
    link: r.projectLink,
    excerpt: excerptOf(r.text),
  }));

  return (
    <div className="content-wrapper">
      <Navbar />

      <main className="page-container">
        <header className={styles.header}>
          <span className={styles.headerKanji} lang="ja">作</span>
          <h1 className={styles.headerTitle}>Work &amp; Projects</h1>
          <p className={styles.headerSub}>{projects.length} {projects.length === 1 ? 'project' : 'projects'}</p>
        </header>

        {projects.length === 0
          ? <p className={styles.empty}>No projects published yet. Add some in Sanity Studio!</p>
          : <ProjectsView projects={projects} />}
      </main>
    </div>
  );
}
