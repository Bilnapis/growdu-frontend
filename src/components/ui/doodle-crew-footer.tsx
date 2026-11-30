import * as React from 'react'
import { ART } from './doodle-crew-footer.art'
import {
  clamp,
  hash,
  layoutWord,
  seatPoint,
  timeline,
} from './doodle-crew-footer.utils'
import type {
  DoodleCrewFooterProps,
  FooterLink,
} from './doodle-crew-footer.types'
import {
  PRESETS,
  DEFAULT_CREW,
  DEFAULT_COLUMNS,
  DEFAULT_ACTIONS,
  DEFAULT_DOODLES,
  DOODLE_LABELS,
} from './doodle-crew-footer.defaults'
import { Doodle, DoodleIcon } from './doodle-crew-footer.doodles'
import { useDoodleMotion } from './doodle-crew-footer.motion'
import './doodle-crew-footer.css'

/** Inline SVG wordmark, characters, and footer content. Motion stays in its own hook. */

type Metrics = { advances: number[]; cap: number }
const FONT_SIZE = 200
const DEFAULT_FONT =
  '"Arial Black", "Inter Display", Inter, "Helvetica Neue", Helvetica, Arial, sans-serif'
const DEFAULT_SERIF =
  '"Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif'

const estimate = (word: string): Metrics => ({
  advances: Array.from(word).map(
    (c) =>
      (c === ' '
        ? 0.3
        : /[IJ1]/.test(c)
          ? 0.42
          : /[MW]/.test(c)
            ? 0.98
            : 0.76) * FONT_SIZE,
  ),
  cap: 0.73 * FONT_SIZE,
})

const measure = (word: string, family: string): Metrics | null => {
  if (typeof document === 'undefined') return null
  const ctx = document.createElement('canvas').getContext('2d')
  if (!ctx) return null
  ctx.font = '900 ' + FONT_SIZE + 'px ' + family
  const chars = Array.from(word)
  const advances: number[] = []
  let prev = 0
  for (let i = 0; i < chars.length; i++) {
    const wNow = ctx.measureText(chars.slice(0, i + 1).join('')).width
    advances.push(wNow - prev)
    prev = wNow
  }
  const m = ctx.measureText(word.replace(/\s/g, '') || 'H')
  const cap =
    m.actualBoundingBoxAscent > 0 ? m.actualBoundingBoxAscent : 0.73 * FONT_SIZE
  return { advances, cap }
}

const useIso =
  typeof window !== 'undefined' ? React.useLayoutEffect : React.useEffect

const Link = ({ link, className }: { link: FooterLink; className?: string }) =>
  link.href ? (
    <a className={className} href={link.href}>
      <span>{link.label}</span>
      <svg
        className="dcf-squiggle"
        viewBox="0 0 100 8"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          pathLength={1}
          d="M1 5 C10 1 16 7 25 4 S40 1 50 4 S66 7 75 4 S90 1 99 4"
        />
      </svg>
    </a>
  ) : (
    <span className={className}>{link.label}</span>
  )

