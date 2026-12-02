'use client'

import { ErrorState } from '@gym-cms/admin-kit/client'

/** Chyba načítania adminu — vzhľad a texty z admin kitu. */
export default function AdminError({ error, retry }: { error: unknown; retry: () => void }) {
  return <ErrorState error={error} retry={retry} />
}
