'use client';

import { useState } from 'react';
import type { Playlist, Track } from './types';
import styles from './songs.module.css';

const ALLOW = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture';

function Embed({ src, height, title }: { src: string; height: number; title: string }) {
  return (
    <iframe src={src} title={title} allow={ALLOW} allowFullScreen loading="lazy"
      className={styles.embed} style={{ height }} />
  );
}

function Cover({ src, className }: { src?: string; className: string }) {
  return src ? <img src={src} alt="" className={className} /> : <span className={`${className} ${styles.coverEmpty}`} aria-hidden>♪</span>;
}

/* Podium: #2 · #1 · #3 on blocks of different heights; the chosen song's
   player opens underneath. The #1 cover glows softly behind the stage. */
export function PodiumStage({ tracks, rankKanji }: { tracks: Track[]; rankKanji: string[] }) {
  const [selected, setSelected] = useState(0);
  const order = [1, 0, 2].filter((i) => i < tracks.length);
  const chosen = tracks[selected];
  return (
    <div className={styles.podiumWrap}>
      {tracks[0]?.cover && <img src={tracks[0].cover} alt="" className={styles.glow} aria-hidden />}
      <div className={styles.podium}>
        {order.map((i) => {
          const t = tracks[i];
          return (
            <button
              key={t.rank}
              type="button"
              className={`${styles.step} ${styles[`step${t.rank}`]} ${styles[`metal${t.rank}`]} ${selected === i ? styles.stepActive : ''}`}
              aria-pressed={selected === i}
              onClick={() => setSelected(i)}
            >
              <Cover src={t.cover} className={styles.stepCover} />
              <span className={styles.stepTitle}>{t.title}</span>
              <span className={styles.stepArtist}>{t.artist}</span>
              <span className={styles.block}>
                <span className={styles.blockKanji} lang="ja">{rankKanji[i]}</span>
              </span>
            </button>
          );
        })}
      </div>
      {chosen && (
        <div className={styles.stagePlayer}>
          <Embed key={chosen.embedSrc} src={chosen.embedSrc} height={152} title={chosen.title} />
        </div>
      )}
    </div>
  );
}

/* Crate: a row of covers to flip through; the chosen one plays below. */
export function CratePicker({ playlists }: { playlists: Playlist[] }) {
  const [selected, setSelected] = useState<number | null>(null);
  const chosen = selected === null ? null : playlists[selected];
  return (
    <div>
      <div className={styles.crate}>
        {playlists.map((pl, i) => (
          <button
            key={pl.embedSrc}
            type="button"
            className={`${styles.crateItem} ${selected === i ? styles.crateActive : ''}`}
            aria-pressed={selected === i}
            onClick={() => setSelected(selected === i ? null : i)}
          >
            <Cover src={pl.cover} className={styles.crateCover} />
            <span className={styles.crateTitle}>{pl.title}</span>
            <span className={styles.kind}>{pl.kind}</span>
          </button>
        ))}
      </div>
      {chosen && (
        <div className={styles.cratePlayer}>
          <Embed key={chosen.embedSrc} src={chosen.embedSrc} height={chosen.height} title={chosen.title} />
        </div>
      )}
    </div>
  );
}
