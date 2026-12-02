import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import React from 'react'

import '@/styles/styleguide.css'

import { ComponentsDemo, GlowDemo } from './ComponentsDemo'
import { typeSamples, type TypeSample } from './samples'

// /_styleguide — len pre vývoj (priečinok %5F = podčiarkovník v URL, `_x` by bol privátny).
// Texty sú ukážkové, nie obsah webu.
export const metadata: Metadata = {
  title: 'Styleguide — Gym Starter',
  robots: { index: false, follow: false },
}

const colors = [
  'ink',
  'ink2',
  'bone',
  'mute',
  'line',
  'accent',
  'accent-hover',
  'mint',
  'mint-dim',
  'paper-ink',
  'frame-ink',
  'text-soft',
  'text-soft2',
  'text-cap',
  'text-prose',
  'forest',
  'forest2',
  'forest3',
]

const SK_UPPER = 'AÁÄBCČDĎEÉFGHIÍJKLĹĽMNŇOÓÔPQRŔSŠTŤUÚVWXYÝZŽ'
const SK_LOWER = 'aáäbcčdďeéfghiíjklĺľmnňoóôpqrŕsštťuúvwxyýzž'
const PUNCT = '– „úvodzovky“ → ↓ · × −71 kg 0 € 2015 → dnes'

function Sample({ s }: { s: TypeSample }) {
  const Tag = s.tag ?? 'p'
  const el = (
    <Tag className={s.className} style={s.style} data-sample={s.id}>
      {s.text}
    </Tag>
  )
  return s.wrapper ? <div className={s.wrapper}>{el}</div> : el
}

export default async function StyleguidePage() {
  if (process.env.NODE_ENV !== 'development') notFound()

  return (
    <>
      <section className="sg">
        <div className="wrap">
          <p className="m m--red">00 — Styleguide</p>
          <h1 className="d fs-h2 sg-title">Tokeny a typografia</h1>
          <p className="sg-lead">
            Kanit 800 bez <code>zoom</code>: 9 stupňov škály (docs/type-scale.md). Test{' '}
            <code>tests/e2e/type-scale.spec.ts</code> porovná computed <code>font-size</code> a{' '}
            <code>line-height</code> každej vzorky so škálou na 390 a 1440 px.
          </p>

          <h2 className="m sg-h">Farby</h2>
          <div className="sg-colors">
            {colors.map((c) => (
              <div key={c} className="sg-swatch">
                <span className="sg-chip" style={{ background: `var(--${c})` }} />
                <span className="m">--{c}</span>
              </div>
            ))}
          </div>

          <h2 className="m sg-h">Kanit (.d)</h2>
          <div className="sg-type">
            {typeSamples.map((s) => (
              <div key={s.id} className="sg-row">
                <div className="sg-meta">
                  <span className="m">{s.label}</span>
                  <span className="m m--mute">
                    {s.token} = {s.value}
                    {s.valueMobile ? ` · ≤760px ${s.valueMobile}` : ''}
                  </span>
                </div>
                <div className="sg-specimen">
                  <Sample s={s} />
                </div>
              </div>
            ))}
          </div>

          <h2 className="m sg-h">Diakritika a thai</h2>
          <div className="sg-glyphs">
            <p className="d fs-d44">{SK_UPPER}</p>
            <p className="d fs-d44">{SK_LOWER}</p>
            <p className="d fs-d34">{PUNCT}</p>
            <p className="thai" lang="th" aria-hidden="true">
              มวยไทย ข่าวสาร ทดลองเรียน ฝึกซ้อม
            </p>
            <p className="sg-serif">
              {SK_UPPER} {SK_LOWER}
            </p>
            <p className="sg-serif">
              <em>Kurzíva: Ďakujeme mestu za podporu.</em>{' '}
              <strong>Tučné: Prvý tréning je zadarmo.</strong>
            </p>
            <p className="m" style={{ fontWeight: 400 }}>
              Mono 400 · {SK_UPPER}
            </p>
            <p className="m">Mono 500 · {SK_UPPER}</p>
          </div>

          <h2 className="m sg-h">Mono popisky (.m)</h2>
          <div className="sg-labels">
            <p className="m">.m — mint (01 — Rozvrh)</p>
            <p className="m m--red">.m--red — 01 — Príbeh klubu</p>
            <p className="m m--mute">.m--mute — pätička</p>
            <p className="sg-paper">
              <span className="m m--paper">.m--paper — Mesto · 2016</span>
            </p>
          </div>

          <h2 className="m sg-h">UI</h2>
          <div className="sg-ui">
            <a className="btn" href="#">
              Rozvrh tréningov →
            </a>
            <a className="btn btn-solid" href="#">
              Prvý tréning zdarma
            </a>
            <a className="m lnk" href="#">
              Celý rozvrh →
            </a>
          </div>
          <div className="sg-ui">
            <button type="button" className="opt" aria-pressed="false">
              Dospelí
            </button>
            <button type="button" className="opt is-on" aria-pressed="true">
              Juniori
            </button>
            <button type="button" className="opt" aria-pressed="false">
              Deti
            </button>
          </div>
          <div className="sg-ui">
            <span className="tag">Začiatočníci</span>
            <span className="tag hot">Zápasníci</span>
          </div>
          <hr className="rule sg-rule" />
          <p className="m">.rule ↑ · .wrap = max 1360 px, gutter 40 / 18 px</p>

          <ComponentsDemo />
        </div>
      </section>
      <GlowDemo />
    </>
  )
}
