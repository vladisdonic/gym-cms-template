/**
 * Filtre riadkov karty „Čaká na teba“ (čisté funkcie → unit test). Deň je v Bratislave;
 * `validTo` je pole „len deň“ (Payload ho ukladá ako poludnie UTC), preto hranice dňa v UTC.
 */
import type { Where } from 'payload'

import { addDays, zonedDay } from '../../lib/schedule'

/** O toľko dní dopredu hľadáme končiaci rozvrh. */
export const SCHEDULE_ENDING_DAYS = 14

/** Termíny, ktoré sa ešte konajú (bez `validTo` alebo `validTo` dnes či neskôr), bez trénera. */
export const slotsWithoutTrainer = (now: Date): Where => ({
  and: [
    { trainer: { exists: false } },
    {
      or: [
        { validTo: { exists: false } },
        { validTo: { greater_than_equal: `${zonedDay(now)}T00:00:00.000Z` } },
      ],
    },
  ],
})

/** Termíny, ktorých platnosť končí dnes alebo v nasledujúcich `SCHEDULE_ENDING_DAYS` dňoch. */
export const slotsEndingSoon = (now: Date): Where => {
  const today = zonedDay(now)
  return {
    and: [
      { validTo: { greater_than_equal: `${today}T00:00:00.000Z` } },
      { validTo: { less_than_equal: `${addDays(today, SCHEDULE_ENDING_DAYS)}T23:59:59.999Z` } },
    ],
  }
}

/** Fotky bez popisky (`alt` je povinné, preto sa pozerá na `caption`). */
export const imagesWithoutCaption: Where = {
  and: [
    { mimeType: { like: 'image/' } },
    { or: [{ caption: { exists: false } }, { caption: { equals: '' } }] },
  ],
}
