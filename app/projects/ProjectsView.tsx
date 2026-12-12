'use client';

import { useState } from 'react';
import Link from 'next/link';
import AccordionGallery from '@/components/AccordionGallery';
import SectionLabel from '@/components/SectionLabel';
import type { Project } from './types';
import styles from './projects.module.css';

const pad = (n: number) => String(n).padStart(2, '0');
const photos = (n: number) => `${n} ${n === 1 ? 'photo' : 'photos'}`;

/* The sliding showcase with a caption underneath it (number, title, blurb,
   the first line of the write-up, actions, arrows), then a list of every
   project. The gallery, the caption, the arrows and the list all share one
   "open project". */
export function ProjectsView({ projects }: { projects: Project[] }) {
  const [active, setActive] = useState(0);
  const go = (d: number) => setActive((a) => (a + d + projects.length) % projects.length);

  return (
    <div>
      <AccordionGallery
        items={projects.map((pr) => ({ image: pr.image, label: pr.title, description: pr.description, link: `/projects/${pr.slug}`, alt: pr.title }))}
        activeIndex={active}
        onActiveChange={setActive}
        showLabels={false}
        renderPanel={(item, i) => <span className={styles.ovNum} aria-hidden>{pad(i + 1)}</span>}
        accentColor="#e5729f"
        overlayColor="#0a0708"
        height={480}
      />

      {/* Every project's caption sits in the same grid cell, so the area is as
          tall as the tallest one and nothing below it moves when the open
          project changes (which would otherwise make the list under a still
          cursor flicker between two rows). */}
      <div className={styles.slips}>
        {projects.map((pr, i) => (
          <div key={pr.slug} className={`${styles.slip} ${i === active ? styles.slipOn : ''}`} aria-hidden={i !== active}>
            <span className={styles.slipNum}>{pad(i + 1)}<small>/ {pad(projects.length)}</small></span>
            <div className={styles.slipBody}>
              <h2 className={styles.slipTitle}>{pr.title}</h2>
              {pr.description && <p className={styles.slipDesc}>{pr.description}</p>}
              {pr.excerpt && <blockquote className={styles.quote}>{pr.excerpt}</blockquote>}
              <div className={styles.chips}>
                {pr.category && <span className={styles.chip}>{pr.category}</span>}
                {pr.photos > 0 && <span className={styles.chip}>{photos(pr.photos)}</span>}
              </div>
            </div>
            <div className={styles.slipSide}>
              <div className={styles.actions}>
                <Link href={`/projects/${pr.slug}`} className={styles.btnPrimary}>Open project →</Link>
                {pr.link && <a href={pr.link} target="_blank" rel="noreferrer noopener" className={styles.btnGhost}>Visit ↗</a>}
              </div>
              {projects.length > 1 && (
                <div className={styles.arrows}>
                  <button type="button" onClick={() => go(-1)} aria-label="Previous project">←</button>
                  <button type="button" onClick={() => go(1)} aria-label="Next project">→</button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      <section className={styles.index}>
        <SectionLabel kanji="目" text="All projects" />
        <ol className={styles.rows}>
          {projects.map((pr, i) => (
            <li key={pr.slug}>
              <Link href={`/projects/${pr.slug}`} className={`${styles.row} ${i === active ? styles.rowOn : ''}`} onMouseEnter={() => setActive(i)}>
                <span className={styles.rowNum}>{pad(i + 1)}</span>
                <span className={styles.rowTitle}>{pr.title}</span>
                <span className={styles.rowDesc}>{pr.description}</span>
                <span className={styles.rowMeta}>{pr.category ? `${pr.category} · ` : ''}{photos(pr.photos)}</span>
                <span className={styles.rowArrow} aria-hidden>→</span>
              </Link>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
