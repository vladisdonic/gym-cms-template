/**
 * UI mikrocopy, ktoré nie je obsahom CMS. Všetko ostatné ide z Payloadu.
 *  a ďalšie sessions sem doplnia svoje sekcie.
 */

/** Dni v týždni, index = ISO deň (1 = pondelok … 7 = nedeľa). */
export const DAYS = {
  short: ['', 'Po', 'Ut', 'St', 'Št', 'Pi', 'So', 'Ne'],
  full: ['', 'Pondelok', 'Utorok', 'Streda', 'Štvrtok', 'Piatok', 'Sobota', 'Nedeľa'],
  /** „Vidíme sa v pondelok.“ */
  on: ['', 'v pondelok', 'v utorok', 'v stredu', 'vo štvrtok', 'v piatok', 'v sobotu', 'v nedeľu'],
} as const

/** Skloňovanie „tréning“: 1 tréning / 2–4 tréningy / 0, 5+ tréningov. */
export const TRAINING_FORMS = ['tréning', 'tréningy', 'tréningov'] as const

// ---------------------------------------------------------------------------
// Layout: navigácia, mobilné menu, pätička
// ---------------------------------------------------------------------------

/** Kotvy sekcií na homepage; z podstránok sa z nich stáva `/#…`. */
export type HomeAnchor = 'treneri' | 'turnaj' | 'klub' | 'kontakt' | 'poriadok' | 'podpora'

/** Kľúč stránky pre aktívnu položku navigácie. `clanok` zvýrazní Blog. */
export type NavCurrent = 'home' | 'treningy' | 'prvy-trening' | 'blog' | 'clanok'

export type NavTarget = { path: '/treningy' | '/blog' } | { anchor: HomeAnchor }

export const NAV = {
  label: 'Hlavná navigácia',
  logoLabel: 'Gym Starter — domov',
  logoAlt: 'Gym Starter Muay Thai',
  skip: 'Preskočiť na obsah',
  items: [
    { label: 'Tréningy', target: { path: '/treningy' } },
    { label: 'Tréneri', target: { anchor: 'treneri' } },
    { label: 'Turnaj', target: { anchor: 'turnaj' } },
    { label: 'Blog', target: { path: '/blog' } },
    { label: 'O klube', target: { anchor: 'klub' } },
    { label: 'Kontakt', target: { anchor: 'kontakt' } },
  ] satisfies Array<{ label: string; target: NavTarget }>,
} as const

/** Celoobrazovkové mobilné menu. */
export const MOBILE_MENU = {
  open: 'Otvoriť menu',
  close: 'Zavrieť menu',
  dialog: 'Menu',
  kicker: 'Menu',
  contact: 'Kontakt',
} as const

/** Stĺpce pätičky. Externé URL (kempy, 2 %, siete) sú v `site`; prázdne sa nezobrazia. */
export const FOOTER = {
  club: {
    title: 'Klub',
    links: [
      { label: 'Príbeh', target: { anchor: 'klub' } },
      { label: 'Tréneri', target: { anchor: 'treneri' } },
      { label: 'Klubový poriadok', target: { anchor: 'poriadok' } },
      { label: 'Blog', target: { path: '/blog' } },
    ] satisfies Array<{ label: string; target: NavTarget }>,
  },
  training: {
    title: 'Tréning',
    links: [
      { label: 'Rozvrh', target: { path: '/treningy' } },
      { label: 'Turnaj', target: { anchor: 'turnaj' } },
    ] satisfies Array<{ label: string; target: NavTarget }>,
    kempy: 'Kempy',
    dane: '2 % z daní',
  },
  social: {
    title: 'Sledujte nás',
    instagram: 'Instagram',
    facebook: 'Facebook',
    youtube: 'YouTube',
  },
  /** Podpis autora webu. */
  credit: 'Vytvorené so šablónou Gym Starter',
  /** Veľký wordmark na záver stránky (dekor, aria-hidden). */
  wordmark: 'Gym Starter',
} as const

