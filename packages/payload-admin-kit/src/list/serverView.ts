import { cookies } from 'next/headers'

import { parseView, viewCookie } from './model'
import type { ListView } from './types'

/**
 * Zobrazenie, v ktorom server zoznam vykreslí: voľba z cookie (`useListView`), inak predvolené.
 * Galéria (zoznamy R4) aj mriežka médií podľa neho načítajú svoje dáta len v galérii.
 */
export const serverListView = async (slug: string, fallback: ListView): Promise<ListView> =>
  parseView((await cookies()).get(viewCookie(slug))?.value) ?? fallback
