import type { FirstTraining } from '@/payload-types'

/** Texty z `first-training`, ktoré potrebuje klientsky `Booking` (bez fotky a SEO). */
export type BookingTexts = Pick<
  FirstTraining,
  'stepWho' | 'stepWhen' | 'stepDone' | 'hint' | 'emptyText' | 'doneTitle' | 'ticket' | 'buttons'
> & {
  who: NonNullable<FirstTraining['who']>
  bring: NonNullable<FirstTraining['bring']>
}

export const bookingTexts = (page: FirstTraining): BookingTexts => ({
  stepWho: page.stepWho,
  stepWhen: page.stepWhen,
  stepDone: page.stepDone,
  who: page.who ?? [],
  hint: page.hint,
  emptyText: page.emptyText,
  doneTitle: page.doneTitle,
  ticket: page.ticket,
  bring: page.bring ?? [],
  buttons: page.buttons,
})