/** 404 (mimo návrhu). */
export const NOT_FOUND = {
  eyebrow: '404 — Stránka sa nenašla',
  title: 'Tu nič nie je.',
  text: 'Odkaz je zastaraný alebo stránka už neexistuje.',
  home: 'Späť na úvod',
  trainings: 'Rozvrh tréningov',
} as const

// ---------------------------------------------------------------------------
// Homepage
// ---------------------------------------------------------------------------

export const HOME = {
  hero: {
    label: 'Úvod',
    scroll: 'Scrolluj',
  },
  /** Kapitola 01: „28 tréningov týždenne“ — počet z rozvrhu. */
  weekly: 'týždenne',
} as const

/** Stred homepage: zápasníci, časová os. */
export const HOME_MID = {
  /** „No. 01“ — poradové číslo zápasníka. */
  fighterNo: (n: number) => `No. ${String(n).padStart(2, '0')}`,
  timeline: {
    arrows: 'Posúvať časovú os',
    prev: 'Predchádzajúce',
    next: 'Ďalšie',
  },
} as const

// ---------------------------------------------------------------------------
// Tréningy a rozvrh
// ---------------------------------------------------------------------------

/** Kategórie tréningov — musia sedieť s `TRAINING_CATEGORIES` v kolekcii (test v unit). */
export const CATEGORY_LABELS = {
  mix: 'Všetky úrovne',
  zac: 'Začiatočníci',
  deti: 'Deti',
  zeny: 'Ženy',
  fight: 'Sparing a zápas',
} as const

export type TimetableFilter = 'all' | keyof typeof CATEGORY_LABELS

/** Texty s počtami skladá `trainings/` cez `plural` zo `schedule.ts`. */
export const TRAININGS_PAGE = {
  crumbHome: 'Gym Starter',
  stats: {
    /** „28 | tréningov týždenne“ (TRAINING_FORMS + týždenne) */
    weekly: 'týždenne',
    /** „8 | skupín“ */
    groupForms: ['skupina', 'skupiny', 'skupín'],
    earliest: 'prvý tréning dňa',
  },
  timetable: {
    filtersLabel: 'Filtrovať tréningy',
    daysLabel: 'Vybrať deň',
    filters: [
      { id: 'all', label: 'Všetko' },
      { id: 'zac', label: CATEGORY_LABELS.zac },
      { id: 'deti', label: CATEGORY_LABELS.deti },
      { id: 'zeny', label: CATEGORY_LABELS.zeny },
      { id: 'fight', label: CATEGORY_LABELS.fight },
    ] satisfies Array<{ id: TimetableFilter; label: string }>,
    /** aria-live pri filtri: „6 z 28 tréningov“ (genitív plurálu; „z 1 tréningu“). */
    of: 'z',
    ofForms: ['tréningu', 'tréningov', 'tréningov'],
    /** Hlavička dňa „6×“, prázdny deň „—“. */
    times: '×',
    none: '—',
    empty: 'Bez tréningu',
    /** Sviatok v aktuálnom týždni bez poznámky v CMS. */
    closed: 'Sviatok — bez tréningu',
  },
} as const

// ---------------------------------------------------------------------------
// Prvý tréning. Texty krokov, vstupenky a .ics sú v CMS
// (first-training); tu sú len čísla, dekor a názvy dní pri termínoch.
// ---------------------------------------------------------------------------

export const FIRST_TRAINING = {
  crumbHome: 'Gym Starter',
  /** `aria-label` karty výberu (`role="region"`). */
  bookingLabel: 'Výber prvého tréningu',
  /** Čísla krokov „01 — Kto ide trénovať?“ (červené). */
  steps: ['01', '02', '03'],
  /** Thajské číslice pri možnostiach „Kto ide trénovať?“ (dekor, `aria-hidden`). */
  thaiNumerals: ['๑', '๒', '๓', '๔'],
  /** Názov dňa pri termíne: „Dnes“ / „Zajtra“ / celý názov dňa (DAYS.full). */
  today: 'Dnes',
  tomorrow: 'Zajtra',
  /** „Vidíme sa dnes.“ / „Vidíme sa zajtra.“ / „Vidíme sa v pondelok.“ (DAYS.on) */
  todayOn: 'dnes',
  tomorrowOn: 'zajtra',
  /** Token v `first-training.doneTitle` („Vidíme sa {den}.“). */
  dayToken: '{den}',
} as const

