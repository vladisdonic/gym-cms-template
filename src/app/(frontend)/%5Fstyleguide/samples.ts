// Vzorky typografie pre /_styleguide a test tests/e2e/type-scale.spec.ts.
// `value` je očakávaná veľkosť stupňa škály (docs/type-scale.md) zapísaná nezávisle od type.css —
// test z nej vypočíta computed font-size pri danej šírke okna.

export interface TypeSample {
  id: string
  label: string
  /** Triedy prvku (vrátane .d). */
  className: string
  token: string
  /** Očakávaná veľkosť: px, clamp() alebo min(). */
  value: string
  /** Očakávaná veľkosť ≤760px; bez hodnoty platí `value`. */
  valueMobile?: string
  /** Očakávaný line-height ako násobok font-size. */
  lineHeight: number
  text: string
  tag?: 'h1' | 'h2' | 'h3' | 'p' | 'span'
  /** Rodič so špecifickou triedou (napr. `.rules .n`, `.prose h2`). */
  wrapper?: string
  /** Inline štýl s tokenom odsadenia. */
  style?: Record<string, string>
  /** Očakávané odsadenia. */
  margin?: { top?: string; bottom?: string }
  /** Meria sa pseudo-element (iniciála). */
  pseudo?: '::first-letter'
}

