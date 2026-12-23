'use client';

import { useState } from 'react';
import { useSeason } from './useSeason';

const FADE = 'transition-opacity duration-[600ms] ease-in-out motion-reduce:transition-none';

// The home banner. With a winter picture set in Sanity, the two crossfade as
// the season changes; without one, the everyday banner simply stays.
export default function SeasonalBanner({ src, winterSrc }: { src: string; winterSrc?: string | null }) {
  const season = useSeason();
  const [winterReady, setWinterReady] = useState(false); // downloaded, so safe to fade to
  const [winterFailed, setWinterFailed] = useState(false);
  const [everydaySeen, setEverydaySeen] = useState(false); // has had its turn on screen

  const hasWinter = !!winterSrc && !winterFailed;
  if (season === 'spring' && !everydaySeen) setEverydaySeen(true);

  const showWinter = hasWinter && season === 'winter' && winterReady;
  // Switching to winter, the everyday picture stays until the other has
  // downloaded. Arriving in winter, neither shows until the winter one has, so
  // the everyday one doesn't flash up first.
  const showEveryday = !hasWinter || season === 'spring' || (season === 'winter' && !winterReady && everydaySeen);

  return (
    <>
      <img
        src={src}
        alt="Profile Background Art"
        className={`banner-image ${FADE}`}
        style={showEveryday ? undefined : { opacity: 0 }}
      />
      {/* Fetched only once winter is wanted, then kept so it can fade out too. */}
      {hasWinter && (season === 'winter' || winterReady) && (
        <img
          src={winterSrc}
          alt=""
          className={`banner-image absolute inset-0 ${FADE}`}
          style={showWinter ? undefined : { opacity: 0 }}
          onLoad={() => setWinterReady(true)}
          onError={() => setWinterFailed(true)}
        />
      )}
    </>
  );
}
