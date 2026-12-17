/**
 * Ukážkový obsah pre CMS (seed). Všetko je vymyslené: mená, adresy, ceny aj články.
 * Texty v [hranatých zátvorkách] sú zástupné miesta, ktoré majiteľ webu prepíše v administrácii.
 */
import type { DataFromGlobalSlug, GlobalSlug, RequiredDataFromCollectionSlug } from 'payload'

import { toSlug } from '@/fields/slug'

import { block, heading, italic, paragraph, root } from './lexical'

export type Refs = {
  media: (file: string) => number
  training: (name: string) => number
  fighter: (fullName: string) => number
}

type GlobalData<S extends GlobalSlug> = Omit<
  DataFromGlobalSlug<S>,
  'id' | 'createdAt' | 'updatedAt'
>

/**
 * Titulky a popisy pre vyhľadávače (SEO). Popis 110–160 znakov; titulok podstránky sa skladá
 * so šablónou „%s — Gym Starter“. Majiteľ ich mení v administrácii (záložka SEO).
 */
export const SEO_TEXTS = {
  home: 'Thajský box (Muay Thai) pre deti, mládež aj dospelých. Prvý tréning máš zadarmo, stačí prísť a povedať to trénerovi.',
  trainingsTitle: 'Tréningy a rozvrh thajského boxu',
  trainings:
    'Rozvrh, skupiny a cenník tréningov thajského boxu v klube Gym Starter. Pre začiatočníkov, pokročilých, ženy aj deti.',
  firstTrainingTitle: 'Prvý tréning thajského boxu zdarma',
  firstTraining:
    'Vyber si termín a príď na prvý tréning Muay Thai zadarmo. Bez registrácie a bez platenia, stačí prísť o pár minút skôr.',
  blogTitle: 'Blog: zápasy a novinky z klubu',
  blog: 'Reportáže zo zápasov, novinky z telocvične a rady pre začiatočníkov v thajskom boxe z klubu Gym Starter.',
  featuredPost:
    'Reportáž zo zápasového večera v thajskom boxe: od bandážovania rúk v šatni cez ring až po posledný gong. Fotky a výsledky.',
} as const

/** Platnosť rozvrhu. */
export const SCHEDULE_VALID_FROM = '2026-09-01T00:00:00.000+02:00'

// ---------------------------------------------------------------------------
// Médiá: zástupné obrázky a video zo `scripts/seed/assets` (generované, bez reálnych ľudí).
// archiveTone: false — obrázky sa neupravujú.
// ---------------------------------------------------------------------------

const PHOTO_ALTS = [
  'Ukážková fotka: tréning na lapy',
  'Ukážková fotka: nástup do ringu',
  'Ukážková fotka: spoločný tréning',
  'Ukážková fotka: tréner v rohu ringu',
  'Ukážková fotka: tím s medailami',
  'Ukážková fotka: kop v ringu',
  'Ukážková fotka: výmena úderov',
  'Ukážková fotka: úder rukou',
  'Ukážková fotka: zápas v klietke',
  'Ukážková fotka: klinč pri povrazoch',
  'Ukážková fotka: zápasníci v klietke',
  'Ukážková fotka: rohový tréner',
  'Ukážková fotka: klinč počas zápasu',
  'Ukážková fotka: zápas v klietke, kop',
  'Ukážková fotka: kop kolenom',
  'Ukážková fotka: rukavice v šatni',
  'Ukážková fotka: detail rukavice',
  'Ukážková fotka: prázdny ring',
  'Ukážková fotka: telocvičňa počas tréningu',
  'Ukážková fotka: sparing',
  'Ukážková fotka: rad vriec',
  'Ukážková fotka: zápasník s tetovaním',
  'Ukážková fotka: strečing po tréningu',
  'Ukážková fotka: zápasník v šatni',
] as const

export const MEDIA: ReadonlyArray<{ file: string; alt: string }> = [
  { file: 'hero-video.mp4', alt: 'Ukážkové video z tréningu' },
  { file: 'hero-poster.jpg', alt: 'Ukážková fotka z tréningu' },
  { file: 'logo.png', alt: 'Gym Starter Muay Thai' },
  { file: 'logo-partner.png', alt: 'Logo partnera' },
  ...[1, 2, 3, 4, 5, 6].map((n) => ({
    file: `portrait-0${n}.jpg`,
    alt: `Ukážkový portrét zápasníka ${n}`,
  })),
  ...PHOTO_ALTS.map((alt, i) => ({ file: `photo-${String(i + 1).padStart(2, '0')}.jpg`, alt })),
]

const MEDIA_ALT = new Map(MEDIA.map((m) => [m.file, m.alt]))

type ImgOpts = { alt?: string; caption?: string; position?: string }

/** imageRef: alt sa uloží len ak sa líši od altu v Médiách. */
const imgFor =
  (refs: Refs) =>
  (file: string, { alt, caption, position }: ImgOpts = {}) => ({
    image: refs.media(file),
    alt: alt && alt !== MEDIA_ALT.get(file) ? alt : null,
    caption: caption ?? null,
    position: position ?? null,
  })

// ---------------------------------------------------------------------------
// Tréningy (skupiny na stránke Tréningy).
// ---------------------------------------------------------------------------

