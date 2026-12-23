'use client';

import { useSyncExternalStore } from 'react';
import { resolveSeason, seasonForDate, seasonPeriod, type Season } from './season';

// Under `next dev` only, ?season=winter or ?season=spring previews a look out
// of season. Read once, so it lasts across page changes until a reload.
let preview: Season | null | undefined;

function previewSeason(): Season | null {
  if (process.env.NODE_ENV === 'production') return null;
  if (preview === undefined) {
    const value = new URLSearchParams(window.location.search).get('season');
    preview = value === 'winter' || value === 'spring' ? value : null;
  }
  return preview;
}

// The visitor's own pick, remembered in their browser. It only holds until the
// calendar next changes season, so the dates take over again from there.
const STORAGE_KEY = 'site:season-choice';
type Choice = { season: Season; period: number };
let choice: Choice | null | undefined; // undefined: not read from storage yet

function chosenSeason(): Season | null {
  if (choice === undefined) {
    try {
      const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? 'null');
      choice = saved?.season === 'winter' || saved?.season === 'spring' ? saved : null;
    } catch {
      choice = null;
    }
  }
  return choice && choice.period === seasonPeriod(new Date()) ? choice.season : null;
}

const listeners = new Set<() => void>();

export function chooseSeason(season: Season) {
  const now = new Date();
  // Picking what the calendar already says just goes back to following it.
  choice = season === seasonForDate(now) ? null : { season, period: seasonPeriod(now) };
  preview = null;
  try {
    if (choice) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(choice));
    else window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // storage may be unavailable — the pick still applies until a reload
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  // Keeps other open tabs in step.
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) return;
    choice = undefined;
    listener();
  };
  listeners.add(listener);
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

const getSnapshot = (): Season =>
  resolveSeason({ visitor: previewSeason() ?? chosenSeason(), date: new Date() });
const getServerSnapshot = () => null;

// The current season, or null during server rendering and the first paint.
// Decided in the browser so a cached page can't serve last season's look.
export function useSeason(): Season | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
