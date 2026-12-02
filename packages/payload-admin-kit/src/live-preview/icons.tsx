import { KitIcon } from '../shared/icons'
import type { DeviceKind } from './config'

/** Ikony rámu náhľadu zo spoločnej sady kitu. */
export function LivePreviewIcon({ name }: { name: DeviceKind | 'lock' | 'refresh' | 'external' }) {
  return <KitIcon name={name} className="kit-lp__icon" />
}
