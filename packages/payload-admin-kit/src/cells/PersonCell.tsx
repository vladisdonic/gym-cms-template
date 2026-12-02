import type { CollectionSlug, DefaultServerCellComponentProps } from 'payload'

import { CellLink } from './CellLink'
import { RelationEditor } from './edit/RelationEditor'
import { editTarget } from './edit/target'
import { Person } from './Pill'
import { imageSrc, loadDoc, relationId, valueAt } from './shared'
import type { PersonCellProps } from './types'

type Props = DefaultServerCellComponentProps & PersonCellProps

type PersonData = { key: string; id: number | string; name: string; src?: string }

/** Najviac toľko ľudí v bunke (ako Payload RelationshipCell). */
const MAX_PEOPLE = 3

const relationTarget = (field: Props['field'], value: unknown): string | undefined => {
  if (!('relationTo' in field)) return undefined
  if (typeof field.relationTo === 'string') return field.relationTo
  if (value && typeof value === 'object' && 'relationTo' in value) {
    return typeof value.relationTo === 'string' ? value.relationTo : undefined
  }
  return undefined
}

/**
 * Avatar a meno. Pri relationship načíta prepojené dokumenty (meno z `titleField` alebo
 * `useAsTitle`, fotka z `imagePath`); pri inom poli je osobou samotný riadok (napr. stĺpec
 * Meno v zozname trénerov). V prvom stĺpci ostáva odkazom na detail.
 */
export async function PersonCell(props: Props) {
  const {
    cellData,
    collectionSlug,
    editable,
    field,
    imagePath,
    link,
    linkURL,
    payload,
    rowData,
    titleField,
  } = props

  let people: PersonData[] = []

  if (field.type === 'relationship' || field.type === 'upload') {
    const values = (Array.isArray(cellData) ? cellData : [cellData]).slice(0, MAX_PEOPLE)
    const loaded = await Promise.all(
      values.map(async (value): Promise<PersonData | null> => {
        const collection = relationTarget(field, value)
        const id = relationId(value)
        if (!collection || id === undefined) return null
        const config = payload.collections[collection as CollectionSlug]?.config
        const title = titleField ?? config?.admin?.useAsTitle ?? 'id'
        const fields = imagePath ? [title, imagePath] : [title]
        const doc = await loadDoc(payload, collection, id, fields, imagePath ? 1 : 0)
        if (!doc) return null
        const name = valueAt(doc, title)
        return {
          key: `${collection}:${id}`,
          id,
          name: name === undefined || name === null ? String(id) : String(name),
          src: imagePath ? imageSrc(valueAt(doc, imagePath)) : undefined,
        }
      }),
    )
    people = loaded.filter((p): p is PersonData => p !== null)
  } else if (typeof cellData === 'string' && cellData.trim() !== '') {
    const rowId = relationId(rowData?.id)
    const doc =
      imagePath && rowId !== undefined
        ? await loadDoc(payload, collectionSlug, rowId, [imagePath], 1)
        : null
    people = [
      {
        key: 'self',
        id: rowId ?? 'self',
        name: cellData,
        src: imageSrc(valueAt(doc, imagePath ?? '')),
      },
    ]
  }

  // Úprava len pri vzťahu na jednu kolekciu s jednou hodnotou.
  const target =
    field.type === 'relationship' &&
    typeof field.relationTo === 'string' &&
    !('hasMany' in field && field.hasMany)
      ? editTarget(props, editable)
      : null
  if (target && field.type === 'relationship' && typeof field.relationTo === 'string') {
    const { label, required, ...rest } = target
    const relationTo = field.relationTo
    const person = people[0]
    return (
      <RelationEditor
        {...rest}
        current={person ? { id: person.id, name: person.name, src: person.src } : null}
        label={label}
        relationTo={relationTo}
        titleField={
          titleField ??
          payload.collections[relationTo as CollectionSlug]?.config?.admin?.useAsTitle ??
          'id'
        }
        imagePath={imagePath}
        required={required}
      />
    )
  }

  if (people.length === 0) return null

  const content = (
    <span className="kit-people">
      {people.map((p) => (
        <Person key={p.key} name={p.name} src={p.src} />
      ))}
    </span>
  )

  return link ? (
    <CellLink
      collectionSlug={collectionSlug}
      linkURL={linkURL}
      rowData={rowData}
      viewType={props.viewType}
    >
      {content}
    </CellLink>
  ) : (
    content
  )
}