export const TRAININGS: RequiredDataFromCollectionSlug<'trainings'>[] = [
  {
    name: 'Kurz pre začiatočníkov',
    category: 'zac',
    tags: [{ label: 'Štart tu', hot: true }, { label: 'Dospelí' }],
    description: 'Postoj, údery, kopy a kolená od úplných základov. Sem patrí tvoj prvý tréning.',
    firstTrainingAudience: ['adult'],
  },
  {
    name: 'Thailand Mix',
    category: 'mix',
    tags: [{ label: 'Všetky úrovne' }],
    description: '[Popis tréningu doplní klub: zameranie, úroveň, tréner.]',
    firstTrainingAudience: ['adult'],
  },
  {
    name: 'Ranný Mix',
    category: 'mix',
    tags: [{ label: 'Všetky úrovne' }],
    description: '[Popis tréningu doplní klub. Jediná skupina s ranným a nedeľným termínom.]',
    firstTrainingAudience: ['adult'],
  },
  {
    name: 'Thai Fight',
    category: 'fight',
    tags: [{ label: 'Pokročilí' }, { label: 'Zápasníci' }],
    description: 'Príprava na zápasy a klubový turnaj. [Podmienky vstupu doplní klub.]',
  },
  {
    name: 'Sparing Box',
    category: 'fight',
    tags: [{ label: 'Pokročilí' }],
    description: 'Riadený sparing a boxerská technika rúk. Na zhruba 20 % sily, bezpečne.',
  },
  {
    name: 'Ženský tréning',
    category: 'zeny',
    tags: [{ label: 'Len ženy' }],
    description: 'Thajský box v ženskej skupine. Technika, kondícia a sebavedomie.',
    firstTrainingAudience: ['zena'],
  },
  {
    name: 'Deti do 9 rokov',
    category: 'deti',
    tags: [{ label: 'Deti' }, { label: 'do 9 rokov' }],
    description: 'Hravý tréning koordinácie, techniky a disciplíny pod dohľadom trénera.',
    firstTrainingAudience: ['kid9'],
  },
  {
    name: 'Deti 10 – 12 rokov',
    category: 'deti',
    tags: [{ label: 'Deti' }, { label: '10 – 12 rokov' }],
    description: 'Technika, kondícia a prvé kroky k sparingu pre staršie deti.',
    firstTrainingAudience: ['kid12'],
  },
].map((t, i) => ({
  ...t,
  category: t.category as RequiredDataFromCollectionSlug<'trainings'>['category'],
  firstTrainingAudience: (t.firstTrainingAudience ??
    []) as RequiredDataFromCollectionSlug<'trainings'>['firstTrainingAudience'],
  slug: toSlug(t.name),
  generateSlug: false,
  durationMinutes: 60,
  order: i + 1,
  showInGroups: true,
}))

// ---------------------------------------------------------------------------
// Rozvrh: 28 slotov. 7:00 Ranný Mix a 15:30 Thailand Mix sa dospelým
// na prvý tréning neponúkajú (`excludeFromFirstTraining`).
// ---------------------------------------------------------------------------

type SlotSeed = { weekday: number; time: string; training: string; exclude?: boolean }

const poSt = (weekday: number): SlotSeed[] => [
  { weekday, time: '07:00', training: 'Ranný Mix', exclude: true },
  { weekday, time: '15:30', training: 'Thailand Mix', exclude: true },
  { weekday, time: '16:30', training: 'Deti 10 – 12 rokov' },
  { weekday, time: '17:00', training: 'Kurz pre začiatočníkov' },
  { weekday, time: '17:00', training: 'Thai Fight' },
  { weekday, time: '18:00', training: 'Thailand Mix' },
]

const utSt = (weekday: number): SlotSeed[] => [
  { weekday, time: '07:00', training: 'Ranný Mix', exclude: true },
  { weekday, time: '15:30', training: 'Thailand Mix', exclude: true },
  { weekday, time: '16:30', training: 'Deti do 9 rokov' },
  { weekday, time: '17:00', training: 'Sparing Box' },
  { weekday, time: '17:30', training: 'Ženský tréning' },
  { weekday, time: '18:30', training: 'Ranný Mix' },
]

export const SLOTS: SlotSeed[] = [
  ...poSt(1),
  ...utSt(2),
  ...poSt(3),
  ...utSt(4),
  { weekday: 5, time: '17:00', training: 'Kurz pre začiatočníkov' },
  { weekday: 5, time: '17:00', training: 'Thai Fight' },
  { weekday: 5, time: '18:00', training: 'Thailand Mix' },
  { weekday: 7, time: '09:00', training: 'Ranný Mix' },
]

export const slotData = (refs: Refs): RequiredDataFromCollectionSlug<'schedule-slots'>[] =>
  SLOTS.map((s) => ({
    weekday: String(s.weekday) as RequiredDataFromCollectionSlug<'schedule-slots'>['weekday'],
    time: s.time,
    training: refs.training(s.training),
    validFrom: SCHEDULE_VALID_FROM,
    validTo: null,
    excludeFromFirstTraining: Boolean(s.exclude),
  }))

// ---------------------------------------------------------------------------
// Zápasníci a tréneri (vymyslené osoby).
// ---------------------------------------------------------------------------

const ACHIEVEMENTS_PLACEHOLDER = [{ text: '[Úspechy doplní klub]' }]

export const fighterData = (refs: Refs): RequiredDataFromCollectionSlug<'fighters'>[] => {
  const img = imgFor(refs)
  return [
    ['Ján', 'Novák', 'portrait-01.jpg'],
    ['Peter', 'Kováč', 'portrait-02.jpg'],
    ['Marek', 'Horváth', 'portrait-03.jpg'],
    ['Tomáš', 'Varga', 'portrait-04.jpg'],
    ['Michal', 'Tóth', 'portrait-05.jpg'],
    ['Lukáš', 'Baláž', 'portrait-06.jpg'],
  ].map(([firstName, lastName, file], i) => ({
    firstName,
    lastName,
    photo: img(file, { alt: `Portrét zápasníka ${firstName} ${lastName}` }),
    number: i + 1,
    tag: lastName === 'Horváth' ? 'Aj tréner' : null,
    achievements:
      lastName === 'Baláž'
        ? [{ text: '[Ukážka: bronz z majstrovstiev · kategória a váha]' }]
        : ACHIEVEMENTS_PLACEHOLDER,
    active: true,
    order: i + 1,
  }))
}

export const trainerData = (refs: Refs): RequiredDataFromCollectionSlug<'trainers'>[] => [
  { name: 'Ing. Ján Manažér', role: 'Manažér a tréner', order: 1 },
  { name: 'Peter Tréner', role: 'Tréner', order: 2 },
  { name: 'Anna Trénerová', role: 'Trénerka', order: 3 },
  {
    name: 'Marek Horváth',
    role: 'Tréner a zápasník',
    fighter: refs.fighter('Marek Horváth'),
    order: 4,
  },
]

