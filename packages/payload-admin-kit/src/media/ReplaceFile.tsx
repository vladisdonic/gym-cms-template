'use client'

import { useConfig } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

import { kitToast } from '../states/toast'
import { UploadIcon } from './icons'
import { REPLACE_MAX_BYTES, uploadReplacement } from './upload'
import type { AdminKitMediaLabels } from './types'

type Props = {
  id: string
  slug: string
  labels: AdminKitMediaLabels
}

/**
 * „Nahradiť súbor“ v detaile média: výber súboru, nahratie na ten istý záznam s pásom priebehu
 * (`role=progressbar`, `transform: scaleX`), popis a ohnisko ostávajú. Po úspechu sa mriežka
 * načíta znova a ukáže sa toast.
 */
export function ReplaceFile({ id, slug, labels }: Props) {
  const { config } = useConfig()
  const router = useRouter()
  const input = useRef<HTMLInputElement>(null)
  const abort = useRef<(() => void) | null>(null)
  const [percent, setPercent] = useState<number | null>(null)
  const uploading = percent !== null

  // Zatvorenie detailu alebo prechod na iný súbor nahrávanie preruší.
  useEffect(() => () => abort.current?.(), [])

  const onFile = async (file: File | undefined) => {
    if (!file) return
    if (file.size > REPLACE_MAX_BYTES) {
      kitToast.error(labels.replaceTooLarge)
      if (input.current) input.current.value = ''
      return
    }
    setPercent(0)
    const url = `${config.serverURL}${config.routes.api}/${slug}/${encodeURIComponent(id)}?depth=0`
    const upload = uploadReplacement(url, file, setPercent, labels.replaceError)
    abort.current = upload.abort
    try {
      await upload.promise
      kitToast.success(labels.replaced)
      router.refresh()
    } catch (error) {
      if ((error as Error).name !== 'AbortError') kitToast.error((error as Error).message)
    } finally {
      abort.current = null
      setPercent(null)
      if (input.current) input.current.value = ''
    }
  }

  return (
    <>
      <input ref={input} type="file" hidden onChange={(e) => void onFile(e.target.files?.[0])} />
      <button
        type="button"
        className="kit-media-detail__action"
        disabled={uploading}
        aria-busy={uploading}
        onClick={() => input.current?.click()}
      >
        <UploadIcon />
        {uploading ? `${labels.replacing} ${percent} %` : labels.replace}
      </button>
      {uploading && (
        <div
          className="kit-progress"
          role="progressbar"
          aria-label={labels.replacing}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
        >
          <span className="kit-progress__bar" style={{ transform: `scaleX(${percent / 100})` }} />
        </div>
      )}
    </>
  )
}
