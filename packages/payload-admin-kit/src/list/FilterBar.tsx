'use client'

import { useConfig, useListQuery } from '@payloadcms/ui'
import { type KeyboardEvent, useEffect, useRef, useState } from 'react'

import { formatDay } from '../cells/edit/model'
import { CellPopover, moveOptionFocus } from '../cells/edit/Popover'
import { valueAt } from '../cells/values'
import {
  chipsToWhere,
  type FilterChip,
  type FilterFieldDef,
  type FilterOp,
  OPS,
  opNeedsValue,
} from './filters'
import type { AdminKitListLabels } from './types'

type Props = {
  /** Aktuálny `where` rozložený na čipy (`ListToolbar` ho parsuje raz). */
  chips: FilterChip[]
  custom: boolean
  fields: FilterFieldDef[]
  labels: AdminKitListLabels
  timeZone?: string
}

type Doc = Record<string, unknown>

/** Názvy prepojených záznamov pre čipy (id → meno), načítané raz za stránku. */
const relationNames = new Map<string, string>()

const useRelationName = (def: FilterFieldDef | undefined, id: string | undefined) => {
  const {
    config: { routes, serverURL },
  } = useConfig()
  const key = def?.relationTo && id ? `${def.relationTo}:${id}` : ''
  const [name, setName] = useState(() => relationNames.get(key))
  useEffect(() => {
    if (!key || !def?.relationTo || !id || relationNames.has(key)) return
    const controller = new AbortController()
    const title = def.titleField ?? 'id'
    fetch(
      `${serverURL ?? ''}${routes.api}/${def.relationTo}/${encodeURIComponent(id)}?depth=0&select[${title}]=true`,
      { credentials: 'include', signal: controller.signal },
    )
      .then((res) => (res.ok ? (res.json() as Promise<Doc>) : null))
      .then((doc) => {
        const value = doc ? valueAt(doc, title) : undefined
        if (typeof value === 'string' || typeof value === 'number') {
          relationNames.set(key, String(value))
          setName(String(value))
        }
      })
      .catch(() => {})
    return () => controller.abort()
  }, [def, id, key, routes.api, serverURL])
  return relationNames.get(key) ?? name
}

const chipValueLabel = (def: FilterFieldDef, chip: FilterChip, name?: string): string => {
  if (!opNeedsValue(chip.op) || chip.value === undefined) return ''
  if (def.kind === 'select')
    return def.options?.find((o) => o.value === chip.value)?.label ?? chip.value
  if (def.kind === 'relation') return name ?? chip.value
  if (def.kind === 'date') return formatDay(chip.value)
  return chip.value
}

/**
 * „+ Filter“ s čipmi namiesto panela Filtre Payloadu. Čipy sa spájajú cez AND a idú do
 * \`where\` v URL ako doteraz; čo sa nedá rozložiť (OR z iného miesta), je jeden čip „Vlastný
 * filter“ s „×“.
 */
export function FilterBar({ chips, custom, fields, labels, timeZone }: Props) {
  const { handleWhereChange } = useListQuery()
  const [editing, setEditing] = useState<number | 'new' | null>(null)
  const addRef = useRef<HTMLButtonElement>(null)

  const apply = (next: FilterChip[]) => {
    setEditing(null)
    void handleWhereChange?.(chipsToWhere(next, { timeZone, now: new Date() }))
  }

  return (
    <div className="kit-filters" role="group" aria-label={labels.filters}>
      {custom ? (
        <span className="kit-filter-chip">
          <span className="kit-filter-chip__body">{labels.customFilter}</span>
          <button
            type="button"
            className="kit-filter-chip__remove"
            aria-label={`${labels.removeFilter}: ${labels.customFilter}`}
            onClick={() => apply([])}
          >
            ×
          </button>
        </span>
      ) : (
        chips.map((chip, index) => (
          <Chip
            key={`${chip.field}-${index}`}
            chip={chip}
            def={fields.find((f) => f.name === chip.field)}
            editing={editing === index}
            fields={fields}
            labels={labels}
            onEdit={() => setEditing(index)}
            onClose={() => setEditing(null)}
            onApply={(next) => apply(chips.map((c, i) => (i === index ? next : c)))}
            onRemove={() => apply(chips.filter((_, i) => i !== index))}
          />
        ))
      )}
      <button
        ref={addRef}
        type="button"
        className="kit-filter-add"
        aria-haspopup="dialog"
        aria-expanded={editing === 'new'}
        onClick={() => setEditing(editing === 'new' ? null : 'new')}
      >
        <span aria-hidden="true">+</span> {labels.addFilter}
      </button>
      {editing === 'new' && (
        <CellPopover
          anchor={addRef}
          label={labels.addFilter}
          onClose={() => setEditing(null)}
          width={260}
        >
          <FilterEditor
            fields={fields}
            labels={labels}
            onApply={(chip) => apply([...(custom ? [] : chips), chip])}
          />
        </CellPopover>
      )}
    </div>
  )
}