// ---------------------------------------------------------------------------
// Časová os (9 míľnikov, vymyslené).
// ---------------------------------------------------------------------------

export const timelineData = (refs: Refs): RequiredDataFromCollectionSlug<'timeline-entries'>[] => {
  const img = imgFor(refs)
  return [
    {
      label: '09/2015',
      title: 'Začiatok',
      text: '[Ukážka] Zakladatelia otvárajú klub v malej prenajatej telocvični.',
      photo: img('photo-16.jpg', { caption: 'Telocvičňa 1/6' }),
    },
    {
      label: '2016',
      title: 'Prvé tituly',
      text: '[Ukážka] Zápasníci klubu získavajú prvé tituly majstrov republiky.',
      photo: img('photo-17.jpg', { caption: 'Archív klubu · tituly' }),
    },
    {
      label: '2016–17',
      title: 'Do profi ringu',
      text: '[Ukážka] Prvé profesionálne zápasy zápasníkov klubu.',
      photo: img('photo-06.jpg', { alt: 'Kop v ringu', caption: 'Archív klubu · profi ring' }),
    },
    {
      label: '2017',
      title: 'Prvé sťahovanie',
      text: '[Ukážka] Klub rastie a prvá telocvičňa nestačí, nový domov je väčší.',
      photo: img('photo-18.jpg', { caption: 'Telocvičňa 2/6' }),
    },
    {
      label: '2020',
      title: 'Tréning vonku',
      text: '[Ukážka] Telocvične sú zatvorené, tak trénujeme vonku na ihrisku.',
      photo: img('photo-01.jpg', { caption: 'Ihrisko · tréning vonku' }),
    },
    {
      label: '2020',
      title: 'Druhé sťahovanie',
      text: '[Ukážka] Po návrate do vnútra sa sťahujeme do nových priestorov.',
      photo: img('photo-19.jpg', { caption: 'Telocvičňa 3/6' }),
    },
    {
      label: '2020',
      title: 'Tretie sťahovanie',
      text: '[Ukážka] V tom istom roku ešte raz, tentoraz do priestorov s ringom.',
      photo: img('photo-20.jpg', { caption: 'Telocvičňa 4/6' }),
    },
    {
      label: '2021',
      title: 'Štvrté sťahovanie',
      text: '[Ukážka] Veľa práce do úpravy priestorov. Prichádza nová vlna súťaží a komunita klubu silnie.',
      photo: img('photo-03.jpg', {
        alt: 'Spoločný tréning v telocvični',
        caption: 'Telocvičňa 5/6',
      }),
    },
    {
      label: '2026',
      title: 'Piate sťahovanie',
      text: '[Ukážka] Väčšie a krajšie priestory prilákali viac ľudí a priniesli doteraz najväčšie úspechy.',
      photo: img('photo-21.jpg', { caption: 'Telocvičňa 6/6' }),
    },
  ].map((entry, i) => ({ ...entry, order: i + 1 }))
}

// ---------------------------------------------------------------------------
// Články (vymyslené, text je zástupný).
// ---------------------------------------------------------------------------

const TEXT_PLACEHOLDER = root(paragraph('[Text článku doplní klub.]'))

