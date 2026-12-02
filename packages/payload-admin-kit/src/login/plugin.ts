import type { Config } from 'payload'

import type { AdminKitGraphicsProps } from '../types'
import { loginErrorProps } from './model'

const RSC = '@gym-cms/admin-kit/rsc'

/**
 * Prihlásenie: nadpis s podnadpisom pred formulárom, pruh chyby
 * prihlásenia a poznámka za ním. Formulár, obnova hesla a zamykanie účtu ostávajú
 * Payloadu (vlastný Login view by ich musel prepísať). Komponenty projektu v `beforeLogin`/
 * `afterLogin` ostávajú — kit sa pridá pred ne, resp. za ne. `login: false` modul vypne.
 */
export const withLogin = (
  config: Config,
  props: AdminKitGraphicsProps,
  options?: false,
): Config => {
  if (options === false) return config
  const admin = config.admin ?? {}
  const components = admin.components ?? {}
  const followsSystem = (admin.theme ?? 'all') === 'all'
  return {
    ...config,
    admin: {
      ...admin,
      components: {
        ...components,
        beforeLogin: [
          { path: `${RSC}#LoginIntro`, serverProps: props },
          ...(components.beforeLogin ?? []),
        ],
        // Systémový tmavý režim aj bez prihlásenia (Payload ho tam nezistí, R1/R7a → R8);
        // len ak projekt nechal výber režimu na používateľovi (`admin.theme` 'all').
        providers: followsSystem
          ? [
              ...(components.providers ?? []),
              {
                path: `${RSC}#SystemTheme`,
                clientProps: { cookie: `${config.cookiePrefix || 'payload'}-theme` },
              },
            ]
          : components.providers,
        afterLogin: [
          ...(components.afterLogin ?? []),
          {
            path: `${RSC}#LoginError`,
            clientProps: { kit: loginErrorProps(props.labels) },
          },
          { path: `${RSC}#LoginNote`, serverProps: props },
          {
            path: `${RSC}#PasswordToggle`,
            clientProps: {
              kit: {
                labels: {
                  show: props.labels.loginShowPassword,
                  hide: props.labels.loginHidePassword,
                },
              },
            },
          },
        ],
      },
    },
  }
}