function Chip({
  chip,
  def,
  editing,
  fields,
  labels,
  onEdit,
  onClose,
  onApply,
  onRemove,
}: {
  chip: FilterChip
  def?: FilterFieldDef
  editing: boolean
  fields: FilterFieldDef[]
  labels: AdminKitListLabels
  onEdit: () => void
  onClose: () => void
  onApply: (chip: FilterChip) => void
  onRemove: () => void
}) {
  const anchor = useRef<HTMLButtonElement>(null)
  const name = useRelationName(def, def?.kind === 'relation' ? chip.value : undefined)
  if (!def) return null
  const value = chipValueLabel(def, chip, name)
  const text = `${def.label} ${labels.filterOps[chip.op]}${value ? ` ${value}` : ''}`

  return (
    <span className="kit-filter-chip">
      <button
        ref={anchor}
        type="button"
        className="kit-filter-chip__body"
        aria-haspopup="dialog"
        aria-expanded={editing}
        onClick={onEdit}
      >
        <span className="kit-filter-chip__field">{def.label}</span>{' '}
        <span className="kit-filter-chip__op">{labels.filterOps[chip.op]}</span>
        {value && <span className="kit-filter-chip__value">{value}</span>}
      </button>
      <button
        type="button"
        className="kit-filter-chip__remove"
        aria-label={`${labels.removeFilter}: ${text}`}
        onClick={onRemove}
      >
        ×
      </button>
      {editing && (
        <CellPopover anchor={anchor} label={text} onClose={onClose} width={260}>
          <FilterEditor fields={fields} labels={labels} initial={chip} onApply={onApply} />
        </CellPopover>
      )}
    </span>
  )
}

/** Výber poľa, potom operátor a hodnota; „Použiť“ (alebo voľba bez hodnoty) pridá čip. */
function FilterEditor({
  fields,
  labels,
  initial,
  onApply,
}: {
  fields: FilterFieldDef[]
  labels: AdminKitListLabels
  initial?: FilterChip
  onApply: (chip: FilterChip) => void
}) {
  const [field, setField] = useState<string | null>(initial?.field ?? null)
  const def = fields.find((f) => f.name === field)
  const [op, setOp] = useState<FilterOp | null>(initial?.op ?? null)
  const [value, setValue] = useState(initial?.value ?? '')
  const list = useRef<HTMLDivElement>(null)

  if (!def) {
    return (
      <div
        ref={list}
        role="listbox"
        aria-label={labels.chooseField}
        className="kit-options"
        onKeyDown={(event) => {
          if (moveOptionFocus(list.current, event.key)) event.preventDefault()
        }}
      >
        <p className="kit-options__note">{labels.chooseField}</p>
        {fields.map((f, index) => (
          <button
            key={f.name}
            type="button"
            role="option"
            aria-selected={false}
            tabIndex={index === 0 ? 0 : -1}
            className="kit-option"
            onClick={() => {
              setField(f.name)
              setOp(OPS[f.kind][0])
              setValue('')
            }}
          >
            {f.label}
          </button>
        ))}
      </div>
    )
  }

  const current = op ?? OPS[def.kind][0]
  const submit = (nextOp = current, nextValue = value) => {
    if (opNeedsValue(nextOp) && nextValue.trim() === '') return
    onApply({
      field: def.name,
      op: nextOp,
      ...(opNeedsValue(nextOp) ? { value: nextValue.trim() } : {}),
    })
  }

  return (
    <form
      className="kit-filter-form"
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
    >
      <p className="kit-filter-form__field">{def.label}</p>
      <div className="kit-filter-form__ops" role="radiogroup" aria-label={def.label}>
        {OPS[def.kind].map((o) => (
          <button
            key={o}
            type="button"
            role="radio"
            aria-checked={o === current}
            className="kit-filter-form__op"
            onClick={() => {
              setOp(o)
              if (!opNeedsValue(o)) submit(o, '')
            }}
          >
            {labels.filterOps[o]}
          </button>
        ))}
      </div>
      {opNeedsValue(current) && (
        <FilterValue
          def={def}
          labels={labels}
          value={value}
          onChange={setValue}
          onPick={(v) => submit(current, v)}
        />
      )}
      {opNeedsValue(current) && def.kind !== 'select' && def.kind !== 'relation' && (
        <button type="submit" className="kit-filter-form__apply">
          {labels.apply}
        </button>
      )}
    </form>
  )
}

