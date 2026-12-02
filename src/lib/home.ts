/** Výpočty pre homepage. */
import { HOME } from './copy'
import { formatTrainingsCount, getActiveSlots, type Slot, weekTotals } from './schedule'

/**
 * „28 tréningov týždenne“ v kapitole 01 — počet slotov rozvrhu platného v daný deň.
 * Prázdny rozvrh → null (údaj sa nezobrazí).
 */
export const weeklyTrainingsLabel = (
  slots: readonly Slot[],
  date: Date | string = new Date(),
): string | null => {
  const { total } = weekTotals(getActiveSlots(slots, date))
  return total > 0 ? `${formatTrainingsCount(total)} ${HOME.weekly}` : null
}
