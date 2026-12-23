'use client';

import { chooseSeason, useSeason } from './useSeason';

// The navbar button that swaps snow and petals. Like a light/dark switch, it
// shows what you'd get by pressing it: 桜 while it snows, 雪 while petals fall.
export default function SeasonToggle() {
  const season = useSeason();
  const next = season === 'winter' ? 'spring' : 'winter';
  const label = next === 'spring' ? 'Switch to falling petals' : 'Switch to snow';

  return (
    <button
      type="button"
      className="season-toggle"
      onClick={() => chooseSeason(next)}
      aria-label={label}
      title={label}
      // Holds its place, unseen, until the season is known.
      style={season ? undefined : { visibility: 'hidden' }}
    >
      {next === 'spring' ? '桜' : '雪'}
    </button>
  );
}
