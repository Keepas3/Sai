export type Kind = 'games' | 'books';

export interface Item {
  title: string;
  creator?: string;
  cover?: string;
  status: 'playing' | 'reading' | 'completed' | 'backlog';
  stars: number | null;
  review?: string;
  /** Cover's main colour, used for spines; ink is the readable text colour on it. */
  color: string;
  ink: string;
  /** Cover aspect ratio (width / height), clamped to a shelf-friendly range. */
  ar: number;
  /** Stable 0–999 number from the title, for heights and small tilts. */
  seed: number;
}
