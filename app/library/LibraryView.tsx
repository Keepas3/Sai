'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import Navbar from '@/components/Navbar';
import TetrisModal from '@/components/TetrisModal';
import { useSearchParam } from '@/components/useSearchParam';
import type { Item, Kind } from './types';
import styles from './library.module.css';

type Group = 'now' | 'done' | 'pile';
type Entry = readonly [Item, number];
const GROUPS: Group[] = ['now', 'done', 'pile'];
const groupOf = (s: Item['status']): Group =>
  s === 'playing' || s === 'reading' ? 'now' : s === 'completed' ? 'done' : 'pile';
const KANJI: Record<Group, string> = { now: '今', done: '済', pile: '積' };
function statusText(g: Group, kind: Kind) {
  if (g === 'now') return kind === 'games' ? 'Playing' : 'Reading';
  return g === 'done' ? 'Finished' : 'Backlog';
}

const vars = (v: Record<string, string | number>) => v as CSSProperties;

function Stars({ n }: { n: number | null }) {
  if (n === null) return null;
  return (
    <span className={styles.stars} aria-label={`${n} out of 5`}>
      {'★'.repeat(n)}<span className={styles.starsOff}>{'★'.repeat(5 - n)}</span>
    </span>
  );
}

function CoverImg({ item, className }: { item: Item; className: string }) {
  return item.cover
    ? <img src={item.cover} alt="" className={className} />
    : <span className={`${className} ${styles.noCover}`}>{item.title}</span>;
}

/* The details of the chosen item, as a library card. */
function LibraryCard({ item, kind, number, total, onClose }: {
  item: Item; kind: Kind; number: number; total: number; onClose: () => void;
}) {
  const g = groupOf(item.status);
  return (
    <div className={styles.card} role="region" aria-label={`${item.title} details`}>
      <CoverImg item={item} className={styles.cardCover} />
      <div className={styles.cardBody}>
        <div className={styles.cardHead}>
          {/* Catalogue number: where this one sits among all the games / books. */}
          <span>No. {String(number).padStart(2, '0')} / {String(total).padStart(2, '0')}</span>
          <button type="button" className={styles.cardClose} onClick={onClose} aria-label="Close card">×</button>
        </div>
        <dl className={styles.cardFields}>
          <div><dt>Title</dt><dd className={styles.cardTitle}>{item.title}</dd></div>
          {item.creator && <div><dt>{kind === 'games' ? 'Developer' : 'Author'}</dt><dd>{item.creator}</dd></div>}
          <div><dt>Status</dt><dd><span lang="ja" className={styles.cardKanji}>{KANJI[g]}</span> {statusText(g, kind)}</dd></div>
          {item.stars !== null && <div><dt>Rating</dt><dd><Stars n={item.stars} /></dd></div>}
        </dl>
        <p className={`${styles.cardNotes} ${item.review ? '' : styles.cardEmpty}`}>{item.review || 'No notes yet.'}</p>
      </div>
    </div>
  );
}

/* A book standing spine-out; colour from its cover. Longer titles get a
   thicker book so the whole title fits, wrapping onto extra lines. */
function Spine({ item, kind, active, onClick }: { item: Item; kind: Kind; active: boolean; onClick: () => void }) {
  const g = groupOf(item.status);
  const len = [...item.title].length;
  const w = len > 30 ? 94 : len > 16 ? 78 : 64;
  const h = 255 + (item.seed % 35);
  return (
    <button
      type="button"
      className={`${styles.spine} ${active ? styles.spineActive : ''}`}
      style={vars({ '--spine': item.color, '--ink': item.ink, '--h': `${h}px`, '--w': `${w}px` })}
      aria-pressed={active}
      aria-label={`${item.title}, ${statusText(g, kind)}`}
      onClick={onClick}
    >
      {g !== 'pile' && <span className={`${styles.ribbon} ${styles[`ribbon_${g}`]}`} aria-hidden />}
      <span className={styles.spineBand} lang="ja" aria-hidden>読</span>
      <span className={styles.spineTitle} aria-hidden>{item.title}</span>
      {item.creator && <span className={styles.spineCreator} aria-hidden>{item.creator}</span>}
      {/* Pops up on hover / keyboard focus so the title can be read the right way up. */}
      <span className={styles.spineLabel} aria-hidden>
        <span className={styles.spineLabelTitle}>{item.title}</span>
        {item.creator && <span className={styles.spineLabelCreator}>{item.creator}</span>}
      </span>
    </button>
  );
}

