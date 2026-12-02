import {
  BlocksFeature,
  BoldFeature,
  HeadingFeature,
  InlineToolbarFeature,
  ItalicFeature,
  LinkFeature,
  OrderedListFeature,
  ParagraphFeature,
  UnorderedListFeature,
  lexicalEditor,
} from '@payloadcms/richtext-lexical'

import { kitField } from '@gym-cms/admin-kit'

import { postBlocks } from '@/blocks'

/** Krátky text s kurzívou (príbeh klubu: „poraziť vlastný strach“). */
export const inlineEditor = lexicalEditor({
  features: () => [ParagraphFeature(), ItalicFeature(), BoldFeature(), InlineToolbarFeature()],
})

/**
 * Spoločné funkcie textu článku aj bloku Text: H2, odstavec, kurzíva/tučné, odkaz, zoznamy.
 * Admin ako dokument: bez pevnej lišty — typ odseku a vkladanie cez `/`
 * menu, formátovanie cez plávajúcu lištu nad výberom.
 */
const textFeatures = (linkTo: Array<'posts' | 'pages'>) => [
  ParagraphFeature(),
  HeadingFeature({ enabledHeadingSizes: ['h2'] }),
  BoldFeature(),
  ItalicFeature(),
  LinkFeature({ enabledCollections: linkTo }),
  UnorderedListFeature(),
  OrderedListFeature(),
  InlineToolbarFeature(),
]

/** Text článku: `textFeatures` + bloky galéria/citát/výsledky. */
export const postEditor = lexicalEditor({
  features: () => [
    ...textFeatures(['posts']),
    BlocksFeature({ blocks: kitField.blocks(postBlocks) }),
  ],
})

/**
 * Blok „Text“ na landing stránke: ako text článku, bez blokov (galéria a ďalšie sú
 * samostatné bloky stránky) a s odkazmi aj na Stránky.
 */
export const pageTextEditor = lexicalEditor({ features: () => textFeatures(['posts', 'pages']) })
