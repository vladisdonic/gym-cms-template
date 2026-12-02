'use client'

import { useConfig, useFormFields } from '@payloadcms/ui'
import { useEffect, useId, useMemo, useState } from 'react'

import { valueAt } from '../edit/model'
import {
  SERP_LIMITS,
  clip,
  serpCrumbs,
  serpDescription,
  serpTitle,
  serpVerdict,
  verdictCount,
  sourcePaths,
  sourceValue,
  type SerpVerdict,
} from './serp'
import type { SerpKitProps } from './types'

const VERDICT_LABEL: Record<SerpVerdict, keyof SerpKitProps['labels']> = {
  ok: 'serpOk',
  titleLong: 'serpTitleLong',
  titleShort: 'serpTitleShort',
  descriptionLong: 'serpDescriptionLong',
  descriptionShort: 'serpDescriptionShort',
}

/**
 * Predvolené hodnoty z globálu (šablóna titulku, popis) — pri každom otvorení dokumentu
 * znova, aby sa zmena v Nastaveniach webu prejavila aj bez obnovenia stránky.
 */
const useSiteDefaults = (global: string | undefined, api: string, serverURL: string) => {
  const [data, setData] = useState<unknown>(null)
  useEffect(() => {
    if (!global) return
    const controller = new AbortController()
    fetch(`${serverURL}${api}/globals/${global}?depth=0`, {
      credentials: 'include',
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then(setData)
      .catch(() => undefined)
    return () => controller.abort()
  }, [global, api, serverURL])
  return data
}

/**
 * Náhľad výsledku v Googli na záložke SEO
 * panela dokumentu: adresa, titulok v šablóne webu a popis so zálohami ako na webe; vpravo
 * od nadpisu verdikt dĺžky vykreslených textov. Číta živé hodnoty formulára.
 */
export function SerpPreview({ kit }: { kit: SerpKitProps }) {
  const {
    config: { routes, serverURL },
  } = useConfig()
  const site = useSiteDefaults(kit.site?.global, routes.api, serverURL ?? '')
  const headingId = useId()

  const paths = useMemo(
    () => [
      kit.title,
      kit.description,
      ...(kit.slug ? [kit.slug] : []),
      ...sourcePaths(kit.name),
      ...sourcePaths(kit.fallbacks),
    ],
    [kit],
  )
  // Hodnoty sledovaných ciest ako JSON (selektor vracia primitív → render len pri zmene).
  const json = useFormFields(([fields]) =>
    JSON.stringify(paths.map((path) => fields[path]?.value ?? null)),
  )
  const values = useMemo(() => {
    const list = JSON.parse(json) as unknown[]
    const map = new Map(paths.map((path, i) => [path, list[i]]))
    return (path: string) => map.get(path)
  }, [json, paths])

  const placeholder = useMemo(
    () => (kit.placeholder ? new RegExp(kit.placeholder.source, kit.placeholder.flags) : null),
    [kit.placeholder],
  )
  const defaults = (path: string | undefined) => (path ? valueAt(site, path) : undefined)

  const title = serpTitle({
    custom: values(kit.title),
    names: kit.name.map((s) => sourceValue(values, s)),
    defaultTitle: defaults(kit.site?.defaultTitle),
    template: (defaults(kit.site?.titleTemplate) as string | undefined) ?? null,
  })
  const description = serpDescription({
    custom: values(kit.description),
    fallbacks: kit.fallbacks.map((s) => sourceValue(values, s)),
    siteDefault: defaults(kit.site?.description),
    ...(placeholder ? { isPlaceholder: (text: string) => placeholder.test(text) } : {}),
  })
  const verdict = serpVerdict(title, description)
  const crumbs = serpCrumbs(kit.domain, kit.prefix, kit.slug ? values(kit.slug) : undefined)

  return (
    <section
      className={['kit-serp', kit.className].filter(Boolean).join(' ')}
      aria-labelledby={headingId}
    >
      <div className="kit-serp__head">
        <h3 id={headingId} className="kit-serp__heading">
          {kit.labels.serp}
        </h3>
        <span className="kit-serp__verdict" data-verdict={verdict} aria-live="polite">
          {kit.labels[VERDICT_LABEL[verdict]].replace(
            '{count}',
            String(verdictCount(verdict, title, description)),
          )}
        </span>
      </div>
      <div className="kit-serp__card">
        {crumbs && <span className="kit-serp__url">{crumbs}</span>}
        <span className="kit-serp__title">{clip(title, SERP_LIMITS.title.max)}</span>
        {description && (
          <span className="kit-serp__desc">{clip(description, SERP_LIMITS.description.max)}</span>
        )}
      </div>
    </section>
  )
}
