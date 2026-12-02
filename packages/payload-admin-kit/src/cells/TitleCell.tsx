import type { DefaultServerCellComponentProps } from 'payload'

import { CellLink } from './CellLink'
import { imageSrc, loadDoc, relationId, valueAt } from './shared'
import type { TitleCellProps } from './types'

type Props = DefaultServerCellComponentProps & TitleCellProps

/**
 * Náhľad 44 × 32 a titulok. Obrázok je upload na ceste
 * `imagePath` v riadku; zoznam má dokumenty v hĺbke 0 (a pri `enableListViewSelectAPI` len
 * stĺpce), preto ho bunka dočíta (jeden dotaz na celú tabuľku). V prvom stĺpci ostáva odkazom
 * na detail.
 */
export async function TitleCell(props: Props) {
  const { cellData, collectionSlug, imagePath, link, linkURL, payload, rowData } = props
  const title = typeof cellData === 'string' || typeof cellData === 'number' ? String(cellData) : ''

  const value = valueAt(rowData, imagePath)
  let src = imageSrc(value)
  const rowId = relationId(rowData?.id)
  // `undefined` = pole zoznam nenačítal (`enableListViewSelectAPI` bez stĺpca s obrázkom),
  // `null` = riadok obrázok nemá.
  if (!src && rowId !== undefined && value !== null) {
    const doc = await loadDoc(payload, collectionSlug, rowId, [imagePath], 1)
    src = imageSrc(valueAt(doc, imagePath))
  }

  const content = (
    <span className="kit-title">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- náhľad z Médií, bez optimalizácie
        <img className="kit-thumb" src={src} alt="" width={44} height={32} loading="lazy" />
      ) : (
        <span className="kit-thumb" aria-hidden="true" />
      )}
      <span className="kit-title__text">{title || String(rowData?.id ?? '')}</span>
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
