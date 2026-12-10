'use client';

import { useId, useState, type ReactNode } from 'react';
import label from '@/components/SectionLabel.module.css';
import styles from './blog.module.css';

// Open by default; clicking the heading folds the content away. Folded
// content is `inert`, so its links also leave the keyboard tab order.
function Fold({ open, id, children }: { open: boolean; id: string; children: ReactNode }) {
  return (
    <div id={id} className={`${styles.fold} ${open ? styles.foldOpen : ''}`} inert={!open}>
      <div className={styles.foldInner}>{children}</div>
    </div>
  );
}

function Chevron({ open }: { open: boolean }) {
  return <span className={`${styles.chevron} ${open ? styles.chevronOpen : ''}`} aria-hidden>▾</span>;
}

// A kanji section heading (same look as SectionLabel) that toggles its section.
export function CollapsibleSection({ kanji, text, children }: { kanji: string; text: string; children: ReactNode }) {
  const [open, setOpen] = useState(true);
  const id = useId();
  return (
    <section>
      <button
        type="button"
        className={`${label.sectionLabel} ${styles.toggle}`}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
      >
        <span className={label.kanji} lang="ja">{kanji}</span>
        <span className={label.sectionText}>{text}</span>
        <Chevron open={open} />
        <span className={label.rule} />
      </button>
      <Fold open={open} id={id}>{children}</Fold>
    </section>
  );
}

// One archive month: the month name toggles that month's posts.
export function CollapsibleMonth({ month, count, children }: { month: string; count: number; children: ReactNode }) {
  const [open, setOpen] = useState(true);
  const id = useId();
  return (
    <div className={styles.monthBlock}>
      <button
        type="button"
        className={`${styles.monthName} ${styles.toggle}`}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
      >
        <span className={styles.monthLine}>
          {month} <Chevron open={open} />
        </span>
        <span className={styles.monthCount}>
          {count} {count === 1 ? 'post' : 'posts'}
        </span>
      </button>
      <div className={styles.monthRows}>
        <Fold open={open} id={id}>{children}</Fold>
      </div>
    </div>
  );
}