/* A cover standing face-out. */
function Face({ item, kind, active, onClick, small = false }: {
  item: Item; kind: Kind; active: boolean; onClick: () => void; small?: boolean;
}) {
  return (
    <button
      type="button"
      className={`${styles.face} ${small ? styles.faceSmall : ''} ${active ? styles.faceActive : ''}`}
      style={vars({ '--ar': item.ar, '--tilt': `${(item.seed % 5) - 2}deg` })}
      aria-pressed={active}
      aria-label={`${item.title}, ${statusText(groupOf(item.status), kind)}`}
      onClick={onClick}
    >
      <CoverImg item={item} className={styles.faceCover} />
    </button>
  );
}

/* The backlog lies in piles of up to PILE_MAX books; the first carries the
   積読 sticky note (tsundoku: books bought and piled up unread). */
const PILE_MAX = 5;
function chunk<T>(list: T[], size: number) {
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}

function Pile({ entries, sel, toggle, note }: {
  entries: Entry[]; sel: number | null; toggle: (i: number) => void; note: boolean;
}) {
  return (
    <span className={styles.pile}>
      {note && <span className={styles.pileNote} lang="ja" title="Tsundoku: books piled up, not read yet">積読</span>}
      {entries.map(([it, i]) => (
        <button
          key={it.title}
          type="button"
          className={`${styles.lying} ${sel === i ? styles.lyingActive : ''}`}
          style={vars({ '--spine': it.color, '--ink': it.ink, '--w': `${190 + (it.seed % 50)}px`, '--x': `${(it.seed % 13) - 6}px`, '--r': `${((it.seed % 5) - 2) * 0.5}deg` })}
          aria-pressed={sel === i}
          aria-label={`${it.title}, Backlog`}
          onClick={() => toggle(i)}
        >
          <span className={styles.lyingTitle}>{it.title}</span>
        </button>
      ))}
    </span>
  );
}

/* One shelf's contents. When they wrap onto more than one row, every row but
   the last gets a plank of its own (the last stands on the labelled plank
   below), so overflow becomes another shelf underneath. Rows are found by
   measuring where the items' bottoms fall. */
function TierItems({ spines, children }: { spines: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [planks, setPlanks] = useState<number[]>([]);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const items = [...el.children].filter((c): c is HTMLElement => c instanceof HTMLElement && !c.dataset.plank);
    const measure = () => {
      const bottoms: number[] = [];
      for (const c of items) {
        const b = c.offsetTop + c.offsetHeight;
        if (!bottoms.some((x) => Math.abs(x - b) < 4)) bottoms.push(b);
      }
      bottoms.sort((a, b) => a - b);
      const next = bottoms.slice(0, -1);
      setPlanks((prev) => (prev.length === next.length && prev.every((x, i) => x === next[i]) ? prev : next));
    };
    // ResizeObserver reports once on observe, then whenever sizes change.
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    items.forEach((c) => ro.observe(c));
    return () => ro.disconnect();
  });
  return (
    <div ref={ref} className={`${styles.tierItems} ${spines ? styles.tierSpines : ''}`}>
      {planks.map((top) => <span key={top} data-plank="1" className={styles.rowPlank} style={{ top }} aria-hidden />)}
      {children}
    </div>
  );
}

type ShelfStyle = 'cabinet' | 'bookCabinet';

