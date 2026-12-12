import { client } from '@/sanity/lib/client';
import { notFound } from 'next/navigation';
import Navbar from "@/components/Navbar";
import BlogLinkButton from '@/components/BlogLinkButton';
import { PortableText, type PortableTextComponents } from '@portabletext/react';
import Link from 'next/link';
import imageUrlBuilder, { type SanityImageSource } from '@sanity/image-url';
import ProjectGallery from './ProjectGallery';
import styles from './project.module.css';

// A single project, styled as the projects page: its number (No. 02 / 03), the
// title and blurb, the photos in the sliding gallery, the write-up beside a
// pink notebook-margin line, then 終 ("end") and links to the neighbouring
// projects.

const builder = imageUrlBuilder(client);

interface ProjectPageProps {
  params: Promise<{
    slug: string;
  }>;
}

interface Neighbor {
  title: string;
  slug: string;
}

async function getFullProject(slug: string) {
  const query = `
    *[_type == "projectEntry" && slug.current == $slug][0] {
      title,
      description,
      category,
      projectLink,
      body,
      images
    }
  `;
  return await client.fetch(query, { slug }, { next: { revalidate: 60 } });
}

// Same order as the projects page, to number the project and find its neighbours.
async function getAllProjects(): Promise<Neighbor[]> {
  const data = await client.fetch(
    `*[_type == "projectEntry"] | order(order asc, _createdAt asc) { title, "slug": slug.current }`,
    {},
    { next: { revalidate: 60 } },
  );
  return data || [];
}

const pad = (n: number) => String(n).padStart(2, '0');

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

export default async function ProjectPage({ params }: ProjectPageProps) {
  const { slug } = await params;
  const [project, all] = await Promise.all([getFullProject(slug), getAllProjects()]);

  if (!project) {
    notFound();
  }

  const images: string[] = (project.images || []).map((image: SanityImageSource) => builder.image(image).url());
  const index = all.findIndex((p) => p.slug === slug);
  const prev = index > 0 ? all[index - 1] : undefined;
  const next = index >= 0 && index < all.length - 1 ? all[index + 1] : undefined;

  return (
    <div className="content-wrapper">
      <Navbar />

      <main className="page-container">
        <article className={styles.project}>
          <Link href="/projects" className={styles.back}>
            <span aria-hidden>←</span> All projects
          </Link>

          <header className={styles.head}>
            <p className={styles.metaLine}>
              {index >= 0 && <>No. {pad(index + 1)} / {pad(all.length)}</>}
              {project.category && <>{index >= 0 && ' · '}<span className={styles.category}>{project.category}</span></>}
            </p>
            <h1 className={styles.title}>{project.title}</h1>
            {project.description && <p className={styles.lede}>{project.description}</p>}
            {(project.projectLink || images.length > 0) && (
              <div className={styles.actions}>
                {project.projectLink && (
                  <a href={project.projectLink} target="_blank" rel="noreferrer noopener" className={styles.btnPrimary}>
                    Visit project ↗
                  </a>
                )}
                {images.length > 0 && (
                  <span className={styles.chip}>{images.length} {images.length === 1 ? 'photo' : 'photos'}</span>
                )}
              </div>
            )}
          </header>

          {images.length > 0 && (
            <div className={styles.gallery}>
              <ProjectGallery images={images} title={project.title} />
            </div>
          )}

          {project.body?.length ? (
            <div className={styles.paper}>
              <div className={styles.body}>
                <PortableText value={project.body} components={text} />
              </div>
            </div>
          ) : (
            <p className={styles.emptyBody}>Nothing written here yet.</p>
          )}

          <div className={styles.end} aria-hidden>
            <span className={styles.endRule} />
            <span className={styles.endKanji} lang="ja">終</span>
            <span className={`${styles.endRule} ${styles.endRuleRight}`} />
          </div>

          {(prev || next) && (
            <nav className={styles.projectNav} aria-label="More projects">
              {prev ? (
                <Link href={`/projects/${prev.slug}`} className={styles.navLink}>
                  <span className={styles.navDir}>← Previous</span>
                  <span className={styles.navTitle}>{prev.title}</span>
                </Link>
              ) : <span />}
              {next ? (
                <Link href={`/projects/${next.slug}`} className={`${styles.navLink} ${styles.navNext}`}>
                  <span className={styles.navDir}>Next →</span>
                  <span className={styles.navTitle}>{next.title}</span>
                </Link>
              ) : <span />}
            </nav>
          )}
        </article>
      </main>
    </div>
  );
}