// ---------------------------------------------------------------------------
// Blog. Nadpisy, perexy a prázdny stav sú v CMS (blog-page).
// ---------------------------------------------------------------------------

/** Kategórie článkov — rovnaké hodnoty ako `POST_CATEGORIES` v kolekcii (test to stráži). */
export const POST_CATEGORY_LABELS = {
  zapasy: 'Zápasy',
  turnaj: 'Turnaj',
  trening: 'Tréning',
  klub: 'Klub',
} as const

export type PostCategory = keyof typeof POST_CATEGORY_LABELS

export const BLOG = {
  crumbHome: 'Gym Starter',
  featuredLabel: 'Hlavný článok',
  igLabel: 'Instagram',
  filtersLabel: 'Filtrovať články',
  /** Filter „Všetko“ + kategórie v poradí návrhu. */
  allLabel: 'Všetko',
  cardMore: 'Čítať →',
  /** „4 min čítania“ */
  readingTime: (minutes: number) => `${minutes} min čítania`,
  /** Skloňovanie pre hlásenie čítačke po zmene filtra („3 články“). */
  articleForms: ['článok', 'články', 'článkov'],
} as const

// ---------------------------------------------------------------------------
// Článok `/blog/[slug]`. Texty článku, nadpis súvisiacich a CTA sú v CMS
// (posts, blog-page.relatedHeadings, blog-page.articleCta).
// ---------------------------------------------------------------------------

export const ARTICLE = {
  /** `aria-label` sekcií v poradí návrhu. */
  headLabel: 'Hlavička článku',
  coverLabel: 'Úvodná fotka',
  textLabel: 'Text článku',
  navSectionLabel: 'Ďalší a predchádzajúci článok',
  ctaLabel: 'Prvý tréning',
  aside: {
    label: 'O článku',
    event: 'Podujatie',
    date: 'Dátum',
    author: 'Autor',
    share: 'Zdieľať',
    copy: 'Kopírovať odkaz',
    /** Krátko po skopírovaní namiesto „Kopírovať odkaz“ (kratší text — riadok sa nezalomí). */
    copied: 'Skopírované',
    facebook: 'Facebook',
    facebookLabel: 'Facebook – zdieľať článok (otvorí sa v novom okne)',
    /** Hlásenie čítačke (`aria-live`). */
    copiedStatus: 'Odkaz na článok je skopírovaný.',
    copyFailedStatus: 'Odkaz sa nepodarilo skopírovať.',
  },
  nav: {
    label: 'Články',
    prev: '← Predchádzajúci',
    next: 'Ďalší →',
  },
  relatedAll: 'Všetky články →',
  /** Hlavička tabuľky bloku Výsledky (`th scope="col"`). */
  resultsCols: { fighter: 'Zápasník', category: 'Kategória', result: 'Výsledok' },
  preview: {
    label: 'Náhľad konceptu',
    text: 'Koncept vidíš len ty. Verejne sa zobrazí až po publikovaní.',
    exit: 'Ukončiť náhľad',
  },
} as const

// ---------------------------------------------------------------------------
// Homepage dole: plagát, kvíz, kontakt, podpora.
// Nadpisy, otázky, výsledky a šablóny sú v CMS (tournament, quiz, home.find, city-support).
// ---------------------------------------------------------------------------

export const HOME_BOTTOM = {
  /** `aria-label` sekcie `.duo` s plagátom a kvízom. */
  duoLabel: 'Turnaj a výber tréningu',
  quiz: {
    /** Číslo otázky pred textom z CMS: „1 · Kto bude trénovať?“ */
    questionNo: (n: number) => `${n} · `,
    /** `{otazky}` v `quiz.hint` podľa počtu nezodpovedaných otázok. */
    left: { 1: 'poslednú otázku', 2: 'ešte dve otázky', other: 'tri otázky' },
    /** Viac naviazaných tréningov vo výsledku: „Thailand Mix — Po · St · Pi 17:00“. */
    trainingSep: ' — ',
  },
} as const

