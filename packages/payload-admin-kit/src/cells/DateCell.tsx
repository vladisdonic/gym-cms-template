import type { DefaultServerCellComponentProps } from 'payload'

import { DateEditor } from './edit/DateEditor'
import { formatDay } from './edit/model'
import { editTarget } from './edit/target'
import type { DateCellProps } from './types'

type Props = DefaultServerCellComponentProps & DateCellProps

/** Dátum „3. 10. 2026“ v časovom pásme klubu; s `editable` výber dňa priamo v zozname. */
export function DateCell(props: Props) {
  const { cellData, editable, timeZone } = props
  const value = typeof cellData === 'string' && cellData !== '' ? cellData : null
  const target = editTarget(props, editable)
  if (target) {
    const { label, required, ...rest } = target
    return (
      <DateEditor {...rest} value={value} label={label} required={required} timeZone={timeZone} />
    )
  }
  const text = formatDay(value, timeZone)
  return text ? <span className="kit-date">{text}</span> : null
}
