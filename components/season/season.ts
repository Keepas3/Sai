// Which seasonal look the site is wearing, and how that gets decided. Nothing
// else should look at the date: ask resolveSeason (or useSeason on the client),
// so more ways of choosing can be added here without touching the visuals.

export type Season = 'spring' | 'winter';

// Inclusive [month, day] ranges, on the US Eastern calendar (the same one the
// fortune slip resets on). A range may wrap past New Year. Any date outside
// every range is spring, the site's everyday look.
const SEASON_WINDOWS: { season: Season; from: [number, number]; to: [number, number] }[] = [
  { season: 'winter', from: [12, 1], to: [1, 7] },
];

// The year and the month-and-day (as 1222 for December 22) in US Eastern time.
function easternDate(date: Date) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  }).formatToParts(date);
  const part = (type: 'year' | 'month' | 'day') => Number(parts.find((p) => p.type === type)?.value);
  return { year: part('year'), today: part('month') * 100 + part('day') };
}

export function seasonForDate(date: Date): Season {
  const { today } = easternDate(date);

  const match = SEASON_WINDOWS.find(({ from, to }) => {
    const start = from[0] * 100 + from[1];
    const end = to[0] * 100 + to[1];
    return start <= end ? today >= start && today <= end : today >= start || today <= end;
  });
  return match?.season ?? 'spring';
}

// Changes each time the calendar moves to another season: the date it last did,
// as yyyymmdd. Used to tell how long a visitor's pick should last.
export function seasonPeriod(date: Date): number {
  const { year, today } = easternDate(date);
  // The first day of each window, and the day after its last.
  const changes = SEASON_WINDOWS.flatMap(({ from, to }) => [from[0] * 100 + from[1], to[0] * 100 + to[1] + 1]);
  const passed = changes.filter((change) => change <= today);
  return passed.length ? year * 10000 + Math.max(...passed) : (year - 1) * 10000 + Math.max(...changes);
}

// The first one with an opinion wins: the visitor's own pick, then the site
// owner's setting, then the calendar. The navbar toggle supplies `visitor`;
// nothing supplies `site` yet (that would be a Sanity setting).
export function resolveSeason({
  visitor,
  site,
  date,
}: {
  visitor?: Season | null;
  site?: Season | null;
  date: Date;
}): Season {
  return visitor ?? site ?? seasonForDate(date);
}