// ---------------------------------------------------------------------------
// Mapka „Cesta do gymu“ v slote #mapa. Nadpis, popiska, záložky,
// kroky a tlačidlo sú v CMS (directions); trasy a popisky ilustrácie v components/map.
// ---------------------------------------------------------------------------

export const MAP = {
  /** `aria-label` SVG mapky. */
  svgLabel: 'Mapka areálu areálu v meste s trasou ku vchodu do Gym Starter',
  /** `aria-label` skupiny záložiek MHD / Pešo / Autom. */
  modesLabel: 'Spôsob dopravy',
} as const

// ---------------------------------------------------------------------------
// SEO: metadáta, OG obrázky, JSON-LD. Titulky, popisy a fotky sú v CMS
// (site.seo, seo stránok a článkov); tu len texty, ktoré CMS nemá.
// ---------------------------------------------------------------------------

export const SEO = {
  /** `alt` vygenerovaného OG obrázka (rovnaký pre všetky stránky). */
  ogAlt: 'Gym Starter — thajský box v meste',
  /** Krajina v adrese JSON-LD (ISO 3166-1). */
  country: 'SK',
} as const

/** Landing stránky z blokov (B1, `/[slug]`). Texty blokov sú v CMS. */
export const LANDING = {
  crumbHome: 'Gym Starter',
  /** `aria-label` sekcie bloku Text bez nadpisu. */
  textLabel: 'Text',
  /** `aria-label` pásu s výzvou bez horného popisu. */
  ctaLabel: 'Výzva',
} as const

// ---------------------------------------------------------------------------
// Admin (A0, A1): branding, navigácia a prehľad cez @gym-cms/admin-kit.
// Všeobecné texty adminu (Prehľad, Hľadať, Koncept …) má kit; tu sú len texty Gym Starter.
// ---------------------------------------------------------------------------