function FilterValue({
  def,
  labels,
  value,
  onChange,
  onPick,
}: {
  def: FilterFieldDef
  labels: AdminKitListLabels
  value: string
  onChange: (value: string) => void
  onPick: (value: string) => void
}) {
  const list = useRef<HTMLDivElement>(null)
  const keys = (event: KeyboardEvent) => {
    if (moveOptionFocus(list.current, event.key)) event.preventDefault()
  }

  if (def.kind === 'select') {
    return (
      <div
        ref={list}
        role="listbox"
        aria-label={def.label}
        className="kit-options"
        onKeyDown={keys}
      >
        {def.options?.map((o) => (
          <button
            key={o.value}
            type="button"
            role="option"
            aria-selected={o.value === value}
            tabIndex={-1}
            className="kit-option"
            onClick={() => onPick(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
    )
  }
  if (def.kind === 'relation') return <RelationPicker def={def} labels={labels} onPick={onPick} />
  return (
    <input
      className="kit-popover__search"
      type={def.kind === 'date' ? 'date' : 'text'}
      inputMode={def.kind === 'number' ? 'decimal' : undefined}
      aria-label={def.label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
    />
  )
}

function RelationPicker({
  def,
  labels,
  onPick,
}: {
  def: FilterFieldDef
  labels: AdminKitListLabels
  onPick: (value: string) => void
}) {
  const {
    config: { routes, serverURL },
  } = useConfig()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Array<{ id: string; name: string }> | null>(null)
  const list = useRef<HTMLDivElement>(null)
  const title = def.titleField ?? 'id'

  useEffect(() => {
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams({ limit: '20', depth: '0', sort: title })
      params.set(`select[${title}]`, 'true')
      if (query.trim()) params.set(`where[${title}][like]`, query.trim())
      fetch(`${serverURL ?? ''}${routes.api}/${def.relationTo}?${params}`, {
        credentials: 'include',
        signal: controller.signal,
      })
        .then((res) => res.json() as Promise<{ docs?: Doc[] }>)
        .then((body) =>
          setResults(
            (body.docs ?? []).map((doc) => {
              const id = String(doc.id)
              const name = String(valueAt(doc, title) ?? id)
              relationNames.set(`${def.relationTo}:${id}`, name)
              return { id, name }
            }),
          ),
        )
        .catch(() => {
          if (!controller.signal.aborted) setResults([])
        })
    }, 200)
    return () => {
      controller.abort()
      window.clearTimeout(timer)
    }
  }, [def.relationTo, query, routes.api, serverURL, title])

  return (
    <>
      <input
        type="search"
        className="kit-popover__search"
        aria-label={def.label}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown') {
            event.preventDefault()
            list.current?.querySelector<HTMLElement>('[role="option"]')?.focus()
          }
        }}
      />
      <div
        ref={list}
        role="listbox"
        aria-label={def.label}
        className="kit-options"
        onKeyDown={(event) => {
          if (moveOptionFocus(list.current, event.key)) event.preventDefault()
        }}
      >
        {results === null ? (
          <p className="kit-options__note">{labels.loading}</p>
        ) : (
          results.map((r) => (
            <button
              key={r.id}
              type="button"
              role="option"
              aria-selected={false}
              tabIndex={-1}
              className="kit-option"
              onClick={() => onPick(r.id)}
            >
              {r.name}
            </button>
          ))
        )}
      </div>
    </>
  )
}
