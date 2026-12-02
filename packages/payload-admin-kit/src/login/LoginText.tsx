import type { AdminKitGraphicsProps } from '../types'

/** Podnadpis: `{domain}` → doména webu, bez nej názov webu. */
export const loginSubtitle = (template: string, brand: AdminKitGraphicsProps['brand']): string =>
  template.replace('{domain}', brand.domain || brand.name)

/**
 * Nadpis a podnadpis nad formulárom prihlásenia.
 * Značka nad nimi je `graphics.Logo`.
 */
export function LoginIntro({ brand, labels }: AdminKitGraphicsProps) {
  return (
    <div className="kit-login-intro">
      <h1 className="kit-login-intro__title">{labels.loginTitle}</h1>
      <p className="kit-login-intro__subtitle">{loginSubtitle(labels.loginSubtitle, brand)}</p>
    </div>
  )
}

/** Poznámka pod formulárom prihlásenia (Payload `afterLogin`). */
export function LoginNote({ labels }: AdminKitGraphicsProps) {
  return <p className="kit-login-note">{labels.loginNote}</p>
}