export const postData = (refs: Refs): RequiredDataFromCollectionSlug<'posts'>[] => {
  const img = imgFor(refs)
  const galleryItem = (id: string, file: string, alt: string, caption: string, wide = false) => ({
    id,
    photo: img(file, { alt, caption }),
    wide,
  })

  type PostSeed = Omit<RequiredDataFromCollectionSlug<'posts'>, 'slug'>

  const featured: PostSeed = {
    title: 'Zápasový večer: od šatne až po ring',
    category: 'zapasy',
    publishedAt: '2026-10-03T12:00:00.000+02:00',
    featured: true,
    seo: { description: SEO_TEXTS.featuredPost },
    excerpt:
      '[Ukážka] Sobotný večer patril thajskému boxu. Boli sme pri tom celý čas, od bandážovania rúk až po posledný gong.',
    lead: '[Ukážka] Sobotný večer patril thajskému boxu. Boli sme pri tom celý čas, od bandážovania rúk v šatni až po posledný gong.',
    cover: img('photo-13.jpg', {
      alt: 'Klinč v ringu počas zápasu',
      caption: 'Obr. 01 — Klinč v ringu · Zápasový večer 2026',
    }),
    content: root(
      paragraph(
        '[Úvod doplní klub: koľko zápasníkov nastúpilo, v akých kategóriách a čo pre nich tento večer znamenal.]',
      ),
      block('seed-demo-gallery-1', 'gallery', {
        items: [
          galleryItem(
            'seed-demo-g1-1',
            'photo-24.jpg',
            'Zápasník v šatni pred zápasom',
            'Obr. 02 — Šatňa, hodina pred zápasom',
          ),
          galleryItem(
            'seed-demo-g1-2',
            'photo-17.jpg',
            'Detail rukavice',
            'Obr. 03 — Rukavice sú pripravené',
          ),
        ],
      }),
      heading('Pred zápasom'),
      paragraph('[Text doplní klub: rozcvička, posledné pokyny trénera, nástup do ringu.]'),
      block('seed-demo-quote', 'pullQuote', {
        quote: '„[Citát trénera alebo zápasníka po zápase.]“',
        cite: '— [Meno], tréner klubu',
      }),
      heading('V ringu'),
      paragraph('[Text doplní klub: priebeh zápasov, rozhodujúce momenty, výsledky.]'),
      block('seed-demo-gallery-2', 'gallery', {
        items: [
          galleryItem(
            'seed-demo-g2-1',
            'photo-06.jpg',
            'Kop v ringu',
            'Obr. 04 — Kop v ringu',
            true,
          ),
          galleryItem('seed-demo-g2-2', 'photo-07.jpg', 'Výmena úderov', 'Obr. 05 — Výmena úderov'),
          galleryItem(
            'seed-demo-g2-3',
            'photo-12.jpg',
            'Rohový tréner so zápasníkom',
            'Obr. 06 — Medzi kolami v rohu',
          ),
        ],
      }),
      heading('Výsledky'),
      block('seed-demo-results', 'results', {
        rows: [1, 2, 3].map((n) => ({
          id: `seed-demo-r${n}`,
          fighter: '[Meno]',
          category: '[Kategória a váha]',
          result: '[Výhra / prehra, spôsob]',
        })),
      }),
      paragraph(
        '[Poďakovanie organizátorom a divákom. Ďalší zápasový večer bude doma na klubovom turnaji.]',
      ),
    ),
    tags: [{ label: 'Zápasy' }, { label: 'Ukážka' }, { label: 'Zápasy 2026' }],
    dateLabel: null,
    event: 'Zápasový večer 2026',
    location: 'Mesto, Slovensko',
    author: '[Meno autora]',
    readingTimeOverride: 4,
  }

  const grid: PostSeed[] = [
    {
      title: 'Bronz z majstrovstiev',
      category: 'zapasy',
      publishedAt: '2026-10-10T12:00:00.000+02:00',
      dateLabel: '[dátum] 2026',
      readingTimeOverride: 3,
      excerpt: '[Ukážka] Majstrovstvá a bronzová medaila v kategórii do 71 kg. [Text doplní klub.]',
      cover: img('photo-05.jpg', { position: '50% 30%' }),
    },
    {
      title: 'Zápasy v klietke: naši na akcii',
      category: 'zapasy',
      publishedAt: '2026-09-26T12:00:00.000+02:00',
      dateLabel: '[dátum] 2026',
      readingTimeOverride: 3,
      excerpt: '[Ukážka] Zápasníci a zápasníčky klubu na akcii v klietke. [Výsledky doplní klub.]',
      cover: img('photo-09.jpg', { position: '50% 40%' }),
    },
    {
      title: 'Klubový turnaj',
      category: 'turnaj',
      publishedAt: '2026-09-15T12:00:00.000+02:00',
      dateLabel: 'Každý mesiac',
      readingTimeOverride: 2,
      excerpt:
        '[Ukážka] Mesačný turnaj v našej telocvični. Vstupné je free, zápasníkov prihlásiš cez online formulár.',
      cover: img('photo-14.jpg', {
        alt: 'Zápas na klubovom turnaji v chráničoch',
        position: '50% 40%',
      }),
    },
    {
      title: 'Rozvrh tréningov od septembra',
      category: 'klub',
      publishedAt: '2026-09-01T12:00:00.000+02:00',
      dateLabel: '09 / 2026',
      readingTimeOverride: 2,
      excerpt: '28 tréningov týždenne, ranné termíny o 7:00 a ženský tréning v utorok a štvrtok.',
      cover: img('photo-21.jpg', {
        alt: 'Telocvičňa s radom vriec',
        position: '50% 50%',
      }),
    },
    {
      title: 'Prvý tréning: čo ťa čaká',
      category: 'trening',
      publishedAt: '2026-08-20T12:00:00.000+02:00',
      dateLabel: 'Pre začiatočníkov',
      readingTimeOverride: 4,
      excerpt: 'Rozcvička, technika, sparing na 20 % sily a strečing. A čo si zobrať so sebou.',
      cover: img('photo-01.jpg', { position: '40% 50%' }),
    },
    {
      title: 'Prečo u nás zdravíme každého',
      category: 'klub',
      publishedAt: '2026-08-10T12:00:00.000+02:00',
      dateLabel: 'Klubový poriadok',
      readingTimeOverride: 3,
      excerpt:
        '[Ukážka] Desať pravidiel, ktoré platia v telocvični aj mimo nej, a príbeh za tým prvým.',
      cover: img('photo-22.jpg', {
        alt: 'Zápasník s tetovaním',
        position: '50% 22%',
      }),
    },
  ].map((p) => ({
    ...p,
    category: p.category as RequiredDataFromCollectionSlug<'posts'>['category'],
    featured: false,
    content: TEXT_PLACEHOLDER,
  }))

  return [featured, ...grid].map((p) => ({
    ...p,
    slug: toSlug(p.title),
    generateSlug: false,
    _status: 'published' as const,
  }))
}

// ---------------------------------------------------------------------------
// Globals.
// ---------------------------------------------------------------------------

