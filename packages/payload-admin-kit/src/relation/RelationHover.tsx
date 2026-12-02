'use client'

import { Link, RelationshipField, useConfig, useDocumentInfo, useFormFields } from '@payloadcms/ui'
import type { RelationshipFieldClientProps } from 'payload'
import { formatAdminURL } from 'payload/shared'
import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
  type PointerEvent,
} from 'react'

import type { UsageResponse } from '../usage/types'
import { cardQuery, initials, relationCard, relationId } from './model'
import type { RelationCard, RelationHoverKitProps } from './types'

/** Vybraná hodnota v react-selecte Payloadu (interná trieda — pri upgrade skontrolovať). */
const VALUE = '.rs__value-container--has-value'
const OPEN_DELAY = 350
const CLOSE_DELAY = 150

/**
 * Dáta kariet počas stránky: kľúč obsahuje čas uloženia dokumentu (po uložení znova) a záznam
 * platí 30 s (zmena trénera v draweri sa prejaví pri ďalšom zobrazení).
 */
const cache = new Map<string, { at: number; promise: Promise<RelationCard | null> }>()
const TTL = 30_000

const getJson = async <T,>(url: string): Promise<T | null> => {
  const res = await fetch(url, { credentials: 'include' })
  return res.ok ? ((await res.json()) as T) : null
}

type Props = RelationshipFieldClientProps & { kit: RelationHoverKitProps }

/**
 * Pole vzťahu s hover kartou: pôvodné `RelationshipField` Payloadu, nad vybranou
 * hodnotou po 350 ms karta s fotkou (alebo iniciálami), menom, podnadpisom a počtom použití
 * („Termíny rozvrhu · 3“ z endpointu Použité na webe). Klávesnica: pri fokuse poľa je karta
 * popisom (`aria-describedby`), Esc ju zavrie. Dotyk (`hover: none`) ju nemá; otvorenie
 * zoznamu alebo písanie ju zavrie. Karta je pod poľom, ovládacie prvky nezakryje.
 */
