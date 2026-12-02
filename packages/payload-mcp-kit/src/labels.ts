import type { McpKitLabels } from './types'

/** Slovenské defaulty textov balíka. */
export const defaultMcpLabels: McpKitLabels = {
  keysSingular: 'Prístup pre AI',
  keysPlural: 'Prístupy pre AI',
  keysDescription:
    'Kľúče, cez ktoré Claude alebo ChatGPT upravuje obsah webu s právami svojho používateľa. Zmazaním kľúča sa prístup okamžite odoberie.',
  keySource: 'Pôvod',
  keySourceManual: 'Vytvorený ručne',
  keySourceOauth: 'Pripojenie z aplikácie',
  keyUser: 'Používateľ',
  keyUserDescription: 'AI pracuje s právami tohto používateľa.',
  keyLabel: 'Názov',
  keyLabelDescription: 'Napr. „Claude Code – notebook“.',
  keyDescription: 'Poznámka',
  operations: { find: 'Čítať', create: 'Vytvárať', update: 'Upravovať', delete: 'Mazať' },
  toolsGroup: 'Nástroje',
  tools: {
    readRichText: 'Čítať texty (Markdown)',
    writeRichText: 'Upravovať texty (Markdown)',
    describeFields: 'Zisťovať polia a bloky',
    patchFields: 'Upravovať hodnoty a bloky',
    locate: 'Hľadať texty na webe',
    uploadMediaFromUrl: 'Nahrávať fotky z URL',
  },
  authorizeTitle: '{client} chce prístup k webu {domain}',
  authorizeText:
    'Bude môcť čítať a upravovať obsah webu, nahrávať fotky a zmeny hneď publikovať. Mazať ani spravovať používateľov nemôže. Prístup kedykoľvek odoberieš v administrácii v časti Prístupy pre AI.',
  authorizeAccount: 'S právami účtu {email}',
  authorizeAllow: 'Povoliť',
  authorizeDeny: 'Zrušiť',
  authorizeInvalidTitle: 'Neplatná žiadosť o prístup',
  authorizeInvalidText:
    'Odkaz je neúplný alebo neplatný. Pripoj aplikáciu znova. Detail: {reason}.',
  oauthKeyLabel: '{client} · {date}',
}

export const resolveMcpLabels = (labels?: Partial<McpKitLabels>): McpKitLabels => ({
  ...defaultMcpLabels,
  ...labels,
  operations: { ...defaultMcpLabels.operations, ...labels?.operations },
  tools: { ...defaultMcpLabels.tools, ...labels?.tools },
})