export const globalData = (refs: Refs) => {
  const img = imgFor(refs)

  const site: GlobalData<'site'> = {
    legalName: '[Názov právnickej osoby alebo živnostníka]',
    ico: '00000000',
    dic: '0000000000',
    address: {
      building: '[Budova]',
      street: 'Ulica 1',
      zip: '000 00',
      city: 'Mesto',
    },
    phone: { display: '+421 900 000 000', tel: '+421900000000' },
    email: 'info@example.com',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Ulica+1+Mesto',
    // Súradnice sa doplnia v administrácii (používa ich JSON-LD).
    geo: { lat: null, lng: null },
    social: {
      instagram: 'https://www.instagram.com/yourgym/',
      // Prázdne = odkaz sa nezobrazí.
      facebook: '',
      youtube: '',
    },
    instagramHandle: '@yourgym',
    links: { kempy: '', dane: '' },
    navCtaLabel: 'Prvý tréning zdarma',
    footer: {
      copyright: '© Gym Starter · Od roku 2015',
      supportLinkLabel: 'Ďakujeme mestu za podporu',
    },
    seo: {
      defaultTitle: 'Gym Starter — Thajský box',
      titleTemplate: '%s — Gym Starter',
      description: SEO_TEXTS.home,
      ogImage: refs.media('hero-poster.jpg'),
    },
  }

  const home: GlobalData<'home'> = {
    hero: {
      eyebrow: 'Gym Starter · Muay Thai · Mesto · Od septembra 2015',
      title: 'Thajský box.\nOd roku 2015\nv meste.',
      lede: 'Pre deti, mládež aj dospelých. Prvý tréning máš zadarmo, stačí prísť.',
      ctaLabel: 'Prvý tréning zdarma',
      thai: 'มวยไทย',
      bgWord: 'Gym Starter',
      tagLabel: 'Video · tréning · Ulica 1',
      caption: 'Obr. 001 — Tréning v Gym Starter, Ulica 1, Mesto',
      video: refs.media('hero-video.mp4'),
      poster: refs.media('hero-poster.jpg'),
      sideLeft: img('portrait-06.jpg', {
        caption: 'Obr. 014 — Lukáš Baláž',
        position: '50% 28%',
      }),
      sideRight: img('photo-02.jpg', {
        caption: 'Obr. 027 — Nástup · Zápasový večer 2026',
      }),
    },
    story: {
      eyebrow: '01 — Príbeh klubu',
      lead: root(
        paragraph(
          '[Ukážka] V septembri 2015 založili zakladatelia klub, ktorý nemal byť ďalším fitkom.',
        ),
      ),
      follow: root(
        paragraph(
          'Mal byť miestom, kde sa človek naučí ',
          italic('poraziť vlastný strach'),
          '. Tak to platí dodnes.',
        ),
      ),
      facts: [
        { value: '09/2015', label: 'Prvé tréningy v prvej telocvični' },
        { value: '1× mesačne', label: 'Klubový turnaj v našej telocvični' },
        { value: 'Každý vek', label: 'Deti, mládež aj dospelí' },
        { value: '0 €', label: 'Prvý tréning' },
      ],
    },
    chapters: [
      {
        kicker: 'Kapitola 01 / 03',
        sideLabel: 'Tréningy',
        number: '01',
        thaiNumeral: '๑',
        anchor: 'treningy',
        title: 'Tréning',
        text: 'Technika, kondícia a disciplína. Skupiny pre začiatočníkov aj pokročilých, deti aj dospelých. Nikto ťa tu nehodí do ringu prvý deň.',
        layout: 'bg',
        image: img('photo-03.jpg'),
        showWeeklyCount: true,
        showTrainers: false,
        links: [{ label: 'Rozvrh tréningov →', href: '/treningy' }],
      },
      {
        kicker: 'Kapitola 02 / 03',
        sideLabel: 'Tím',
        number: '02',
        thaiNumeral: '๒',
        anchor: 'treneri',
        title: 'Tréneri',
        text: 'Prevedú ťa od prvého postoja až do ringu. Rešpekt k trénerovi je u nás pravidlo číslo dva.',
        layout: 'split',
        image: img('photo-04.jpg', { position: '40% 50%' }),
        showWeeklyCount: false,
        showTrainers: true,
        links: [],
      },
      {
        kicker: 'Kapitola 03 / 03',
        sideLabel: 'Komunita',
        number: '03',
        thaiNumeral: '๓',
        anchor: null,
        title: 'Komunita',
        text: 'Kempy, športové piatky v parku a turnaje doma. Pre mnohých je klub druhý domov.',
        layout: 'bg',
        image: img('photo-05.jpg', { position: '60% 24%' }),
        showWeeklyCount: false,
        showTrainers: false,
        links: [
          { label: 'Muay Thai kempy →', href: '', siteLink: 'kempy' },
          { label: '2 % z daní →', href: '', siteLink: 'dane' },
        ],
      },
    ],
    sheet: {
      eyebrow: '02 — Zo zápasov',
      title: 'Zápasy, ktoré\nsa nezabúdajú.',
      text: '[Ukážka] Zápasové večery, majstrovstvá aj domáci turnaj. Takto vyzerá večer, keď naši zápasníci vystúpia do ringu.',
      link: { label: 'Reportáže zo zápasov →', href: '/blog' },
      frames: (
        [
          ['photo-06.jpg', 'A'],
          ['photo-07.jpg', 'A'],
          ['photo-08.jpg', 'A', '✓ foto večera'],
          ['photo-09.jpg', 'B'],
          ['photo-10.jpg', 'A'],
          ['photo-11.jpg', 'B'],
          ['photo-12.jpg', 'A'],
          ['photo-13.jpg', 'A'],
          ['photo-14.jpg', 'B'],
          ['photo-15.jpg', 'B'],
          ['photo-10.jpg', 'B', '✓ obálka'],
          ['photo-06.jpg', 'A'],
        ] as const
      ).map(([file, ev, tick]) => ({
        photo: img(file),
        event: ev === 'A' ? 'Zápasový večer' : 'Turnaj',
        date: ev === 'A' ? '10/2026' : '2026',
        circled: Boolean(tick),
        tickLabel: tick ?? null,
      })),
    },
    lineup: {
      eyebrow: '03 — Zápasníci klubu',
      title: 'Tím, ktorý ide\ndo ringu.',
      text: '[Ukážka] Zápasníci, ktorí reprezentujú klub na zápasových večeroch, majstrovstvách aj na domácom turnaji.',
    },
    timeline: {
      eyebrow: '04 — Časová os · 6 telocviční, 1 klub',
      title: '2015 → dnes',
    },
    find: {
      eyebrow: '07 — Kde nás nájdete',
      title: 'Ulica 1,\nMesto',
      subtitle: '[Budova], 000 00 Mesto',
      ctaLabel: 'Prvý tréning zdarma',
      navigateLabel: 'Navigovať',
    },
    seo: { title: 'Gym Starter — Thajský box', description: SEO_TEXTS.home },
  }

  const clubRules: GlobalData<'club-rules'> = {
    eyebrow: '05 — Klubový poriadok',
    title: 'Desať pravidiel.\nPre každého.',
    image: img('photo-22.jpg', {
      caption: 'Platí v telocvični aj mimo nej.',
      position: '50% 20%',
    }),
    rules: [
      'Keď prichádzaš do klubu a odchádzaš z neho, nahlas pozdrav každého.',
      'Za každých okolností rešpektuj pokyny trénera alebo toho, kto tréning vedie.',
      'Všetci sme si rovní a sme jeden tím. Agresivitu, povyšovanie ani urážky netolerujeme.',
      'Trénuj čo najčastejšie, s radosťou a naplno.',
      'S akýmkoľvek problémom, na tréningu aj osobným, sa môžeš obrátiť na ktoréhokoľvek trénera.',
      'Dbaj na hygienu po WC aj po tréningu.',
      'V priestoroch klubu udržiavaj čistotu a poriadok.',
      'Príď nás podporiť na všetky podujatia.',
      'Usmerňuj začiatočníkov a pomáhaj im.',
      'V telocvični a jej okolí netolerujeme alkohol, tabak ani drogy.',
    ].map((text) => ({ text })),
  }

  const tournament: GlobalData<'tournament'> = {
    kickerLeft: 'Gym Starter uvádza',
    kickerRight: 'Každý mesiac',
    title: { line1: 'Klubový', accent: 'Muay Thai', line3: 'Turnaj' },
    subtitle: 'Mesačná súťaž pre amatérskych a rekreačných športovcov',
    image: img('photo-14.jpg'),
    stats: [
      { value: '1× mesačne', label: 'Termíny na Instagrame', accent: false },
      { value: 'Free', label: 'Vstupné', accent: true },
      { value: 'Ulica 1', label: 'Mesto', accent: false },
    ],
    stubText: 'Vstup pre divákov zadarmo',
    formLabel: 'Formulár na prihlásenie zápasníka →',
    // URL formulára doplní majiteľ webu. Prázdne = odkaz sa nezobrazí.
    formUrl: '',
  }

  const quizResult = (name: string, desc: string) => ({
    name,
    desc,
    when: '[Dni a čas tréningu]',
    trainings: [],
  })

  const quiz: GlobalData<'quiz'> = {
    eyebrow: '06 — Nájdi svoj tréning',
    title: 'Tri otázky.\nJedna skupina.',
    questions: [
      {
        key: 'age',
        label: 'Kto bude trénovať?',
        options: [
          { key: 'deti', label: 'Dieťa' },
          { key: 'mladez', label: 'Junior' },
          { key: 'dospely', label: 'Dospelý' },
        ],
      },
      {
        key: 'lvl',
        label: 'Skúsenosti s bojovými športmi',
        options: [
          { key: 'nula', label: 'Úplný začiatok' },
          { key: 'trochu', label: 'Mám skúsenosti' },
          { key: 'zapasy', label: 'Chcem zápasiť' },
        ],
      },
      {
        key: 'goal',
        label: 'Čo chceš získať',
        options: [
          { key: 'kondicia', label: 'Kondícia' },
          { key: 'sebavedomie', label: 'Sebavedomie' },
          { key: 'sutaz', label: 'Súťaž' },
        ],
      },
    ],
    hint: 'Odpovedz na {otazky} a ukážeme ti skupinu a termín prvého tréningu zadarmo.',
    resultKicker: 'Odporúčame',
    results: {
      deti: quizResult(
        'Deti',
        'Hravý tréning techniky, koordinácie a disciplíny pod dohľadom trénera.',
      ),
      juniori: quizResult(
        'Juniori',
        'Technika, kondícia a prvé sparingy pre mládež. Cesta k turnaju je otvorená.',
      ),
      pokrocili: quizResult(
        'Pokročilí a zápasníci',
        'Sparingy, príprava na klubový turnaj a ďalšie zápasy.',
      ),
      zaciatocnici: quizResult(
        'Začiatočníci',
        'Základy postoja, úderov, kopov a kolien. Ideálne na prvý tréning zadarmo.',
      ),
    },
    ctaLabel: 'Vybrať prvý tréning zdarma',
    resetLabel: 'Začať znova',
  }

  const citySupport: GlobalData<'city-support'> = {
    label: 'Podpora',
    title: 'Ďakujeme mestu',
    amount: 100,
    year: 2026,
    lead: 'za finančnú podporu vo výške {suma} € v roku {rok}.',
    text: '[Ukážka] Túto sumu sme použili na kúpu vybavenia, ktoré využívame na športových piatkoch a kempoch.',
    logo: refs.media('logo-partner.png'),
  }

  const steps = (...texts: string[]) => texts.map((text) => ({ text }))

  const directions: GlobalData<'directions'> = {
    kicker: 'Ako sa k nám dostanete',
    title: 'Cesta do gymu',
    caption: 'Mapka je ilustračná, nie v mierke.',
    mapsButtonLabel: 'Otvoriť v Mapách',
    modes: {
      mhd: {
        label: 'MHD',
        steps: steps(
          '[Ukážka] Vystúp na zastávke [názov zastávky].',
          '[Ukážka] Prejdi po chodníku k [orientačný bod].',
          '[Ukážka] Za ním vojdi pešo do areálu.',
          '[Ukážka] Choď po ceste k budove. Vchod do klubu je na strane otočenej k [orientačný bod].',
        ),
      },
      peso: {
        label: 'Pešo',
        steps: steps(
          '[Ukážka] Choď po ulici smerom k zastávke.',
          '[Ukážka] Pokračuj k [orientačný bod].',
          '[Ukážka] Za ním vojdi do areálu.',
          '[Ukážka] Choď po ceste k budove. Vchod do klubu je na strane otočenej k [orientačný bod].',
        ),
      },
      auto: {
        label: 'Autom',
        steps: steps(
          '[Ukážka] Choď po ulici k [orientačný bod].',
          '[Ukážka] Pri ňom odboč do areálu vjazdom z ulice.',
          '[Ukážka] Pokračuj popri budove až na koniec cesty a zaparkuj. [Podmienky parkovania overí klub.]',
          '[Ukážka] Od auta je to pár krokov ku vchodu do klubu.',
        ),
      },
    },
  }

  const trainingsPage: GlobalData<'trainings-page'> = {
    hero: {
      crumb: 'Tréningy',
      thai: 'ฝึกซ้อม',
      title: 'Tréningy',
      lede: 'Pre všetky vekové kategórie. Ženy aj muži, bez ohľadu na to, akú máš dnes kondíciu a silu.',
      primaryLabel: 'Pozrieť rozvrh',
      secondaryLabel: 'Prvý tréning zdarma',
      image: img('photo-01.jpg', {
        alt: 'Tréning na lapy medzi vrecami',
        caption: 'Obr. 101 — Tréning na lapy, Ulica 1',
        position: '40% 50%',
      }),
    },
    groups: {
      eyebrow: '01 — Skupiny',
      title: 'Nájdi svoju skupinu',
      text: 'Ak nevieš, kam patríš, začni kurzom pre začiatočníkov. Tréner ťa potom posunie ďalej.',
    },
    schedule: {
      eyebrow: '02 — Rozvrh',
      title: 'Týždeň v gyme',
      validLabel: 'Platný od 09/2026',
      note: 'Rozvrh sa môže počas sviatkov a turnajov meniť. Aktuálne zmeny dávame na Instagram.',
    },
    closures: [],
    rounds: {
      eyebrow: '03 — Priebeh tréningu',
      title: 'Štyri kolá',
      text: 'Každý tréning má rovnakú stavbu. Vieš, čo ťa čaká, aj keď prídeš prvýkrát.',
      items: [
        {
          photo: img('photo-21.jpg', {
            alt: 'Rozcvička, kliky medzi vrecami',
          }),
          title: 'Rozcvička',
          text: 'Asi 10 minút ľahkých cvikov na celé telo spolu s dychovými cvičeniami.',
        },
        {
          photo: img('photo-03.jpg', { alt: 'Technika na lapách' }),
          title: 'Technika',
          text: 'Presný nácvik techník na lapách a vreciach, práca vo dvojici a potom sila s vlastnou váhou a činkami.',
        },
        {
          photo: img('photo-20.jpg', { alt: 'Sparing v ringu' }),
          title: 'Sparing a klinč',
          text: 'Techniky v zápasovej forme, ale len na zhruba 20 % sily, aby sa nikto nezranil.',
        },
        {
          photo: img('photo-23.jpg', { position: '60% 50%' }),
          title: 'Strečing',
          text: 'Uvoľnenie svalov a upokojenie tela cez dych. Domov odchádzaš unavený, nie zničený.',
        },
      ],
    },
    firstVisit: {
      eyebrow: '05 — Prvý tréning',
      title: 'Prídeš prvýkrát?',
      bringTitle: 'Čo si zobrať',
      bring: steps(
        'Pohodlné športové oblečenie, napríklad tričko a šortky.',
        'Fľašu s vodou a uterák.',
        '[Rukavice a bandáže: požičiame na prvý tréning? Doplní klub.]',
        'Príď o pár minút skôr, nech sa stihneš prezliecť. Tréner ti všetko ukáže.',
      ),
      findTitle: 'Ako nás nájdeš',
      find: [
        { letter: 'A', text: '[Budova], Ulica 1, Mesto.' },
        { letter: 'B', text: 'MHD: zastávka [názov], do areálu pešo.' },
        {
          letter: 'C',
          text: 'Autom: vjazd z ulice, pri [orientačný bod].',
        },
        {
          letter: 'D',
          text: 'Vchod do gymu je na strane budovy otočenej k [orientačný bod].',
          linkLabel: 'Pozri mapku',
          linkHref: '/#mapa',
        },
      ],
    },
    faq: {
      eyebrow: '06 — Otázky',
      title: 'Časté otázky',
      items: [
        {
          q: 'Musím mať kondíciu, aby som mohol začať?',
          a: 'Nie. Tréningy sú postavené tak, aby sa zapojili ženy aj muži v akomkoľvek veku, bez ohľadu na aktuálnu kondíciu a silu. Kondíciu si vybuduješ práve tu.',
          open: true,
        },
        {
          q: 'Je sparing bezpečný?',
          a: 'Sparing a klinč trénujeme na zhruba 20 % sily. Cieľom je nacvičiť techniku v zápasovej situácii, nie sa zraniť.',
          open: false,
        },
        {
          q: 'Od koľkých rokov môžu trénovať deti?',
          a: 'Máme dve detské skupiny: deti do 9 rokov a deti od 10 do 12 rokov. [Spodnú vekovú hranicu doplní klub.]',
          open: false,
        },
        {
          q: 'Musím sa na prvý tréning prihlasovať?',
          a: 'Nie. Vyber si tréning, príď o pár minút skôr a povedz trénerovi, že si tu prvýkrát. Prvý tréning je zadarmo.',
          open: false,
        },
      ],
    },
    cta: {
      kicker: 'Prvý tréning',
      title: 'Zadarmo. Stačí prísť.',
      primaryLabel: 'Vybrať prvý tréning',
    },
    seo: { title: SEO_TEXTS.trainingsTitle, description: SEO_TEXTS.trainings },
  }

  const pricing: GlobalData<'pricing'> = {
    eyebrow: '04 — Cenník',
    title: 'Vstupenky',
    text: 'Ceny a podmienky doplní klub. Prvý tréning ostáva zadarmo.',
    tickets: [
      {
        no: 'Vstup č. 001',
        title: 'Prvý tréning',
        price: '0 €',
        desc: 'Zadarmo a bez záväzkov. Stačí sa ozvať.',
        stubLeft: 'Gym Starter',
        stubRight: 'Zdarma',
        highlight: true,
      },
      {
        no: 'Vstup č. 002',
        title: 'Jednorazový vstup',
        price: '[cena]',
        desc: '[Podmienky jednorazového vstupu.]',
        stubLeft: 'Gym Starter',
        stubRight: '1 tréning',
        highlight: false,
      },
      {
        no: 'Vstup č. 003',
        title: 'Mesačná permanentka',
        price: '[cena]',
        desc: '[Neobmedzene alebo počet vstupov.]',
        stubLeft: 'Gym Starter',
        stubRight: '30 dní',
        highlight: false,
      },
      {
        no: 'Vstup č. 004',
        title: 'Deti mesačne',
        price: '[cena]',
        desc: '[Podmienky pre detské skupiny.]',
        stubLeft: 'Gym Starter',
        stubRight: '30 dní',
        highlight: false,
      },
    ],
  }

  const firstTraining: GlobalData<'first-training'> = {
    crumb: 'Prvý tréning',
    thai: 'ทดลองเรียน',
    title: 'Prvý tréning je na nás.',
    lede: 'Bez registrácie a bez platenia. Vyber si tréning, príď o pár minút skôr a povedz trénerovi, že si tu prvýkrát.',
    image: img('photo-01.jpg', {
      alt: 'Tréning na lapy v Gym Starter',
      caption: 'Obr. 031 — Prvé kolo na lapy',
      position: '40% 50%',
    }),
    askLabel: 'Máš otázku? Zavolaj.',
    stepWho: 'Kto ide trénovať?',
    stepWhen: 'Kedy prídeš?',
    stepDone: 'Hotovo, stačí prísť',
    who: [
      { key: 'adult', label: 'Ja', sub: '15+ · úplný začiatočník aj pokročilý' },
      { key: 'zena', label: 'Ženský tréning', sub: 'Len pre ženy · utorok a štvrtok' },
      { key: 'kid9', label: 'Dieťa do 9 rokov', sub: 'Detská skupina · utorok a štvrtok' },
      { key: 'kid12', label: 'Dieťa 10 – 12 rokov', sub: 'Detská skupina · pondelok a streda' },
    ],
    hint: 'Najprv vyber, kto ide trénovať. Ukážeme ti najbližšie termíny.',
    emptyText: 'V najbližších dňoch nie je vhodný termín. Zavolaj nám a dohodneme sa.',
    doneTitle: 'Vidíme sa {den}.',
    ticket: {
      label: 'Prvý tréning',
      dateLabel: 'Dátum',
      timeLabel: 'Začiatok',
      placeLabel: 'Kde',
      place: 'Ulica 1',
      stubLeft: 'Vstup: zadarmo',
      stubRight: 'Príď o 10 minút skôr',
    },
    bring: steps(
      'Športové oblečenie, napríklad tričko a šortky.',
      'Fľaša s vodou a uterák.',
      'Pri vchode povedz, že si tu prvýkrát. Tréner ti všetko ukáže.',
    ),
    buttons: { calendar: 'Pridať do kalendára', directions: 'Ako sa k nám dostanem' },
    ics: {
      summary: 'Prvý tréning – {nazov} (Gym Starter)',
      location: 'Gym Starter, [Budova], Ulica 1, Mesto',
      description: 'Prvý tréning je zadarmo. Zober si športové oblečenie, vodu a uterák.',
    },
    seo: { title: SEO_TEXTS.firstTrainingTitle, description: SEO_TEXTS.firstTraining },
  }

  const blogPage: GlobalData<'blog-page'> = {
    hero: {
      crumb: 'Blog',
      thai: 'ข่าวสาร',
      title: 'Blog',
      lede: 'Reportáže zo zápasov, novinky z telocvične a rady pre tých, ktorí s thajským boxom len začínajú.',
    },
    featuredPost: null,
    featuredLinkLabel: 'Čítať reportáž →',
    allTitle: 'Všetky články',
    emptyText: 'V tejto kategórii zatiaľ nič nie je.',
    ig: { kicker: 'Najrýchlejšie novinky', buttonLabel: 'Sledovať na Instagrame' },
    articleCta: {
      kicker: 'Chceš raz zápasiť aj ty?',
      title: 'Začni prvým tréningom zadarmo.',
      primaryLabel: 'Prvý tréning zdarma',
      secondaryLabel: 'Pozrieť rozvrh',
    },
    relatedHeadings: {
      zapasy: 'Ďalšie zo zápasov',
      turnaj: 'Ďalšie z turnaja',
      trening: 'Ďalšie o tréningu',
      klub: 'Ďalšie z klubu',
    },
    seo: { title: SEO_TEXTS.blogTitle, description: SEO_TEXTS.blog },
  }

  return {
    site,
    home,
    'club-rules': clubRules,
    tournament,
    quiz,
    'city-support': citySupport,
    directions,
    'trainings-page': trainingsPage,
    pricing,
    'first-training': firstTraining,
    'blog-page': blogPage,
  } satisfies { [S in GlobalSlug]?: GlobalData<S> }
}