function Shelf({ items, kind, shelf }: { items: Item[]; kind: Kind; shelf: ShelfStyle }) {
  const [sel, setSel] = useState<number | null>(null);
  const toggle = (i: number) => setSel((s) => (s === i ? null : i));
  const chosen = sel === null ? null : items[sel];
  const card: ReactNode = chosen && <LibraryCard key={sel} item={chosen} kind={kind} number={sel! + 1} total={items.length} onClose={() => setSel(null)} />;

  if (items.length === 0) return <p className={styles.empty}>Nothing on this shelf yet.</p>;
  const idx: Entry[] = items.map((it, i) => [it, i] as const);
  const inGroup = (g: Group) => idx.filter(([it]) => groupOf(it.status) === g);

  /* Status cabinet: a shelf each for Now / Finished / Backlog, labelled with
     a brass label holder. In the book cabinet, finished books are filed
     spine-out and the backlog lies in a pile. */
  const spines = (g: Group) => shelf === 'bookCabinet' && g === 'done';
  const contents = (g: Group, list: Entry[]) => {
    if (spines(g)) return list.map(([it, i]) => <Spine key={it.title} item={it} kind={kind} active={sel === i} onClick={() => toggle(i)} />);
    if (shelf === 'bookCabinet' && g === 'pile') {
      return chunk(list, PILE_MAX).map((part, n) => <Pile key={n} entries={part} sel={sel} toggle={toggle} note={n === 0} />);
    }
    return list.map(([it, i]) => <Face key={it.title} item={it} kind={kind} active={sel === i} onClick={() => toggle(i)} small />);
  };
  return (
    <div className={`${styles.cabinet} ${shelf === 'bookCabinet' ? styles.cabinetBooks : ''}`}>
      {GROUPS.map((g) => {
        const list = inGroup(g);
        return (
          <div key={g} className={styles.tier}>
            {list.length
              ? <TierItems spines={spines(g)}>{contents(g, list)}</TierItems>
              : <div className={`${styles.tierItems} ${styles.tierItemsEmpty}`}><span className={styles.tierEmpty}>empty shelf</span></div>}
            <div className={styles.plank}>
              <span className={styles.holder}>
                <span lang="ja" className={styles.holderKanji}>{KANJI[g]}</span>
                {statusText(g, kind)}
                <span className={styles.holderCount}>{list.length}</span>
              </span>
            </div>
            {chosen && groupOf(chosen.status) === g && <div className={styles.tierCard}>{card}</div>}
          </div>
        );
      })}
    </div>
  );
}

/* The Games / Books switch (with its hidden Tetris button and ?code= join
   links) above a status cabinet for whichever is chosen. */
export default function LibraryView({ games, books }: { games: Item[]; books: Item[] }) {
  const [tab, setTab] = useState<Kind>('games');
  // A shared join link (?code=) opens the game on arrival; once closed it
  // stays closed. Worked out from state rather than set from an effect.
  const joinCode = useSearchParam('code');
  const [opened, setOpened] = useState(false);
  const [joinClosed, setJoinClosed] = useState(false);
  const isTetrisOpen = opened || (!!joinCode && !joinClosed);
  const closeTetris = () => { setOpened(false); setJoinClosed(true); };

  const shelf: ShelfStyle = tab === 'games' ? 'cabinet' : 'bookCabinet';
  // 遊 (play) for games, 読 (read) for books.
  const tabs: { id: Kind; label: string; kanji: string }[] = [
    { id: 'games', label: 'Games', kanji: '遊' },
    { id: 'books', label: 'Books', kanji: '読' },
  ];

  return (
    // The modal sits outside content-wrapper, as on the live page, so it can
    // cover the whole screen.
    <>
      <div className="content-wrapper">
        <Navbar />
        <main className="page-container">
          <header className={styles.header}>
            <span className={styles.headerKanji} lang="ja">棚</span>
            <h1 className={styles.headerTitle}>Library</h1>
            <p className={styles.headerSub}>{games.length} games · {books.length} books</p>
          </header>
          <div className={styles.tabsWrap}>
            <div className={styles.tabs} role="tablist" aria-label="Library">
              <button type="button" className={styles.egg} onClick={() => setOpened(true)} title="Play Raining Blocks">
                <img src="/tet0o.png" alt="T Easter Egg" className={styles.eggImg} />
              </button>
              {tabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.id}
                  className={`${styles.tab} ${tab === t.id ? styles.tabActive : ''}`}
                  onClick={() => setTab(t.id)}
                >
                  <span className={styles.tabKanji} lang="ja" aria-hidden>{t.kanji}</span>
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <Shelf key={tab} items={tab === 'games' ? games : books} kind={tab} shelf={shelf} />
        </main>
      </div>

      <TetrisModal isOpen={isTetrisOpen} onClose={closeTetris} initialCode={joinCode} />
    </>
  );
}