export const typeSamples: TypeSample[] = [
  {
    id: 'hero',
    label: 'Hero H1 .hero-title',
    className: 'd hero-title',
    token: '--fs-hero',
    value: 'clamp(44px,7.2vw,112px)',
    valueMobile: 'min(56px,12.8vw)',
    lineHeight: 0.94,
    text: 'Thajský box.',
    tag: 'h1',
  },
  {
    id: 'h1',
    label: 'H1 Tréningy, Blog',
    className: 'd fs-h1',
    token: '--fs-1',
    value: 'clamp(44px,7.2vw,112px)',
    lineHeight: 0.94,
    text: 'Tréningy',
    tag: 'h1',
  },
  {
    id: 'h1-first',
    label: 'H1 Prvý tréning',
    className: 'd fs-h1-first',
    token: '--fs-3',
    value: 'clamp(36px,4.5vw,68px)',
    lineHeight: 0.94,
    text: 'Prvý tréning je na nás.',
    tag: 'h1',
  },
  {
    id: 'h1-article',
    label: 'H1 Článok',
    className: 'd fs-h1-article',
    token: '--fs-3',
    value: 'clamp(36px,4.5vw,68px)',
    lineHeight: 0.94,
    text: 'Zápasový večer: od šatne až po ring',
    tag: 'h1',
  },
  {
    id: 'h2',
    label: 'H2 sekcií',
    className: 'd fs-h2',
    token: '--fs-3',
    value: 'clamp(36px,4.5vw,68px)',
    lineHeight: 0.94,
    text: 'Nájdi svoju skupinu',
    tag: 'h2',
  },
  {
    id: 'h2-rules',
    label: 'H2 Klubový poriadok',
    className: 'd fs-h2-rules',
    token: '--fs-4',
    value: 'clamp(30px,3.6vw,54px)',
    lineHeight: 0.94,
    text: 'Desať pravidiel.',
    tag: 'h2',
  },
  {
    id: 'h2-faq',
    label: 'H2 Časté otázky, CTA Tréningy',
    className: 'd fs-h2-faq',
    token: '--fs-4',
    value: 'clamp(30px,3.6vw,54px)',
    lineHeight: 0.94,
    text: 'Časté otázky',
    tag: 'h2',
  },
  {
    id: 'h2-find',
    label: 'H2 Kde nás nájdete',
    className: 'd fs-h2-find',
    token: '--fs-2',
    value: 'clamp(40px,5.4vw,84px)',
    lineHeight: 0.94,
    text: 'Ulica 1,',
    tag: 'h2',
  },
  {
    id: 'poster',
    label: 'H2 plagát #plagat (lh .82, mt)',
    className: 'd fs-poster',
    token: '--fs-poster',
    value: 'clamp(36px,4.5vw,68px)',
    valueMobile: 'min(50px,10.3vw)',
    lineHeight: 0.82,
    text: 'Klubový Muay Thai Turnaj',
    tag: 'h2',
  },
  {
    id: 'quiz',
    label: 'H2 kvíz',
    className: 'd fs-quiz',
    token: '--fs-4',
    value: 'clamp(30px,3.6vw,54px)',
    lineHeight: 0.94,
    text: 'Tri otázky.',
    tag: 'h2',
  },
  {
    id: 'blog-feat',
    label: 'H2 hlavný článok blogu',
    className: 'd fs-blog-feat',
    token: '--fs-4',
    value: 'clamp(30px,3.6vw,54px)',
    lineHeight: 0.94,
    text: 'Zápasový večer: od šatne až po ring',
    tag: 'h2',
  },
  {
    id: 'art-cta',
    label: 'CTA článku',
    className: 'd fs-art-cta',
    token: '--fs-4',
    value: 'clamp(30px,3.6vw,54px)',
    lineHeight: 0.94,
    text: 'Začni prvým tréningom zadarmo.',
    tag: 'h2',
  },
  {
    id: 'ig',
    label: 'IG handle',
    className: 'd fs-ig',
    token: '--fs-ig',
    value: 'clamp(28px,2.8vw,40px)',
    lineHeight: 1,
    text: '@yourgym',
    tag: 'h2',
  },
  {
    id: 'chap-title',
    label: 'Kapitola .chap-title',
    className: 'd chap-title',
    token: '--fs-2',
    value: 'clamp(40px,5.4vw,84px)',
    lineHeight: 0.94,
    text: 'Tréneri',
    tag: 'h2',
  },
  {
    id: 'chap-no',
    label: 'Kapitola číslo .chap-no',
    className: 'd chap-no',
    token: '--fs-5',
    value: '40px',
    valueMobile: '32px',
    lineHeight: 1,
    text: '02',
    tag: 'p',
  },
  {
    id: 'rules-n',
    label: 'Pravidlá číslo .rules .n',
    className: 'd n',
    token: '--fs-6',
    value: '28px',
    lineHeight: 1.05,
    text: '07',
    tag: 'span',
    wrapper: 'rules',
  },
  {
    id: 'fact',
    label: 'Fakty (.g-m2 .d)',
    className: 'd fs-fact',
    token: '--fs-fact',
    value: '40px',
    valueMobile: '28px',
    lineHeight: 1,
    text: '1× mesačne',
    tag: 'p',
  },
  {
    id: 'd84',
    label: 'Ticket cena',
    className: 'd fs-d84',
    token: '--fs-5',
    value: '40px',
    valueMobile: '32px',
    lineHeight: 1,
    text: '0 €',
    tag: 'p',
  },
  {
    id: 'd72',
    label: 'Časová os rok',
    className: 'd fs-d72',
    token: '--fs-5',
    value: '40px',
    valueMobile: '32px',
    lineHeight: 1,
    text: '2016–17',
    tag: 'p',
  },
  {
    id: 'd64',
    label: 'Štatistiky Tréningy, 09/2015',
    className: 'd fs-d64',
    token: '--fs-5',
    value: '40px',
    valueMobile: '32px',
    lineHeight: 1,
    text: '09/2015',
    tag: 'p',
  },
  {
    id: 'd56',
    label: 'Výsledok kvízu, čísla krokov',
    className: 'd ord fs-d56',
    token: '--fs-5',
    value: '40px',
    valueMobile: '32px',
    lineHeight: 1,
    text: '04',
    tag: 'p',
  },
  {
    id: 'd52',
    label: 'Cesta do gymu, „Vidíme sa…“',
    className: 'd fs-d52',
    token: '--fs-6',
    value: '28px',
    lineHeight: 1.05,
    text: 'Cesta do gymu',
    tag: 'h2',
  },
  {
    id: 'd44',
    label: 'Telefón, skupiny, Všetky články',
    className: 'd fs-d44',
    token: '--fs-6',
    value: '28px',
    lineHeight: 1.05,
    text: '+421 900 000 000',
    tag: 'h3',
  },
  {
    id: 'd40',
    label: 'Plagát štatistiky, karty blogu',
    className: 'd fs-d40',
    token: '--fs-7',
    value: '22px',
    lineHeight: 1.05,
    text: 'Čo si zobrať',
    tag: 'h3',
  },
  {
    id: 'd36',
    label: 'Kroky, súvisiace',
    className: 'd fs-d36',
    token: '--fs-7',
    value: '22px',
    lineHeight: 1.05,
    text: 'Sparing a klinč',
    tag: 'h3',
  },
  {
    id: 'd34',
    label: 'Zápasníci, ticket názov, art-nav',
    className: 'd fs-d34',
    token: '--fs-7',
    value: '22px',
    lineHeight: 1.05,
    text: 'Ďalšie zo zápasov',
    tag: 'h3',
  },
  {
    id: 'd30',
    label: 'Deň v rozvrhu, .check, vstupenka',
    className: 'd fs-d30',
    token: '--fs-8',
    value: '18px',
    lineHeight: 1.1,
    text: 'Štvrtok',
    tag: 'p',
  },
  {
    id: 'pick-n',
    label: '.pick-n',
    className: 'd pick-n',
    token: '--fs-8',
    value: '18px',
    lineHeight: 1.1,
    text: '01',
    tag: 'span',
  },
  {
    id: 'pick-t',
    label: '.pick-t',
    className: 'd pick-t',
    token: '--fs-8',
    value: '18px',
    lineHeight: 1.1,
    text: 'Dospelí',
    tag: 'span',
  },
  {
    id: 'd26',
    label: 'Čísla v checkliste prvého tréningu',
    className: 'd ord fs-d26',
    token: '--fs-8',
    value: '18px',
    lineHeight: 1.1,
    text: '03',
    tag: 'span',
  },
  {
    id: 'sp-time',
    label: '.sp-time',
    className: 'd sp-time',
    token: '--fs-9',
    value: '15px',
    lineHeight: 1.1,
    text: '17:30',
    tag: 'span',
  },
  {
    id: 'bgword',
    label: '.hero-bgword (lh .86)',
    className: 'd hero-bgword',
    token: '--fs-bgword',
    value: 'clamp(70px,11vw,190px)',
    lineHeight: 0.86,
    text: 'Gym Starter',
    tag: 'p',
  },
  {
    id: 'thai',
    label: '.thai',
    className: 'thai',
    token: '--fs-thai',
    value: '46px',
    valueMobile: '34px',
    lineHeight: 1.35,
    text: 'มวยไทย',
    tag: 'p',
  },
  {
    id: 'thai-n',
    label: '.thai-n',
    className: 'thai-n',
    token: '--fs-thai-n',
    value: '40px',
    valueMobile: '32px',
    lineHeight: 1,
    text: '๑ ๒ ๓',
    tag: 'p',
  },
  {
    id: 'initial',
    label: 'iniciála .prose .lead::first-letter',
    className: 'lead',
    token: '--fs-initial',
    value: '104px',
    valueMobile: '76px',
    lineHeight: 0.82,
    text: 'Šatňa v Třinci bola malá a do zápasu zostávala hodina.',
    tag: 'p',
    wrapper: 'prose',
    pseudo: '::first-letter',
  },
]

/** Vyhodnotí px / vw / clamp() / min() pri šírke viewportu. */
export function evalLength(expr: string, viewportWidth: number): number {
  const one = (v: string) => {
    const m = /^(-?\d*\.?\d+)(px|vw)$/.exec(v.trim())
    if (!m) throw new Error(`Nepodporovaná hodnota: ${v}`)
    return m[2] === 'vw' ? (Number(m[1]) * viewportWidth) / 100 : Number(m[1])
  }
  const mn = /^min\((.+)\)$/.exec(expr.trim())
  if (mn) return Math.min(...mn[1].split(',').map(one))
  const c = /^clamp\((.+)\)$/.exec(expr.trim())
  if (!c) return one(expr)
  const [min, pref, max] = c[1].split(',').map(one)
  return Math.min(Math.max(pref, min), max)
}

export const MOBILE_MAX = 760
