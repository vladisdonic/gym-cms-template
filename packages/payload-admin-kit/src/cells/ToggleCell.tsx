import type { DefaultServerCellComponentProps } from 'payload'

import { editTarget } from './edit/target'
import { ToggleEditor } from './edit/ToggleEditor'
import { defaultToggleLabels } from './labels'
import type { ToggleCellProps } from './types'

type Props = DefaultServerCellComponentProps & ToggleCellProps

/**
 * Prepínač pre checkbox (board `.toggle`). Stav nesie `aria-label`; s `editable` sa dá
 * prepnúť priamo v zozname.
 */
export function ToggleCell(props: Props) {
  const { cellData, editable, labels } = props
  const on = cellData === true
  const text = { ...defaultToggleLabels, ...labels }
  const target = editTarget(props, editable)
  if (target) {
    const { label, required: _required, ...rest } = target
    return <ToggleEditor {...rest} value={on} label={label} labels={text} />
  }
  return (
    <span
      className={on ? 'kit-toggle kit-toggle--on' : 'kit-toggle'}
      role="img"
      aria-label={on ? text.on : text.off}
    />
  )
}
