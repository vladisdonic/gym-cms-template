/**
 * Práca s formulárom Payloadu v admine (A5): nájde pole podľa cesty, otvorí záložky a zbalené
 * skupiny/riadky, zroluje a zafokusuje ho. Triedy a `id` sú interné prvky Payloadu 3.93
 * (`generateFieldID`, `.tabs-field`, `.collapsible`, Lexical `data-field-path`).
 */
import { prefersReducedMotion } from '../shared/browser'
import { fieldIdOf, pathFromFieldId, type TabStep } from './model'
import { isFieldPath } from './protocol'

/** Iframe živého náhľadu (okno Payloadu `LivePreviewWindow` → `IframeLoader`). */
export const previewIframe = (): HTMLIFrameElement | null =>
  document.querySelector<HTMLIFrameElement>('.live-preview-window iframe')

/** Drawre a dialógy upravujú iné dokumenty, pole v nich sa nehľadá ani nehlási. */
const OUTSIDE = '.drawer, dialog, [role="dialog"]'

const FOCUSABLE =
  'input:not([type="hidden"]):not([disabled]), textarea:not([disabled]), select:not([disabled]), [contenteditable="true"]'

const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))

/** Čaká (po snímkach), kým `find` niečo nevráti; po `timeout` ms `null`. */
const waitFor = async <T>(find: () => T | null, timeout = 800): Promise<T | null> => {
  const end = performance.now() + timeout
  for (;;) {
    const found = find()
    if (found || performance.now() > end) return found
    await frame()
  }
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** Prvok poľa vo formulári upravovaného dokumentu (nie v drawri). */
export const locateField = (path: string): HTMLElement | null => {
  if (!isFieldPath(path)) return null
  const byId = document.getElementById(fieldIdOf(path))
  if (byId && !byId.closest(OUTSIDE)) return byId
  const matches = document.querySelectorAll<HTMLElement>(`[data-field-path="${CSS.escape(path)}"]`)
  return Array.from(matches).find((el) => !el.closest(OUTSIDE)) ?? null
}

const tabButtons = (tabs: Element) =>
  Array.from(
    tabs.querySelectorAll<HTMLButtonElement>(
      ':scope > .tabs-field__tabs-wrap > .tabs-field__tabs > .tabs-field__tab-button',
    ),
  )

const sameTabs = (buttons: HTMLButtonElement[], labels: string[]) =>
  buttons.length === labels.length &&
  buttons.every((button, i) => (button.textContent ?? '').trim().startsWith(labels[i]))

/** Otvorí záložky na ceste k poľu (zvonka dnu); každú hľadá v obsahu predchádzajúcej. */
const openTabs = async (steps: TabStep[]) => {
  let scope: ParentNode = document.querySelector('.collection-edit') ?? document
  for (const step of steps) {
    const tabs = Array.from(scope.querySelectorAll('.tabs-field')).find(
      (el) => !el.closest(OUTSIDE) && sameTabs(tabButtons(el), step.labels),
    )
    if (!tabs) return
    const button = tabButtons(tabs)[step.index]
    if (!button) return
    if (!button.classList.contains('tabs-field__tab-button--active')) {
      button.click()
      await waitFor(() => (button.classList.contains('tabs-field__tab-button--active') ? 1 : null))
      await frame()
    }
    scope = tabs.querySelector(':scope > .tabs-field__content-wrap') ?? tabs
  }
}

/** Rozbalí zbalené skupiny (`collapsible`) a riadky `array`/`blocks` okolo poľa. */
const expandAround = async (el: HTMLElement): Promise<boolean> => {
  let expanded = false
  for (let i = 0; i < 12; i++) {
    const collapsed = el.closest('.collapsible--collapsed')
    const toggle = collapsed?.querySelector<HTMLButtonElement>('.collapsible__toggle')
    if (!collapsed || !toggle) break
    toggle.click()
    expanded = true
    await waitFor(() => (collapsed.classList.contains('collapsible--collapsed') ? null : 1), 400)
  }
  return expanded
}

/**
 * Zbalený riadok `array`/`blocks` Payload nevykreslí vôbec (R5: blok = náhľad, formulár po
 * kliknutí) → pole v ňom sa nedá nájsť. Rozbalí riadky na ceste (`layout.0.title` →
 * `#layout-row-0`, id podľa Payloadu 3.93: cesta s pomlčkami + `-row-` + index).
 */
const expandRows = async (path: string): Promise<boolean> => {
  const parts = path.split('.')
  let expanded = false
  for (let i = 1; i < parts.length; i++) {
    if (!/^\d+$/.test(parts[i])) continue
    const row = document.getElementById(`${parts.slice(0, i).join('-')}-row-${parts[i]}`)
    if (!row || row.closest(OUTSIDE)) continue
    const collapsed = row.querySelector(':scope > .collapsible--collapsed')
    const toggle = collapsed?.querySelector<HTMLButtonElement>(':scope > * > .collapsible__toggle')
    if (!collapsed || !toggle) continue
    toggle.click()
    expanded = true
    await waitFor(() => (collapsed.classList.contains('collapsible--collapsed') ? null : 1), 400)
  }
  return expanded
}

/**
 * Udalosť pred otvorením poľa (`detail.path`): kto pole skrýva (záložka panela dokumentu),
 * ho synchrónne ukáže.
 */
export const REVEAL_EVENT = 'kit:reveal-field'
export type RevealDetail = { path: string }

/** Trieda poľa otvoreného z náhľadu (popisok v akcente, krátke zvýraznenie). */
export const TARGET_CLASS = 'kit-ff-target'

/**
 * Otvorí, zroluje a zafokusuje pole. `tabs` = záložky z configu (`findField`); pole, ktoré
 * vo formulári nie je (podmienka, oprávnenie), vráti `false`.
 */
export const revealField = async (path: string, tabs: TabStep[]): Promise<boolean> => {
  // Panel dokumentu (balík 4) prepne záložku s poľom skôr, než sa pole hľadá v DOM.
  window.dispatchEvent(new CustomEvent<RevealDetail>(REVEAL_EVENT, { detail: { path } }))
  let el = locateField(path)
  if (!el && tabs.length > 0) {
    await openTabs(tabs)
    el = await waitFor(() => locateField(path))
  }
  if (!el && (await expandRows(path))) el = await waitFor(() => locateField(path))
  let lazy = false
  if (!el) {
    // Payload vykreslí polia skupiny až keď je v obraze (RenderFields s IntersectionObserver):
    // posuň sa k najbližšiemu vykreslenému rodičovi (`seo` pre `seo.title`) a počkaj na pole.
    const parts = path.split('.')
    for (let i = parts.length - 1; i > 0 && !el; i--) {
      const parent = locateField(parts.slice(0, i).join('.'))
      if (!parent) continue
      parent.scrollIntoView({ block: 'start' })
      lazy = true
      el = await waitFor(() => locateField(path), 1500)
    }
  }
  if (!el) return false
  // Animácia rozbalenia (AnimateHeight) mení výšku; rolovať až po nej.
  if (await expandAround(el)) await sleep(prefersReducedMotion() ? 0 : 320)

  const wrapper = el.closest<HTMLElement>('.field-type') ?? el
  const focusable = el.matches(FOCUSABLE) ? el : wrapper.querySelector<HTMLElement>(FOCUSABLE)
  // Po lenivom vykreslení sa obsah ešte posúva → bez plynulého rolovania.
  wrapper.scrollIntoView({
    block: 'center',
    behavior: lazy || prefersReducedMotion() ? 'auto' : 'smooth',
  })
  focusable?.focus({ preventScroll: true })

  document.querySelectorAll(`.${TARGET_CLASS}`).forEach((other) => {
    if (other !== wrapper) other.classList.remove(TARGET_CLASS)
  })
  // Trieda znova (editor klikol na ten istý text): prechod zvýraznenia sa zopakuje.
  wrapper.classList.remove(TARGET_CLASS)
  void wrapper.offsetWidth
  wrapper.classList.add(TARGET_CLASS)
  const clear = (event: FocusEvent) => {
    if (event.relatedTarget instanceof Node && wrapper.contains(event.relatedTarget)) return
    wrapper.classList.remove(TARGET_CLASS)
    wrapper.removeEventListener('focusout', clear)
  }
  wrapper.addEventListener('focusout', clear)
  return true
}

/** Cesta poľa, v ktorom je fokus (pre zvýraznenie textu v náhľade); mimo formulára `null`. */
export const pathOfFocused = (target: EventTarget | null): string | null => {
  if (!(target instanceof Element) || target.closest(OUTSIDE)) return null
  if (!target.closest('.collection-edit')) return null
  const lexical = target.closest('[data-field-path]')?.getAttribute('data-field-path')
  if (isFieldPath(lexical)) return lexical
  return pathFromFieldId(target.closest('[id^="field-"]')?.id)
}
