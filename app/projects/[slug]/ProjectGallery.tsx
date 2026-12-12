'use client';

import AccordionGallery from '@/components/AccordionGallery';
import styles from './project.module.css';

/* The project's photos in the sliding gallery, each numbered like the panels
   on the projects page. */
export default function ProjectGallery({ images, title }: { images: string[]; title: string }) {
  return (
    <AccordionGallery
      items={images.map((image) => ({ image, alt: title }))}
      showLabels={false}
      renderPanel={images.length > 1
        ? (item, i) => <span className={styles.panelNum} aria-hidden>{String(i + 1).padStart(2, '0')}</span>
        : undefined}
      accentColor="#e5729f"
      overlayColor="#0a0708"
    />
  );
}
