/** Nahrávanie súboru s priebehom (XMLHttpRequest — `fetch` priebeh nahrávania nehlási). */

/**
 * Najväčší súbor, ktorý „Nahradiť súbor“ pošle cez server (limit tela požiadavky na Verceli je
 * 4,5 MB). Väčšie súbory idú v projekte priamo do R2 cez formulár Payloadu (`clientUploads`).
 */
export const REPLACE_MAX_BYTES = 4_000_000

/** Percentá 0–100 z `ProgressEvent`; bez známej veľkosti 0. */
export const progressPercent = (loaded: number, total: number): number =>
  total > 0 ? Math.min(100, Math.max(0, Math.round((loaded / total) * 100))) : 0

type ErrorBody = {
  errors?: Array<{ message?: string; data?: { errors?: Array<{ message?: string }> } }>
}

/** Text chyby z odpovede Payloadu (konkrétna chyba poľa má prednosť), inak `fallback`. */
export const errorMessage = (body: unknown, fallback: string): string => {
  const first = (body as ErrorBody | null)?.errors?.[0]
  return first?.data?.errors?.[0]?.message ?? first?.message ?? fallback
}

/**
 * Nahradí súbor existujúceho záznamu (`PATCH` s `multipart/form-data`, pole `file`). Ostatné polia
 * (popis, ohnisko) ostávajú, Payload prepočíta rozmery a verzie.
 */
export const uploadReplacement = (
  url: string,
  file: File,
  onProgress: (percent: number) => void,
  fallbackError: string,
): { promise: Promise<void>; abort: () => void } => {
  const xhr = new XMLHttpRequest()
  const promise = new Promise<void>((resolve, reject) => {
    xhr.open('PATCH', url)
    xhr.withCredentials = true
    xhr.upload.onprogress = (e) => onProgress(progressPercent(e.loaded, e.total))
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) return resolve()
      let body: unknown = null
      try {
        body = JSON.parse(xhr.responseText)
      } catch {
        // odpoveď bez JSON (napr. 413 od proxy) → záložný text
      }
      reject(new Error(errorMessage(body, fallbackError)))
    }
    xhr.onerror = () => reject(new Error(fallbackError))
    xhr.onabort = () => reject(new DOMException('Aborted', 'AbortError'))
    const form = new FormData()
    form.append('file', file)
    xhr.send(form)
  })
  return { promise, abort: () => xhr.abort() }
}