export function RelationHover(props: Props) {
  const { kit, path, field } = props
  const relationTo = typeof field.relationTo === 'string' ? field.relationTo : null
  const value = useFormFields(([fields]) => relationId(fields[path]?.value))
  const { savedDocumentData } = useDocumentInfo()
  const { config, getEntityConfig } = useConfig()
  const [open, setOpen] = useState(false)
  // Karta s kľúčom hodnoty: po výbere iného záznamu sa stará nezobrazí.
  const [loaded, setLoaded] = useState<{ key: string; card: RelationCard | null } | null>(null)
  const [hover, setHover] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const wrap = useRef<HTMLDivElement>(null)
  /** Čas posledného stlačenia myši/prsta — fokus po ňom kartu neotvorí (otvára sa zoznam). */
  const pressed = useRef(0)
  const cardId = useId()

  useEffect(() => {
    const query = window.matchMedia('(hover: hover)')
    const sync = () => setHover(query.matches)
    sync()
    query.addEventListener('change', sync)
    return () => query.removeEventListener('change', sync)
  }, [])

  const width = field.admin?.width
  const enabled = Boolean(relationTo && value)
  const card = loaded?.key === `${relationTo}:${value}` ? loaded.card : null
  const version = String(savedDocumentData?.updatedAt ?? '')

  // Karta sa načíta až pri otvorení (zámer myši alebo fokus), raz pre id a verziu dokumentu.
  useEffect(() => {
    if (!open || !relationTo || !value) return
    const api = `${config.serverURL ?? ''}${config.routes.api}`
    const title = getEntityConfig({ collectionSlug: relationTo })?.admin?.useAsTitle ?? 'id'
    const key = `${relationTo}:${value}:${version}`
    const hit = cache.get(key)
    let promise = hit && Date.now() - hit.at < TTL ? hit.promise : undefined
    if (!promise) {
      promise = Promise.all([
        getJson<Record<string, unknown>>(
          `${api}/${relationTo}/${encodeURIComponent(value)}?${cardQuery(title, kit.image, kit.subtitle)}`,
        ),
        // 404 = kolekcia nie je v „Použité na webe“ → bez počtu.
        getJson<UsageResponse>(`${api}/kit-usage/${relationTo}/${encodeURIComponent(value)}`),
      ])
        .then(([doc, usage]) =>
          doc
            ? relationCard(doc, {
                title,
                ...(kit.image ? { image: kit.image } : {}),
                ...(kit.subtitle ? { subtitle: kit.subtitle } : {}),
                href: formatAdminURL({
                  adminRoute: config.routes.admin,
                  path: `/collections/${relationTo}/${encodeURIComponent(value)}`,
                }),
                usage,
                labels: kit.labels,
              })
            : null,
        )
        .catch(() => null)
      cache.set(key, { at: Date.now(), promise })
    }
    let live = true
    void promise.then((data) => live && setLoaded({ key: `${relationTo}:${value}`, card: data }))
    return () => {
      live = false
    }
  }, [open, relationTo, value, version, config, getEntityConfig, kit])

  // Popis pre čítačky: input poľa odkazuje na kartu, kým je otvorená.
  useEffect(() => {
    const input = wrap.current?.querySelector<HTMLInputElement>('.rs__input, input')
    if (!input) return
    if (open && card) input.setAttribute('aria-describedby', cardId)
    else if (input.getAttribute('aria-describedby') === cardId)
      input.removeAttribute('aria-describedby')
  }, [open, card, cardId])

  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), [])

  const schedule = (next: boolean, delay: number) => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      // Otvorený zoznam možností má prednosť — karta by ho zakryla.
      if (next && wrap.current?.querySelector('.rs__menu')) return
      setOpen(next)
    }, delay)
  }
  const close = () => {
    if (timer.current) clearTimeout(timer.current)
    setOpen(false)
  }

  const onPointerOver = (event: PointerEvent<HTMLDivElement>) => {
    if (!hover || !enabled || event.pointerType === 'touch') return
    const target = event.target as Element
    if (target.closest(VALUE) || target.closest('.kit-relation-card')) {
      if (!open) schedule(true, OPEN_DELAY)
      else if (timer.current) clearTimeout(timer.current)
    } else schedule(false, CLOSE_DELAY)
  }
  const onFocus = (event: FocusEvent<HTMLDivElement>) => {
    // Len fokus z klávesnice (Tab); po kliknutí/ťuknutí sa otvára zoznam.
    if (Date.now() - pressed.current < 800) return
    if (enabled && (event.target as Element).matches('input')) schedule(true, OPEN_DELAY)
  }
  const onBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!wrap.current?.contains(event.relatedTarget as Node | null)) close()
  }

  return (
    <div
      ref={wrap}
      className="kit-relation"
      // V riadku (row) je obal priamym potomkom → šírka poľa (`admin.width`) musí byť na ňom.
      style={width ? ({ '--field-width': width } as CSSProperties) : undefined}
      onPointerOver={onPointerOver}
      onPointerLeave={() => schedule(false, CLOSE_DELAY)}
      // Otvorenie zoznamu (klik do poľa) kartu zavrie, aby nezakrývala možnosti.
      onPointerDown={(event) => {
        // Klik v karte (odkaz Otvoriť) ju nesmie zavrieť skôr, než prebehne.
        if ((event.target as Element).closest('.kit-relation-card')) return
        pressed.current = Date.now()
        close()
      }}
      onFocus={onFocus}
      onBlur={onBlur}
      onKeyDownCapture={(event) => {
        if (!open) return
        if (event.key === 'Escape') {
          // Esc patrí karte, nie draweru ani zoznamu.
          event.stopPropagation()
          event.preventDefault()
        }
        close()
      }}
    >
      <RelationshipField {...props} />
      {open && card && (
        <div id={cardId} role="tooltip" className="kit-relation-card">
          {card.image ? (
            // eslint-disable-next-line @next/next/no-img-element -- náhľad z Médií, bez optimalizácie
            <img className="kit-relation-card__photo" src={card.image} alt="" />
          ) : (
            <span className="kit-relation-card__photo" aria-hidden="true">
              {initials(card.title)}
            </span>
          )}
          <span className="kit-relation-card__text">
            <span className="kit-relation-card__title">{card.title}</span>
            {card.subtitle && <span className="kit-relation-card__sub">{card.subtitle}</span>}
            {card.counts.map((line) => (
              <span key={line} className="kit-relation-card__count">
                {line}
              </span>
            ))}
          </span>
          {/* Len myšou: klávesnica otvorí záznam ikonou úpravy Payloadu v poli. */}
          <Link className="kit-relation-card__open" href={card.href} tabIndex={-1}>
            {kit.labels.open} →
          </Link>
        </div>
      )}
    </div>
  )
}