// ---------------------------------------------------------------------------
// Landing stránky z blokov: ukážka, všetky texty sú [placeholdery]. Majiteľ ich prepíše
// alebo stránku zmaže.
// ---------------------------------------------------------------------------

export const PAGE_SEED_TITLE = 'Ukážková stránka'

export const pageData = (refs: Refs): RequiredDataFromCollectionSlug<'pages'>[] => {
  const img = imgFor(refs)
  return [
    {
      title: PAGE_SEED_TITLE,
      slug: toSlug(PAGE_SEED_TITLE),
      _status: 'published' as const,
      layout: [
        {
          blockType: 'pageHeader',
          crumb: '[Názov akcie doplní klub]',
          title: '[Nadpis akcie\ndoplní klub]',
          lede: '[Krátky úvod doplní klub: pre koho je akcia, kedy a kde.]',
          buttons: [
            { label: '[Tlačidlo doplní klub]', href: '/prvy-trening' },
            { label: '[Druhé tlačidlo doplní klub]', href: '/treningy#rozvrh' },
          ],
          image: img('photo-03.jpg'),
        },
        {
          blockType: 'text',
          eyebrow: '[01 — Názov sekcie doplní klub]',
          title: '[Nadpis sekcie doplní klub]',
          content: root(
            paragraph('[Text sekcie doplní klub.]'),
            heading('[Podnadpis doplní klub]'),
            paragraph('[Ďalší odsek doplní klub.]'),
          ),
        },
        {
          blockType: 'ctaBand',
          kicker: '[Horný popis doplní klub]',
          title: '[Výzvu na konci\nstránky doplní klub]',
          buttons: [{ label: '[Tlačidlo doplní klub]', href: '/prvy-trening' }],
        },
      ],
    },
  ]
}