export const ADMIN = {
  /** Chyba nahrávania súboru nepovoleného typu (HEIC, PDF …) do Médií. */
  uploadType:
    'Tento typ súboru sa nedá nahrať. Fotky ulož ako JPEG, PNG alebo WebP, videá ako MP4 alebo WebM.',
  /** Názov webu v admine (záložný alt, logo bez obrázka, bočný panel). */
  brandName: 'Gym Starter',
  /** `alt` ikony v navigácii adminu. */
  iconAlt: 'Gym Starter',
  /** Panel dokumentu → „Použité na webe“: riadok so zlúčenými termínmi trénera/tréningu. */
  usageSlots: 'Termíny rozvrhu',
  /** Skupiny bočného panela (`admin.group` v kolekciách a globaloch). */
  groups: {
    club: 'Klub',
    content: 'Obsah',
    /** Priečinky v Obsahu: stránky webu, informácie o klube, akcie. */
    pages: 'Stránky webu',
    aboutClub: 'O klube',
    events: 'Akcie',
    settings: 'Nastavenia',
  },
  /** Karty „Rýchle akcie“ na prehľade. */
  quickActions: {
    newPost: { label: 'Nový článok', description: 'Reportáž, novinka' },
    newPage: { label: 'Nová stránka', description: 'Kemp, nábor, akcia' },
    schedule: { label: 'Zmeniť rozvrh', description: 'Termíny a trénerov' },
    pricing: { label: 'Upraviť cenník', description: 'Vstupné a permanentky' },
    media: { label: 'Nahrať fotky', description: 'Do knižnice médií' },
  },
  /**
   * Akcia „nový záznam“ navrchu palety ⌘K v kolekcii bez vlastnej rýchlej akcie (Články,
   * Stránky a Médiá ju majú v `quickActions`).
   */
  newRecord: {
    'schedule-slots': 'Nový termín',
    trainings: 'Nový tréning',
    trainers: 'Nový tréner',
    fighters: 'Nový zápasník',
    'timeline-entries': 'Nový míľnik',
    users: 'Nový používateľ',
  },
  /** Prázdne zoznamy (admin kit `empty`, konzistencia D6): celé vety, slovenčina skloňuje. */
  emptyLists: {
    posts: { title: 'Zatiaľ tu nie sú žiadne články', create: 'Nový článok' },
    pages: { title: 'Zatiaľ tu nie sú žiadne stránky', create: 'Nová stránka' },
    media: { title: 'Knižnica médií je zatiaľ prázdna', create: 'Nahrať súbor' },
    'schedule-slots': { title: 'Rozvrh je zatiaľ prázdny', create: 'Nový termín' },
    trainings: { title: 'Zatiaľ tu nie sú žiadne tréningy', create: 'Nový tréning' },
    trainers: { title: 'Zatiaľ tu nie sú žiadni tréneri', create: 'Nový tréner' },
    fighters: { title: 'Zatiaľ tu nie sú žiadni zápasníci', create: 'Nový zápasník' },
    'timeline-entries': { title: 'Časová os je zatiaľ prázdna', create: 'Nový míľnik' },
  },
  /** Veľké pole hľadania na prehľade (otvorí paletu ⌘K). */
  search: 'Hľadaj články, tréningy, trénerov alebo napíš príkaz…',
  /** Predvolené záložky pohľadov nad zoznamom článkov (Zoznamy L2). */
  listViews: {
    all: 'Všetky',
    published: 'Publikované',
    drafts: 'Koncepty',
    thisMonth: 'Tento mesiac',
  },
  /** Podnadpis zoznamu kolekcie. */
  listDescriptions: {
    posts: 'Blog klubu — zápasy, turnaje, tréning a novinky',
  },
  /** Karta „Čaká na teba“ na prehľade (koncepty, ktoré ešte nie sú na webe). */
  todo: {
    postDrafts: { label: 'Koncepty článkov', description: 'Rozpracované, ešte nie na webe' },
    pageDrafts: { label: 'Koncepty stránok', description: 'Rozpracované, ešte nie na webe' },
    slotsNoTrainer: { label: 'Termíny bez trénera', description: 'V rozvrhu chýba tréner' },
    slotsEnding: { label: 'Rozvrh čoskoro končí', description: 'Platnosť končí do 14 dní' },
    imagesNoCaption: { label: 'Fotky bez popisky', description: 'Doplň ich v knižnici médií' },
  },
  /** Dialóg publikovania (admin kit `publish`): nadpis a kontrola pred publikovaním. */
  publish: {
    posts: {
      title: 'Publikovať článok',
      checks: [
        {
          label: 'SEO titulok a popis sú vyplnené',
          missing: 'Chýba SEO titulok alebo popis — použijú sa predvolené',
          fields: ['seo.title', 'seo.description'],
        },
        { label: 'Článok má text', missing: 'Článok zatiaľ nemá text', fields: ['content'] },
      ],
    },
    pages: {
      title: 'Publikovať stránku',
      checks: [
        {
          label: 'SEO titulok a popis sú vyplnené',
          missing: 'Chýba SEO titulok alebo popis — použijú sa predvolené',
          fields: ['seo.title', 'seo.description'],
        },
      ],
    },
  },
  /** Widget „Dnes v rozvrhu“ (src/components/admin/TodaySchedule.tsx). */
  today: {
    title: 'Dnes v rozvrhu',
    empty: 'Dnes nie je v rozvrhu žiadny tréning.',
    /** Deň zo „Sviatky a výpadky“ bez poznámky. */
    closed: 'Dnes sa netrénuje.',
  },
  /** Týždenný pohľad na rozvrh (src/components/admin/schedule/). */
  schedule: {
    view: 'Zobrazenie',
    week: 'Týždeň',
    table: 'Tabuľka',
    periods: 'Obdobie rozvrhu',
    now: 'Platný teraz',
    /** „Od 1. 2. 2027“ */
    from: 'Od',
    today: 'Dnes',
    /** Tlačidlo pod dňom; `aria-label` „Pridať termín · Pondelok“. */
    add: 'Pridať termín',
    noTrainer: 'Bez trénera',
    emptyDay: 'Bez tréningu',
    /** Dialóg „Nový rozvrh od dátumu“ a „Zrušiť pripravovaný rozvrh“. */
    newSchedule: {
      /** Tlačidlo v riadku nástrojov aj nadpis dialógu. */
      title: 'Nový rozvrh od dátumu',
      date: 'Platí od',
      /** Tokeny: {end} = deň pred začiatkom, {count} = „28 termínov“, {start} = začiatok. */
      summary: 'Skopíruje rozvrh platný {end} ({count}) a ukončí ho k tomu dňu.',
      then: 'Kópiu potom uprav v záložke „Od {start}“, web ju ukáže od {start}.',
      /** {skipped} = „2 termíny“ bez tréningu (zmazaný tréning). */
      skipped: 'Pozor: {skipped} bez tréningu sa nekopíruje — nájdeš ich v Tabuľke.',
      confirm: 'Vytvoriť rozvrh',
    },
    cancelSchedule: {
      title: 'Zrušiť pripravovaný rozvrh',
      /** Tokeny ako pri novom rozvrhu; {reopen} = počet termínov, ktorým sa zruší koniec. */
      summary: 'Zmaže pripravovaný rozvrh od {start} ({count}).',
      reopen: 'Rozvrhu platnému teraz zruší koniec {end} ({reopen}).',
      irreversible: 'Zmazané termíny sa nedajú vrátiť.',
      confirm: 'Zrušiť rozvrh',
    },
    cancel: 'Späť',
    close: 'Zavrieť',
    /** Tvary „termín“ pre počty v dialógoch (1 termín, 3 termíny, 28 termínov). */
    slotForms: ['termín', 'termíny', 'termínov'],
    errors: {
      'not-future': 'Dátum musí byť najskôr zajtra — rozvrh, ktorý už platí, sa takto meniť nedá.',
      'upcoming-exists':
        'Pripravovaný rozvrh už existuje. Uprav ho v jeho záložke alebo ho najprv zruš.',
      'later-exists': 'Po tomto rozvrhu nasleduje ďalší pripravovaný. Zruš najprv ten neskorší.',
      nothing: 'V tento deň nie je v rozvrhu žiadny termín, nie je čo kopírovať ani rušiť.',
      date: 'Zadaj platný dátum.',
      failed: 'Rozvrh sa nepodarilo uložiť, nič sa nezmenilo. Skús to znova.',
      unauthorized: 'Na túto akciu nemáš oprávnenie.',
    },
  },
  /** MCP server pre Claude a ChatGPT. Texty pre AI, nie pre web. */
  mcp: {
    name: 'Gym Starter web',
    instructions: `Web klubu thajského boxu Gym Starter v meste (example.com). Všetky texty sú po slovensky.
- Rozvrh: schedule-slots (termín = tréning + deň + čas + tréner); typy tréningov: trainings; tréneri: trainers; zápasníci a výsledky: fighters; história klubu: timeline-entries.
- Články na blogu: posts (text článku je pole content); landing stránky z blokov: pages (pole layout).
- Obsah pevných stránok sú globaly: home (úvod), pricing (cenník), first-training, trainings-page, blog-page, club-rules, tournament, quiz, city-support, directions; kontakty, adresa, sociálne siete, pätička a predvolené SEO: site.
- Fotky: media. Pri nahratí fotky sa predvolene prevedie do čiernobieleho archívneho tónu (archiveTone); logá a grafiku nahraj s archiveTone: false.`,
  },
} as const

// ---------------------------------------------------------------------------
// Náhľad z adminu (/next/preview): texty odpovedí, keď sa náhľad zapnúť nedá.
// ---------------------------------------------------------------------------

export const PREVIEW_ERRORS = {
  invalidPost: 'Neplatný článok.',
  invalidPage: 'Neplatná stránka.',
  unauthorized: 'Náhľad je len pre prihlásených do adminu.',
  postNotFound: 'Článok neexistuje.',
  pageNotFound: 'Stránka neexistuje.',
} as const
