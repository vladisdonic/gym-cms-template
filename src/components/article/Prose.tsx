import type {
  DefaultNodeTypes,
  SerializedAutoLinkNode,
  SerializedBlockNode,
  SerializedLinkNode,
} from '@payloadcms/richtext-lexical'
import { type JSXConvertersFunction, RichText } from '@payloadcms/richtext-lexical/react'
import Link from 'next/link'
import React from 'react'

import { FieldArea } from '@/components/ui/FieldArea'
import { Tag } from '@/components/ui/Tag'
import type { FieldFn } from '@/lib/fieldFocus'
import { pageHref } from '@/lib/links'
import { articlePath } from '@/lib/preview'
import type { GalleryBlock, Post, PullQuoteBlock, ResultsBlock } from '@/payload-types'

import { Gallery } from './blocks/Gallery'
import { PullQuote } from './blocks/PullQuote'
import { Results } from './blocks/Results'

type NodeTypes =
  DefaultNodeTypes | SerializedBlockNode<GalleryBlock | PullQuoteBlock | ResultsBlock>

/**
 * Interný odkaz na článok alebo landing stránku (LinkFeature `enabledCollections`, depth 2 → slug).
 * Nedostupný článok → zoznam článkov; nepublikovaná stránka → null (text bez odkazu, rovnako ako
 * tlačidlá cez `pageHref`).
 */
const internalHref = (node: SerializedLinkNode | SerializedAutoLinkNode): string | null => {
  const doc = node.fields.doc
  if (doc?.relationTo === 'pages') return pageHref(doc.value)
  if (doc && typeof doc.value === 'object') {
    const slug = doc.value.slug
    if (typeof slug === 'string' && slug) return articlePath(slug)
  }
  return '/blog'
}

const linkConverter = ({
  node,
  nodesToJSX,
}: {
  node: SerializedLinkNode | SerializedAutoLinkNode
  nodesToJSX: (args: { nodes: SerializedLinkNode['children'] }) => React.ReactNode[]
}) => {
  const children = nodesToJSX({ nodes: node.children })
  const internal = node.fields.linkType === 'internal'
  const href = internal ? internalHref(node) : (node.fields.url ?? '').trim()
  if (href === null) return <>{children}</>
  const newTab = node.fields.newTab
    ? { target: '_blank', rel: 'noopener noreferrer' }
    : { rel: internal ? undefined : 'noopener' }
  if (internal || href.startsWith('/')) {
    return (
      <Link href={href} {...newTab}>
        {children}
      </Link>
    )
  }
  return (
    <a href={href || undefined} {...newTab}>
      {children}
    </a>
  )
}

/**
 * Lexical → JSX: H2 v nadpisovom písme Kanit (`fs-d52`, margin v article.css),
 * odstavec, kurzíva/tučné (default), odkaz, zoznamy (default). Prázdne odstavce (Enter navyše
 * v editore) sa nevykreslia. Bez blokov: blok „Text“ landing stránky.
 */
export const textConverters: JSXConvertersFunction<DefaultNodeTypes> = ({ defaultConverters }) => ({
  ...defaultConverters,
  paragraph: ({ node, nodesToJSX }) => {
    const children = nodesToJSX({ nodes: node.children })
    return children.length ? <p>{children}</p> : null
  },
  heading: ({ node, nodesToJSX }) => (
    <h2 className="d fs-d52">{nodesToJSX({ nodes: node.children })}</h2>
  ),
  link: linkConverter,
  autolink: linkConverter,
})

/** Text článku: `textConverters` + bloky galéria/citát/výsledky. */
const converters: JSXConvertersFunction<NodeTypes> = (args) => ({
  ...textConverters(args),
  blocks: {
    gallery: ({ node }) => <Gallery items={node.fields.items} />,
    pullQuote: ({ node }) => <PullQuote quote={node.fields.quote} cite={node.fields.cite} />,
    results: ({ node }) => <Results rows={node.fields.rows} />,
  },
})

/**
 * Text článku `.prose`: úvodný odstavec s iniciálou (`posts.lead`,
 * prázdne = perex), obsah z Lexical a štítky.
 */
export function Prose({ post, field }: { post: Post; field?: FieldFn }) {
  const ownLead = post.lead?.trim()
  const lead = ownLead || post.excerpt
  const tags = (post.tags ?? []).filter((t) => t.label?.trim())
  return (
    <article className="prose">
      {lead && (
        // Prázdny úvodný odstavec = perex → klik v náhľade otvorí pole, z ktorého text je.
        <p className="lead" {...field?.(ownLead ? 'lead' : 'excerpt')}>
          {lead}
        </p>
      )}
      {post.content && (
        <FieldArea field={field?.('content')}>
          <RichText data={post.content} converters={converters} disableContainer />
        </FieldArea>
      )}
      {tags.length > 0 && (
        <div className="grp-tags art-tags" {...field?.('tags')}>
          {tags.map((t, i) => (
            <Tag key={t.id ?? i}>{t.label}</Tag>
          ))}
        </div>
      )}
    </article>
  )
}
