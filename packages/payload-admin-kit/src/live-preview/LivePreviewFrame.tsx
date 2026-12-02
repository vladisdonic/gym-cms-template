'use client'

import { LivePreviewWindow, useDocumentInfo, useLivePreviewContext } from '@payloadcms/ui'
import React, { useEffect, useState } from 'react'

import { deviceKind, deviceSize, displayUrl, fitDevice } from './config'
import { LivePreviewIcon } from './icons'
import { usePreviewMode } from './mode'
import type { LivePreviewFrameProps } from './types'

/** Payload pridá k breakpointom z configu vlastný „responsive“; rám ho nepoužíva. */
const RESPONSIVE = 'responsive'

const isHttp = (href: string | undefined) => !!href && /^https?:/.test(href)

/** Adresa, na ktorej iframe naozaj je (po presmerovaní z náhľadovej route); len rovnaký origin. */
const useShownUrl = (iframe: HTMLIFrameElement | null, fallback: string | undefined) => {
  const [href, setHref] = useState<string>()
  useEffect(() => {
    if (!iframe) return
    const read = () => {
      try {
        const current = iframe.contentWindow?.location.href
        setHref(isHttp(current) ? current : undefined)
      } catch {
        // Iný origin: adresu iframu čítať nemožno, lišta ukáže URL z configu.
        setHref(undefined)
      }
    }
    read()
    iframe.addEventListener('load', read)
    // Klientska navigácia Next.js v iframe (pushState) `load` nespustí; adresa sa preto
    // dočíta aj priebežne (lacné čítanie `location` na rovnakom origine).
    const timer = window.setInterval(read, 1000)
    return () => {
      iframe.removeEventListener('load', read)
      window.clearInterval(timer)
    }
  }, [iframe, fallback])
  return href ?? fallback
}

/** Rozmer plochy náhľadu (bez paddingu) pre prepočet mierky zariadenia. */
const useStageSize = (stage: HTMLDivElement | null) => {
  const [size, setSize] = useState({ width: 0, height: 0 })
  useEffect(() => {
    if (!stage) return
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setSize({ width, height })
    })
    observer.observe(stage)
    return () => observer.disconnect()
  }, [stage])
  return size
}

/** Znova načíta web v iframe (rovnaký origin: reload, inak znova nastaví adresu). */
const reloadFrame = (iframe: HTMLIFrameElement | null) => {
  if (!iframe) return
  try {
    iframe.contentWindow?.location.reload()
  } catch {
    const src = iframe.getAttribute('src')
    if (src) iframe.setAttribute('src', src)
  }
}

/**
 * Živý náhľad kitu: lišta s adresou a stavom
 * „Naživo“, prepínač zariadení, obnovenie a nová karta; pod ňou okno Payloadu (iframe
 * a posielanie správ ostávajú Payloadu). Web sa vykreslí v skutočnej šírke zariadenia,
 * zmenší sa do plochy a ostáva svetlý aj v tmavom admine.
 */
export function LivePreviewFrame({ labels }: LivePreviewFrameProps) {
  const { appIsReady, breakpoints, iframeRef, isLivePreviewing, loadedURL, url } =
    useLivePreviewContext()
  const { collectionSlug, globalSlug } = useDocumentInfo()

  const devices = (breakpoints ?? []).filter(
    (bp): bp is typeof bp & { width: number } =>
      bp.name !== RESPONSIVE && typeof bp.width === 'number',
  )
  const [deviceName, setDeviceName] = useState(devices[0]?.name)
  const device = devices.find((bp) => bp.name === deviceName) ?? devices[0]

  const [stage, setStage] = useState<HTMLDivElement | null>(null)
  const stageSize = useStageSize(stage)
  const fit = device ? fitDevice(stageSize, device.width) : null

  // iframe vzniká až pri prvom otvorení náhľadu → ref čítať po zmene stavu/načítaní.
  const [iframe, setIframe] = useState<HTMLIFrameElement | null>(null)
  useEffect(() => {
    setIframe(iframeRef?.current ?? null)
  }, [iframeRef, isLivePreviewing, loadedURL, appIsReady])

  const shown = displayUrl(useShownUrl(iframe, url ?? undefined))
  const kind = device ? deviceKind(device) : 'desktop'
  const mode = usePreviewMode()

  // Šípky presúvajú výber v skupine zariadení (role="radiogroup").
  const onDeviceKey = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key]
    if (!step || !device) return
    event.preventDefault()
    const index = devices.findIndex((bp) => bp.name === device.name)
    const next = devices[(index + step + devices.length) % devices.length]
    setDeviceName(next.name)
    event.currentTarget.querySelector<HTMLElement>(`[data-device="${next.name}"]`)?.focus()
  }

  return (
    <section
      className={[
        'kit-lp',
        isLivePreviewing && 'kit-lp--open',
        isLivePreviewing && mode === 'only' && 'kit-lp--only',
      ]
        .filter(Boolean)
        .join(' ')}
      aria-label={labels.region}
    >
      <div className="kit-lp__bar">
        <div className="kit-lp__url" role="group" aria-label={labels.address}>
          <LivePreviewIcon name="lock" />
          <span className="kit-lp__addr">
            <span className="kit-lp__host">{shown.host}</span>
            <span className="kit-lp__path">{shown.path}</span>
            {shown.query && <span className="kit-lp__query">{shown.query}</span>}
          </span>
          <span
            className={['kit-lp__live', appIsReady && 'kit-lp__live--ready']
              .filter(Boolean)
              .join(' ')}
            role="status"
          >
            {appIsReady ? labels.live : labels.connecting}
          </span>
        </div>
        {devices.length > 1 && device && (
          <div className="kit-lp__device-wrap">
            <div
              className="kit-lp__devices"
              role="radiogroup"
              aria-label={labels.devices}
              onKeyDown={onDeviceKey}
            >
              {devices.map((bp) => {
                const checked = bp.name === device.name
                return (
                  <button
                    key={bp.name}
                    type="button"
                    role="radio"
                    className="kit-lp__device"
                    data-device={bp.name}
                    aria-checked={checked}
                    aria-label={bp.label}
                    title={`${bp.label} · ${bp.width} px`}
                    tabIndex={checked ? 0 : -1}
                    onClick={() => setDeviceName(bp.name)}
                  >
                    <LivePreviewIcon name={deviceKind(bp)} />
                  </button>
                )
              })}
            </div>
            <span className="kit-lp__size">
              {deviceSize(
                { width: device.width, height: Number(device.height) },
                kind,
                labels.auto,
              )}
            </span>
          </div>
        )}
        <div className="kit-lp__actions">
          <button
            type="button"
            className="kit-lp__btn"
            aria-label={labels.refresh}
            title={labels.refresh}
            onClick={() => reloadFrame(iframe)}
          >
            <LivePreviewIcon name="refresh" />
          </button>
          {url && (
            <a
              className="kit-lp__btn"
              href={url}
              target="_blank"
              rel="noopener"
              aria-label={labels.openInNewTab}
              title={labels.openInNewTab}
            >
              <LivePreviewIcon name="external" />
            </a>
          )}
        </div>
      </div>
      <div
        ref={setStage}
        className="kit-lp__stage"
        data-device={kind}
        style={
          fit
            ? ({
                '--kit-lp-w': `${fit.width}px`,
                '--kit-lp-h': `${fit.height}px`,
                '--kit-lp-scale': fit.scale,
              } as React.CSSProperties)
            : undefined
        }
      >
        <LivePreviewWindow collectionSlug={collectionSlug} globalSlug={globalSlug} />
      </div>
    </section>
  )
}
