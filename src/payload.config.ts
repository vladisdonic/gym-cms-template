import { postgresAdapter } from '@payloadcms/db-postgres'
import { resendAdapter } from '@payloadcms/email-resend'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { sk } from '@payloadcms/translations/languages/sk'
import { adminKit } from '@gym-cms/admin-kit'
import { mcpKit } from '@gym-cms/mcp'
import path from 'path'
import { buildConfig } from 'payload'
import sharp from 'sharp'
import { fileURLToPath } from 'url'

import { isAdmin } from './access'
import { Fighters } from './collections/Fighters'
import { postBlocks } from './blocks'
import { pageBlocks } from './blocks/page'
import { Media } from './collections/Media'
import { Pages } from './collections/Pages'
import { Posts } from './collections/Posts'
import { ScheduleSlots } from './collections/ScheduleSlots'
import { TimelineEntries } from './collections/TimelineEntries'
import { Trainers } from './collections/Trainers'
import { Trainings } from './collections/Trainings'
import { Users } from './collections/Users'
import { globals } from './globals'
import {
  imagesWithoutCaption,
  slotsEndingSoon,
  slotsWithoutTrainer,
} from './components/admin/waiting'
import { revalidateSite } from './hooks/revalidateSite'
import { ADMIN } from './lib/copy'
import { landingPath } from './lib/pages'
import { articlePath, livePreviewPath, PAGE_PREVIEW_PATHS, PREVIEW_PAGES } from './lib/preview'
import { TIME_ZONE } from './lib/schedule'
import { SERP_PREVIEW } from './lib/seo'
import { r2Storage } from './plugins/r2Storage'
import { guardSignedUploads } from './plugins/uploadGuard'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  serverURL: process.env.NEXT_PUBLIC_SITE_URL || '',
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
    meta: {
      titleSuffix: ' · Gym Starter',
      // Bez tohto Payload pridá vlastné payload-favicon-{light,dark}.png a prebijú favicon webu
      // (favicon.ico doplní Next sám zo src/app).
      icons: [
        { rel: 'icon', url: '/icon.png', type: 'image/png', sizes: '512x512' },
        { rel: 'apple-touch-icon', url: '/apple-icon.png' },
      ],
    },
  },
  i18n: {
    supportedLanguages: { sk },
    fallbackLanguage: 'sk',
    // Tlačidlo pod poľom opakovania a blokmi: „+ Štítok“, „+ Vstupenka“ (ikona + je v kite);
    // „Pridať {{label}}“ by pri ženskom rode skloňovalo zle.
    translations: { sk: { fields: { addLabel: '{{label}}' } } },
  },
  collections: [
    Trainings,
    ScheduleSlots,
    Trainers,
    Fighters,
    TimelineEntries,
    Posts,
    Pages,
    Media,
    Users,
  ],
  globals,
  // Bloky landing stránok: definované raz, pole `pages.layout` ich odkazuje (`blockReferences`).
  blocks: pageBlocks,
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  // Frontend číta cez Local API.
  graphQL: { disable: true },
  db: postgresAdapter({
    pool: {
      connectionString: process.env.DATABASE_URL || '',
    },
    migrationDir: path.resolve(dirname, 'migrations'),
  }),
  // Bez RESEND_API_KEY Payload použije konzolový adapter (e-maily sa len vypíšu do logu).
  email: process.env.RESEND_API_KEY
    ? resendAdapter({
        apiKey: process.env.RESEND_API_KEY,
        defaultFromAddress: 'web@example.com',
        defaultFromName: 'Gym Starter',
      })
    : undefined,
  sharp,
  plugins: [
    r2Storage,
    // Až po r2Storage: obalí jeho endpoint podpisu priameho uploadu (typ súboru pred R2 úložiskom).
    guardSignedUploads(ADMIN.uploadType),
    // Vzhľad adminu (obsah ako dokument). Ikona je aj značka
    // na prihlásení.
    adminKit({
      // Akcent a písmo nadpisov adminu
      accent: '#2F5BEA',
      titleFont: 'inter',
      brand: {
        name: ADMIN.brandName,
        domain: 'example.com',
        icon: { src: '/icon.png', alt: ADMIN.iconAlt },
      },
      nav: {
        icons: {
          'schedule-slots': 'calendar',
          trainings: 'bolt',
          trainers: 'users',
          fighters: 'trophy',
          'timeline-entries': 'history',
          posts: 'article',
          pages: 'doc',
          media: 'image',
          users: 'user',
          site: 'sliders',
          home: 'home',
          'club-rules': 'doc',
          tournament: 'trophy',
          quiz: 'tag',
          'city-support': 'link',
          directions: 'link',
          'trainings-page': 'calendar',
          pricing: 'money',
          'first-training': 'bolt',
          'blog-page': 'doc',
          'payload-mcp-api-keys': 'link',
        },
        order: [
          'schedule-slots',
          'trainings',
          'trainers',
          'fighters',
          'timeline-entries',
          // Stránky webu v poradí menu webu, kolekcia ďalších stránok na konci
          'home',
          'trainings-page',
          'first-training',
          'pricing',
          'blog-page',
          'pages',
        ],
        // Globaly v troch priečinkoch Obsahu; stav otvorenia si panel pamätá.
        folders: {
          [ADMIN.groups.pages]: { icon: 'doc', in: ADMIN.groups.content },
          [ADMIN.groups.aboutClub]: { icon: 'folder', in: ADMIN.groups.content },
          [ADMIN.groups.events]: { icon: 'trophy', in: ADMIN.groups.content },
        },
        footer: ['site', 'users', 'payload-mcp-api-keys'],
        hideCounts: ['media'],
        // Tlačidlo Hľadať otvorí paletu príkazov (command).
        search: true,
      },
      // Stav a dátumy v bočnom paneli; článok a stránka ako dokument (titulok, úvodný odstavec,
      // text alebo bloky v stĺpci, adresa pod titulkom), ⌘\ prepína náhľad.
      edit: {
        panel: true,
        writing: { posts: { lead: 'lead', cover: 'cover', url: { prefix: 'blog/' } }, pages: true },
      },
      // Panel dokumentu: záložka SEO s náhľadom v Googli.
      panel: { seo: SERP_PREVIEW },
      // Použité na webe: fotka, tréner, tréning; termíny rozvrhu ako jeden riadok.
      usage: {
        collections: ['media', 'trainers', 'trainings'],
        group: [{ collection: 'schedule-slots', label: ADMIN.usageSlots }],
        richTextBlocks: postBlocks,
      },
      // Publikovať = dialóg s kontrolou a zmenami oproti webu.
      publish: {
        collections: {
          posts: { ...ADMIN.publish.posts, url: { prefix: 'blog/' } },
          pages: ADMIN.publish.pages,
        },
      },
      // Zoznam verzií po dňoch; dni a časy v pásme klubu.
      versions: { timeZone: TIME_ZONE },
      // ⌘K: hľadanie v obsahu klubu; akcie = rýchle akcie prehľadu.
      command: {
        collections: [
          'posts',
          'pages',
          'trainings',
          'trainers',
          'fighters',
          'schedule-slots',
          'timeline-entries',
        ],
        newLabels: ADMIN.newRecord,
      },
      // Prázdne zoznamy s akciou
      empty: { collections: ADMIN.emptyLists },
      // Klávesové skratky (10.10): `?` prehľad; G + písmeno a N si každý zapína sám.
      shortcuts: {
        goTo: {
          home: 'p',
          'schedule-slots': 'r',
          trainings: 't',
          trainers: 'e',
          fighters: 'z',
          'timeline-entries': 'h',
          posts: 'c',
          pages: 's',
          media: 'm',
          site: 'w',
        },
      },
      dashboard: {
        siteUrl: '/',
        timeZone: TIME_ZONE,
        labels: { search: ADMIN.search },
        quickActions: [
          { ...ADMIN.quickActions.newPost, collection: 'posts', icon: 'article' },
          { ...ADMIN.quickActions.newPage, collection: 'pages', icon: 'doc' },
          { ...ADMIN.quickActions.schedule, collection: 'schedule-slots', action: 'list' },
          { ...ADMIN.quickActions.pricing, global: 'pricing' },
          { ...ADMIN.quickActions.media, collection: 'media', icon: 'upload' },
        ],
        recent: {
          collections: [
            'posts',
            'pages',
            'schedule-slots',
            'trainings',
            'trainers',
            'fighters',
            'timeline-entries',
          ],
          globals: globals.map((g) => g.slug),
          limit: 3,
        },
        // „Čaká na teba“: koncepty, termíny bez trénera, končiaci rozvrh, fotky bez popisky
        todo: [
          {
            ...ADMIN.todo.postDrafts,
            collection: 'posts',
            where: { _status: { equals: 'draft' } },
            tone: 'warn',
          },
          {
            ...ADMIN.todo.pageDrafts,
            collection: 'pages',
            where: { _status: { equals: 'draft' } },
            tone: 'warn',
          },
          {
            ...ADMIN.todo.slotsNoTrainer,
            collection: 'schedule-slots',
            where: slotsWithoutTrainer,
            tone: 'warn',
          },
          {
            ...ADMIN.todo.slotsEnding,
            collection: 'schedule-slots',
            where: slotsEndingSoon,
            tone: 'info',
          },
          {
            ...ADMIN.todo.imagesNoCaption,
            collection: 'media',
            where: imagesWithoutCaption,
            tone: 'neutral',
          },
        ],
        widgets: [{ path: '/components/admin/TodaySchedule#TodaySchedule' }],
      },
      // Zoznamy: články ako galéria s rýchlym náhľadom, prepínač na tabuľku.
      list: {
        gallery: {
          posts: {
            image: 'cover.image',
            category: 'category',
            date: 'publishedAt',
            excerpt: 'excerpt',
            author: 'author',
            url: { field: 'slug', prefix: 'blog/' },
            timeZone: TIME_ZONE,
          },
        },
        // Filtre dátumov („tento mesiac“) v pásme klubu.
        timeZone: TIME_ZONE,
        // Poradie ťahaním: hooky počas transakcie web nerevalidujú, raz až po commite
        // (inak by sa stránka pregenerovala zo starého poradia).
        reorder: {
          context: { disableRevalidate: true },
          afterCommit: (req) => revalidateSite(req.payload.logger),
        },
        // Pracovná plocha: akcie riadku, peek, filtre, pohľady.
        workspace: {
          posts: {
            peek: ['category', 'publishedAt', 'featured', 'author'],
            bulk: { category: 'category', duplicate: true },
            // Predvolené záložky pre všetkých; vlastné si každý uloží sám (preferences).
            views: [
              { id: 'all', label: ADMIN.listViews.all, filters: [] },
              {
                id: 'published',
                label: ADMIN.listViews.published,
                filters: [{ field: '_status', op: 'is', value: 'published' }],
              },
              {
                id: 'drafts',
                label: ADMIN.listViews.drafts,
                filters: [{ field: '_status', op: 'is', value: 'draft' }],
              },
              {
                id: 'this-month',
                label: ADMIN.listViews.thisMonth,
                filters: [{ field: 'publishedAt', op: 'this_month' }],
              },
            ],
          },
          trainers: { peek: ['role', 'fighter'], reorder: 'order' },
          fighters: { peek: ['number', 'tag', 'active'], reorder: 'order' },
          'timeline-entries': { reorder: 'order' },
          trainings: {
            peek: ['category', 'showInGroups'],
            bulk: { category: 'category' },
            reorder: 'order',
          },
        },
      },
      // Neon Free uspí DB po 5 min bez dotazu (prvý dotaz ~1 s): pri návrate editora po 4 min
      // bez načítania stránky ju admin na pozadí zobudí, kým klikne.
      warmup: true,
      // Živý náhľad (A4): články sa obnovia po autosave konceptu, stránky (globaly bez
      // draftov) po uložení. Iframe beží na doméne adminu (relatívne URL z preview.ts).
      livePreview: {
        url: livePreviewPath,
        collections: ['posts', 'pages'],
        globals: PREVIEW_PAGES,
      },
    }),
    // MCP pre Claude a ChatGPTposledný, aby videl všetky kolekcie.
    // Zapína sa MCP_ENABLED=true, kolekcia kľúčov je v schéme vždy.
    mcpKit({
      name: ADMIN.mcp.name,
      instructions: ADMIN.mcp.instructions,
      adminGroup: ADMIN.groups.settings,
      isAdmin,
      // e2e: upload_media_from_url z lokálneho dev servera (v produkcii sa ignoruje)
      allowHosts: process.env.MCP_ALLOW_HOSTS?.split(',').filter(Boolean),
      // locate: adresa webu → dokument (rovnaké cesty ako náhľad, src/lib/preview.ts).
      routes: {
        collections: { posts: articlePath(':slug'), pages: landingPath(':slug') },
        globals: PAGE_PREVIEW_PATHS,
      },
    }),
  ],
})