export default function DoodleCrewFooter({
  wordmark = 'MISCHIEF',
  brand = 'mischief',
  blurb = 'We draw every frame by hand and ship a new chapter every season. Come make a little trouble with us.',
  tagline = 'A hand-drawn world for the troublemaker in all of us.',
  columns = DEFAULT_COLUMNS,
  actions = DEFAULT_ACTIONS,
  copyright = '© 2026 Mischief Games. Drawn by hand in Lisbon.',
  legal = [
    { label: 'Privacy', href: '#' },
    { label: 'Terms', href: '#' },
    { label: 'Cookies', href: '#' },
  ],
  socials = [
    { label: 'Discord', href: '#' },
    { label: 'YouTube', href: '#' },
    { label: 'TikTok', href: '#' },
    { label: 'X', href: '#' },
  ],
  backToTop = true,
  crew = DEFAULT_CREW,
  doodles = DEFAULT_DOODLES,
  doodleCount = 12,
  preset = 'auto',
  palette,
  fontFamily = DEFAULT_FONT,
  serifFamily = DEFAULT_SERIF,
  tracking = -0.02,
  interactive = true,
  showMotionControl = true,
  height = '760px',
  className,
}: DoodleCrewFooterProps) {
  const uid = React.useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const [hasInteracted, setHasInteracted] = React.useState(false)
  const word = wordmark.toUpperCase()
  const chars = React.useMemo(() => Array.from(word), [word])
  const colors = { ...(PRESETS[preset] || PRESETS.auto), ...(palette || {}) }

  const [metrics, setMetrics] = React.useState(() => estimate(word))

  // ---- measure the real face, again once late web fonts land ----
  useIso(() => {
    const run = () => {
      const m = measure(word, fontFamily)
      if (m) setMetrics(m)
    }
    run()
    const fonts = typeof document !== 'undefined' ? document.fonts : undefined
    if (!fonts) return
    let alive = true
    void fonts.ready.then(() => {
      if (alive) run()
    })
    fonts.addEventListener?.('loadingdone', run)
    return () => {
      alive = false
      fonts.removeEventListener?.('loadingdone', run)
    }
  }, [word, fontFamily])

  const layout = React.useMemo(
    () => layoutWord(metrics.advances, tracking, FONT_SIZE),
    [metrics, tracking],
  )
  const cap = metrics.cap

  const placed = React.useMemo(
    () =>
      crew.flatMap((m, i) => {
        const art = ART[m.kind]
        if (!chars.length) return []
        const li = clamp(Math.floor(m.letter) || 0, 0, chars.length - 1)
        const scale = (cap / 144) * art.k * (m.scale ?? 1)
        const seat = m.seat || art.seat
        const p = seatPoint(
          seat,
          layout.x[li],
          layout.w[li],
          cap,
          m.offset ?? 0,
          scale,
        )
        return [{ i, m, art, seat, scale, ...p, flip: m.flip ? -1 : 1 }]
      }),
    [crew, chars.length, layout, cap],
  )

  // The viewBox hugs the word, the crew and the ground.
  const view = React.useMemo(() => {
    let l = 0
    let r = layout.width
    let t = -cap
    let b = 30
    for (const p of placed) {
      const bx =
        p.flip > 0 ? [p.art.box.l, p.art.box.r] : [-p.art.box.r, -p.art.box.l]
      l = Math.min(l, p.x + bx[0] * p.scale)
      r = Math.max(r, p.x + bx[1] * p.scale)
      t = Math.min(t, p.y + p.art.box.t * p.scale)
      b = Math.max(b, p.y + p.art.box.b * p.scale)
    }
    const pad = 24
    return { x: l - pad, y: t - pad, w: r - l + pad * 2, h: b - t + pad * 2 }
  }, [layout, placed, cap])

  const words = tagline.split(/\s+/).filter(Boolean)
  const tl = timeline(chars.length, placed.length, words.length, actions.length)

  const ground = React.useMemo(() => {
    const x0 = view.x + 6
    const x1 = view.x + view.w - 6
    let d = 'M' + x0.toFixed(1) + ' 6'
    const n = 14
    for (let k = 1; k <= n; k++) {
      const x = x0 + ((x1 - x0) * k) / n
      d +=
        ' Q' +
        (x - (x1 - x0) / n / 2).toFixed(1) +
        ' ' +
        (6 + (hash(k * 3.1) - 0.5) * 5).toFixed(1) +
        ' ' +
        x.toFixed(1) +
        ' ' +
        (6 + (hash(k * 7.7) - 0.5) * 2).toFixed(1)
    }
    let tufts = ''
    for (let k = 0; k < 22; k++) {
      const x = x0 + 20 + hash(k * 11.3) * (x1 - x0 - 40)
      const s = 0.7 + hash(k * 5.9) * 0.6
      tufts +=
        'M' +
        x.toFixed(1) +
        ' 6 l' +
        (2 * s).toFixed(1) +
        ' ' +
        (-9 * s).toFixed(1) +
        ' M' +
        (x + 3 * s).toFixed(1) +
        ' 6 l' +
        (1 * s).toFixed(1) +
        ' ' +
        (-12 * s).toFixed(1) +
        ' M' +
        (x + 6 * s).toFixed(1) +
        ' 6 l' +
        (-1 * s).toFixed(1) +
        ' ' +
        (-7 * s).toFixed(1) +
        ' '
    }
    const pebbles = Array.from({ length: 9 }, (_, k) => ({
      x: x0 + 40 + hash(k * 17.1) * (x1 - x0 - 80),
      y: 14 + hash(k * 2.3) * 8,
      r: 2 + hash(k * 9.4) * 2.6,
    }))
    return { d, tufts, pebbles }
  }, [view])

  // ---- doodles ----
  const doodleList = React.useMemo(() => {
    const kinds = doodles.length ? doodles : []
    const n = kinds.length ? clamp(Math.floor(doodleCount) || 0, 0, 40) : 0
    return Array.from({ length: n }, (_, k) => ({
      kind: kinds[k % kinds.length],
      size: 22 + hash(k * 4.7) * 14,
      seed: k,
    }))
  }, [doodles, doodleCount])

  const {
    rootRef,
    svgRef,
    worldRef,
    setCrewLayerRef,
    setEyeRef,
    setDoodleRef,
    play,
    reduced,
    paused,
    motionDisabled,
    minimumHitSize,
    talking,
    hopping,
    setPaused,
    onPointerMove,
    onPointerLeave,
    poke,
    popDoodle,
    focusDoodle,
    toTop,
    canAnimate,
  } = useDoodleMotion({
    placed,
    doodleList,
    viewWidth: view.w,
    doodleDelay: tl.doodles,
    interactive,
    uid,
  })

  const hatch = 'url(#' + uid + '-hatch)'
  const vars = {
    '--dcf-bg': colors.background,
    '--dcf-ink': colors.ink,
    '--dcf-accent': colors.accent,
    '--dcf-serif': serifFamily,
    '--dcf-display': fontFamily,
    minHeight: height,
  } as React.CSSProperties

  const pct = (v: number, base: number, span: number) =>
    (((v - base) / span) * 100).toFixed(3) + '%'

  const renderCrew = (p: (typeof placed)[number], part: 'body' | 'front') => (
    <g
      key={p.i + part}
      transform={
        'translate(' +
        p.x.toFixed(2) +
        ' ' +
        p.y.toFixed(2) +
        ') scale(' +
        (p.scale * p.flip).toFixed(4) +
        ' ' +
        p.scale.toFixed(4) +
        ')'
      }
    >
      <g
        className={'dcf-arrive dcf-arrive-' + p.seat}
        style={{ '--d': tl.member(p.i) + 'ms' } as React.CSSProperties}
      >
        <g className={'dcf-hopper' + (hopping === p.i ? ' is-hop' : '')}>
          <g
            className={'dcf-art' + (p.art.idle ? ' ' + p.art.idle : '')}
            style={{ '--i': p.i } as React.CSSProperties}
          >
            {part === 'body' ? (
              <>
                {p.art.body(hatch)}
                {p.art.eyes.map((eye, e) => (
                  <g key={e} ref={(el) => setEyeRef(p.i, e, 'blink', el)}>
                    {eye.r > 0 && <circle cx={eye.x} cy={eye.y} r={eye.r} />}
                    <g ref={(el) => setEyeRef(p.i, e, 'pupil', el)}>
                      <circle
                        className="k"
                        cx={eye.x}
                        cy={eye.y}
                        r={eye.pupil}
                      />
                      <circle
                        className="dcf-glint"
                        cx={eye.x + eye.pupil * 0.35}
                        cy={eye.y - eye.pupil * 0.4}
                        r={eye.pupil * 0.32}
                      />
                    </g>
                  </g>
                ))}
              </>
            ) : (
              p.art.front?.()
            )}
          </g>
        </g>
      </g>
    </g>
  )

  return (
    <footer
      ref={rootRef}
      className={'dcf' + (className ? ' ' + className : '')}
      data-play={play || hasInteracted || motionDisabled ? '1' : '0'}
      data-motion={motionDisabled ? 'paused' : 'running'}
      data-animate={canAnimate ? '1' : '0'}
      data-settled={hasInteracted || motionDisabled ? '1' : '0'}
      data-interactive={interactive ? '1' : '0'}
      style={vars}
      onPointerMove={onPointerMove}
      onPointerDown={(event) => {
        onPointerMove(event)
        setHasInteracted(true)
      }}
      onPointerLeave={onPointerLeave}
      onFocusCapture={() => setHasInteracted(true)}
    >
      {(brand || blurb || columns.length > 0) && (
        <div
          className="dcf-top dcf-rise"
          style={{ '--d': '0ms' } as React.CSSProperties}
        >
          {brand && (
            <div className="dcf-brand">
              <span className="dcf-logo" aria-hidden="true">
                <svg viewBox="-60 -150 120 120" width="30" height="30">
                  <g className="dcf-art">
                    <path d="M-30 -104 C-40 -112 -44 -124 -40 -138 C-32 -129 -22 -122 -13 -114 Z" />
                    <path d="M18 -114 C26 -124 36 -130 47 -133 C45 -120 41 -110 32 -101 Z" />
                    <path d="M-44 -30 C-54 -56 -54 -70 -42 -90 C-32 -110 -14 -118 2 -118 C22 -118 40 -108 48 -88 C58 -68 56 -54 48 -30 Z" />
                    <circle className="k" cx="-15" cy="-84" r="5.5" />
                    <circle className="k" cx="13" cy="-86" r="5.5" />
                    <path className="n" d="M-12 -66 C-6 -60 6 -60 12 -67" />
                  </g>
                </svg>
              </span>
              <span className="dcf-brandname">{brand}</span>
            </div>
          )}
          {blurb && <p className="dcf-blurb">{blurb}</p>}
          {columns.length > 0 && (
            <nav className="dcf-cols" aria-label="Footer">
              {columns.map((col) => (
                <div className="dcf-col" key={col.title}>
                  <h3 className="dcf-coltitle">{col.title}</h3>
                  <ul>
                    {col.links.map((l) => (
                      <li key={l.label}>
                        <Link link={l} className="dcf-link" />
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </nav>
          )}
        </div>
      )}

      <div className="dcf-world" ref={worldRef}>
        <div className="dcf-stage">
          <h2 className="dcf-sr">{wordmark}</h2>
          <svg
            ref={svgRef}
            className="dcf-svg"
            viewBox={
              view.x.toFixed(1) +
              ' ' +
              view.y.toFixed(1) +
              ' ' +
              view.w.toFixed(1) +
              ' ' +
              view.h.toFixed(1)
            }
            aria-hidden="false"
            role="group"
            aria-label={wordmark + ' — kenalan dengan teman belajar'}
          >
            <defs>
              <pattern
                id={uid + '-hatch'}
                width="4.6"
                height="4.6"
                patternUnits="userSpaceOnUse"
                patternTransform="rotate(38)"
              >
                <line
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="4.6"
                  style={{ stroke: 'var(--dcf-ink)' }}
                  strokeWidth="1.25"
                />
              </pattern>
              {[0, 1, 2].map((k) => (
                <filter
                  key={k}
                  id={uid + '-boil' + k}
                  x="-10%"
                  y="-10%"
                  width="120%"
                  height="120%"
                >
                  <feTurbulence
                    type="fractalNoise"
                    baseFrequency="0.035"
                    numOctaves="2"
                    seed={k * 7 + 3}
                    result="n"
                  />
                  <feDisplacementMap
                    in="SourceGraphic"
                    in2="n"
                    scale="2.6"
                    xChannelSelector="R"
                    yChannelSelector="G"
                  />
                </filter>
              ))}
              <filter
                id={uid + '-ink'}
                x="-4%"
                y="-6%"
                width="108%"
                height="112%"
              >
                <feTurbulence
                  type="fractalNoise"
                  baseFrequency="0.045"
                  numOctaves="3"
                  seed="11"
                  result="edge"
                />
                <feDisplacementMap
                  in="SourceGraphic"
                  in2="edge"
                  scale="5"
                  xChannelSelector="R"
                  yChannelSelector="G"
                  result="rough"
                />
                <feTurbulence
                  type="fractalNoise"
                  baseFrequency="0.018 0.32"
                  numOctaves="2"
                  seed="4"
                  result="streak"
                />
                <feColorMatrix
                  in="streak"
                  type="matrix"
                  values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -16 5.6"
                  result="streakA"
                />
                <feTurbulence
                  type="fractalNoise"
                  baseFrequency="0.7"
                  numOctaves="1"
                  seed="9"
                  result="speck"
                />
                <feColorMatrix
                  in="speck"
                  type="matrix"
                  values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -24 7.0"
                  result="speckA"
                />
                <feComposite
                  in="streakA"
                  in2="speckA"
                  operator="arithmetic"
                  k1="0"
                  k2="1"
                  k3="1"
                  k4="0"
                  result="holes"
                />
                <feComposite in="rough" in2="holes" operator="out" />
              </filter>
            </defs>

            <g ref={(el) => setCrewLayerRef(0, el)}>
              <g className="dcf-ground">
                <path
                  className="dcf-draw"
                  pathLength={1}
                  d={ground.d}
                  style={{ '--d': tl.ground + 'ms' } as React.CSSProperties}
                />
                <path
                  className="dcf-tufts dcf-fade"
                  d={ground.tufts}
                  style={
                    { '--d': tl.ground + 500 + 'ms' } as React.CSSProperties
                  }
                />
                {ground.pebbles.map((pb, k) => (
                  <ellipse
                    key={k}
                    className="dcf-pebble dcf-fade"
                    cx={pb.x}
                    cy={pb.y}
                    rx={pb.r * 1.5}
                    ry={pb.r}
                    style={
                      { '--d': tl.ground + 600 + 'ms' } as React.CSSProperties
                    }
                  />
                ))}
              </g>
              {placed
                .filter((p) => p.seat === 'behind')
                .map((p) => renderCrew(p, 'body'))}
            </g>

            {chars.map((c, i) =>
              c === ' ' ? null : (
                <g
                  key={i}
                  className="dcf-letter"
                  style={
                    {
                      '--d': tl.letter(i) + 'ms',
                      '--r': ((hash(i * 2.3) - 0.5) * 9).toFixed(2) + 'deg',
                    } as React.CSSProperties
                  }
                >
                  <g className="dcf-glyph">
                    <text
                      x={layout.x[i]}
                      y={0}
                      fontSize={FONT_SIZE}
                      fontWeight={900}
                      style={{ fontFamily }}
                      filter={'url(#' + uid + '-ink)'}
                    >
                      {c}
                    </text>
                  </g>
                  <path
                    className="dcf-dust"
                    d={
                      'M' +
                      (layout.x[i] - 6) +
                      ' -6 l-16 -6 M' +
                      (layout.x[i] - 4) +
                      ' -16 l-12 -12 M' +
                      (layout.x[i] + layout.w[i] + 6) +
                      ' -6 l16 -6 M' +
                      (layout.x[i] + layout.w[i] + 4) +
                      ' -16 l12 -12'
                    }
                  />
                </g>
              ),
            )}

            <g ref={(el) => setCrewLayerRef(1, el)}>
              {placed
                .filter((p) => p.seat === 'behind')
                .map((p) => renderCrew(p, 'front'))}
              {placed
                .filter((p) => p.seat !== 'behind')
                .map((p) => renderCrew(p, 'body'))}
            </g>

            {interactive &&
              placed.map((p) => {
                const bx =
                  p.flip > 0
                    ? [p.art.box.l, p.art.box.r]
                    : [-p.art.box.r, -p.art.box.l]
                const top = p.art.box.t
                const bottom = p.seat === 'behind' ? -30 : p.art.box.b
                const width = Math.max(
                  (bx[1] - bx[0]) * p.scale,
                  minimumHitSize,
                )
                const height = Math.max(
                  (bottom - top) * p.scale,
                  minimumHitSize,
                )
                return (
                  <rect
                    key={'hit' + p.i}
                    className="dcf-hit"
                    x={p.x + ((bx[0] + bx[1]) * p.scale - width) / 2}
                    y={p.y + ((top + bottom) * p.scale - height) / 2}
                    width={width}
                    height={height}
                    rx={12}
                    role="button"
                    tabIndex={0}
                    aria-label={
                      (p.m.name || p.m.kind) + (p.m.says ? ': ' + p.m.says : '')
                    }
                    onClick={() => poke(p.i)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        poke(p.i)
                      }
                    }}
                  />
                )
              })}
          </svg>

          <div className="dcf-bubbles" aria-live="polite">
            {placed.map((p) =>
              talking === p.i && p.m.says ? (
                <div
                  key={p.i}
                  className={
                    'dcf-bubble' +
                    (p.x > view.x + view.w * 0.72
                      ? ' is-left'
                      : p.x < view.x + view.w * 0.28
                        ? ' is-right'
                        : '')
                  }
                  style={{
                    left: pct(p.x, view.x, view.w),
                    top: pct(p.y + p.art.box.t * p.scale - 6, view.y, view.h),
                  }}
                >
                  {p.m.says}
                </div>
              ) : null,
            )}
          </div>
        </div>

        {doodleList.length > 0 && (
          <div className="dcf-doodles" aria-hidden={!interactive || undefined}>
            {doodleList.map((d, k) => (
              <button
                key={k}
                type="button"
                disabled={!interactive}
                aria-label={'Pecahkan ' + DOODLE_LABELS[d.kind]}
                className="dcf-doodle"
                ref={(el) => setDoodleRef(k, el)}
                style={{
                  width: 48,
                  height: 48,
                  marginLeft: -24,
                  marginTop: -24,
                }}
                onClick={() => popDoodle(k)}
                onFocus={(event) => {
                  if (event.currentTarget.matches(':focus-visible')) {
                    focusDoodle(k)
                  }
                }}
              >
                <span
                  className="dcf-doodle-in"
                  style={
                    { '--d': tl.doodles + k * 70 + 'ms' } as React.CSSProperties
                  }
                >
                  <svg
                    viewBox="-16 -16 32 32"
                    width={d.size}
                    height={d.size}
                    aria-hidden="true"
                  >
                    <Doodle kind={d.kind} />
                  </svg>
                </span>
              </button>
            ))}
          </div>
        )}

        <div className="dcf-cta">
          <p className="dcf-tagline">
            {words.map((w, k) => (
              <span
                key={k}
                className="dcf-word"
                style={{ '--d': tl.word(k) + 'ms' } as React.CSSProperties}
              >
                {w}{' '}
              </span>
            ))}
          </p>
          {actions.length > 0 && (
            <div className="dcf-actions">
              {actions.map((a, k) => {
                const inner = (
                  <>
                    {a.icon && <DoodleIcon kind={a.icon} />}
                    <span>{a.label}</span>
                  </>
                )
                const cls =
                  'dcf-btn dcf-pop ' +
                  (a.variant === 'outline' ? 'is-outline' : 'is-solid')
                const st = { '--d': tl.action(k) + 'ms' } as React.CSSProperties
                return a.href ? (
                  <a
                    key={a.label}
                    className={cls}
                    style={st}
                    href={a.href}
                    onClick={a.onClick}
                  >
                    {inner}
                  </a>
                ) : (
                  <button
                    key={a.label}
                    type="button"
                    className={cls}
                    style={st}
                    onClick={a.onClick}
                  >
                    {inner}
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {(copyright || legal.length > 0 || socials.length > 0 || backToTop) && (
        <div
          className="dcf-bar dcf-rise"
          style={{ '--d': '120ms' } as React.CSSProperties}
        >
          <p className="dcf-copy">{copyright}</p>
          {legal.length > 0 && (
            <ul className="dcf-inline">
              {legal.map((l) => (
                <li key={l.label}>
                  <Link link={l} className="dcf-link" />
                </li>
              ))}
            </ul>
          )}
          {socials.length > 0 && (
            <ul className="dcf-inline dcf-socials">
              {socials.map((l) => (
                <li key={l.label}>
                  <Link link={l} className="dcf-link" />
                </li>
              ))}
            </ul>
          )}
          {backToTop && (
            <button
              type="button"
              className="dcf-totop"
              aria-label="Kembali ke atas"
              onClick={toTop}
            >
              <span>Back to top</span>
              <svg
                viewBox="0 0 24 24"
                width="18"
                height="18"
                aria-hidden="true"
              >
                <path d="M12 20 C11 14 12.5 9 12 4 M6 10 C8 8 10 6 12 4 C14 6 16 8 18.5 9.5" />
              </svg>
            </button>
          )}
        </div>
      )}
      {showMotionControl && (
        <div className="dcf-motion-control">
          <button
            type="button"
            className="dcf-motion-toggle"
            disabled={reduced}
            aria-pressed={paused || reduced}
            onClick={() => setPaused((value) => !value)}
          >
            <span aria-hidden="true">{motionDisabled ? '▷' : 'Ⅱ'}</span>
            {reduced
              ? 'Animasi dikurangi'
              : paused
                ? 'Putar animasi'
                : 'Jeda animasi'}
          </button>
        </div>
      )}
    </footer>
  )
}
