import { notFound, redirect } from 'next/navigation'
import type { AdminViewServerProps } from 'payload'

import { isMcpEnabled } from '../enabled'

import { checkAuthorize } from '../oauth/endpoints'
import { OAUTH_PATHS } from '../oauth/metadata'
import type { McpKitLabels } from '../types'

type Props = AdminViewServerProps & {
  mcp: { labels: McpKitLabels; redirectUris: string[] }
}

const fill = (text: string, values: Record<string, string>) =>
  text.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match)

const first = (value: unknown) => (Array.isArray(value) ? value[0] : value)

// Bez závislosti na admin-kite: tokeny kitu, ak sú, inak neutrálne hodnoty.
const CSS = `
.mcp-authorize { display: grid; place-items: center; min-height: 70vh; padding: 32px 16px; }
.mcp-authorize__card { width: 100%; max-width: 480px; display: grid; gap: 14px; padding: 32px;
  border: 1px solid var(--line, var(--theme-elevation-150)); border-radius: 14px;
  background: var(--surface, var(--theme-elevation-0)); color: var(--ink, var(--theme-text)); }
.mcp-authorize__title { margin: 0; font: 600 20px/1.3 var(--font-title, inherit); }
.mcp-authorize__text { margin: 0; color: var(--muted, var(--theme-elevation-600)); font-size: 14px; line-height: 1.55; }
.mcp-authorize__account { margin: 0; font-size: 13px; color: var(--muted, var(--theme-elevation-600)); }
.mcp-authorize__actions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; margin-top: 6px; }
.mcp-authorize__btn { height: 36px; padding: 0 16px; border-radius: 9px; font: 500 13.5px/1 var(--font-ui, inherit); cursor: pointer;
  border: 1px solid var(--line, var(--theme-elevation-150)); background: var(--surface, var(--theme-elevation-0)); color: inherit; }
.mcp-authorize__btn--primary { border: 0; background: var(--accent, var(--theme-success-500)); color: var(--on-accent, #fff); font-weight: 600; }
.mcp-authorize__btn:focus-visible { outline: 2px solid var(--accent, currentColor); outline-offset: 2px; }
@media (max-width: 480px) { .mcp-authorize__card { padding: 24px 20px; } .mcp-authorize__btn { flex: 1; } }
`

/** Schválenie prístupu AI aplikácie (OAuth authorize, spec 5.1 krok 5). */
export async function McpAuthorizeView({ initPageResult, searchParams, mcp }: Props) {
  // View je registrovaný vždy (stabilný importMap); bez MCP neexistuje.
  if (!isMcpEnabled()) notFound()
  const { req } = initPageResult
  const { payload, user } = req
  const { routes, admin } = payload.config
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(searchParams ?? {})) {
    const v = first(value)
    if (typeof v === 'string') query.set(key, v)
  }

  // Vlastné admin views Payload neprihlasuje sám → presmerovanie na login a späť.
  if (!user || user.collection !== admin.user) {
    const back = `${routes.admin}${OAUTH_PATHS.authorize}?${query.toString()}`
    const login = admin.routes?.login ?? '/login'
    redirect(`${routes.admin}${login}?redirect=${encodeURIComponent(back)}`)
  }

  const { labels } = mcp
  const raw = Object.fromEntries(query)
  const checked = await checkAuthorize(payload.secret, raw, mcp.redirectUris)
  const domain = new URL(req.url ?? 'http://localhost').host

  if (!checked.ok) {
    return (
      <main className="mcp-authorize">
        <style>{CSS}</style>
        <div className="mcp-authorize__card" role="alert">
          <h1 className="mcp-authorize__title">{labels.authorizeInvalidTitle}</h1>
          <p className="mcp-authorize__text">
            {fill(labels.authorizeInvalidText, { reason: checked.reason })}
          </p>
        </div>
      </main>
    )
  }

  const { client, params } = checked
  const email =
    typeof (user as { email?: unknown }).email === 'string' ? (user as { email: string }).email : ''

  return (
    <main className="mcp-authorize">
      <style>{CSS}</style>
      <form
        className="mcp-authorize__card"
        method="post"
        action={`${routes.api}${OAUTH_PATHS.approve}`}
      >
        <h1 className="mcp-authorize__title">
          {fill(labels.authorizeTitle, { client: client.name, domain })}
        </h1>
        <p className="mcp-authorize__text">{labels.authorizeText}</p>
        {email ? (
          <p className="mcp-authorize__account">{fill(labels.authorizeAccount, { email })}</p>
        ) : null}
        {Object.entries(params).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}
        <div className="mcp-authorize__actions">
          <button className="mcp-authorize__btn" type="submit" name="decision" value="deny">
            {labels.authorizeDeny}
          </button>
          <button
            className="mcp-authorize__btn mcp-authorize__btn--primary"
            type="submit"
            name="decision"
            value="allow"
          >
            {labels.authorizeAllow}
          </button>
        </div>
      </form>
    </main>
  )
}
