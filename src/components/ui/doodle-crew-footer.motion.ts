import * as React from 'react'
import {
  clamp,
  hash,
  lookAt,
  stepFloater,
  type Floater,
} from './doodle-crew-footer.utils'
import type { PlacedCrew, DoodleParticle } from './doodle-crew-footer.types'

const useIso =
  typeof window !== 'undefined' ? React.useLayoutEffect : React.useEffect

type Simulation = {
  floaters: Floater[]
  w: number
  h: number
  px: number
  py: number
  inside: boolean
  seed: number
  start: number
  gaze: {
    tx: number
    ty: number
    next: number
    blinkAt: number
    blink: number
    offsets: { x: number; y: number }[]
  }[]
}

function paintDoodles(s: Simulation, elements: (HTMLButtonElement | null)[]) {
  const k = clamp(s.w / 1100, 0.5, 1)
  for (let i = 0; i < s.floaters.length; i++) {
    const el = elements[i]
    const f = s.floaters[i]
    if (!el || !f) continue
    let sc = k
    let op = 1
    if (f.pop > 0) {
      const age = 1.4 - f.pop
      sc = k * (1 + Math.min(1, age / 0.3) * 0.7)
      op = Math.max(0, 1 - age / 0.3)
    }
    el.style.transform =
      'translate3d(' +
      f.x.toFixed(1) +
      'px,' +
      f.y.toFixed(1) +
      'px,0) rotate(' +
      f.rot.toFixed(1) +
      'deg) scale(' +
      sc.toFixed(3) +
      ')'
    el.style.opacity = String(op)
    const halfSize = 24 * sc * Math.SQRT2
    const withinBounds =
      f.x >= halfSize &&
      f.x <= s.w - halfSize &&
      f.y >= halfSize &&
      f.y <= s.h - halfSize
    el.style.visibility = op > 0.01 && withinBounds ? 'visible' : 'hidden'
  }
}

type DoodleMotionOptions = {
  placed: PlacedCrew[]
  doodleList: DoodleParticle[]
  viewWidth: number
  doodleDelay: number
  interactive: boolean
  uid: string
}

export function useDoodleMotion({
  placed,
  doodleList,
  viewWidth,
  doodleDelay,
  interactive,
  uid,
}: DoodleMotionOptions) {
  const rootRef = React.useRef<HTMLElement | null>(null)
  const svgRef = React.useRef<SVGSVGElement | null>(null)
  const worldRef = React.useRef<HTMLDivElement | null>(null)
  const crewLayerRefs = React.useRef<(SVGGElement | null)[]>([])
  const eyeRefs = React.useRef<
    { blink: SVGGElement | null; pupil: SVGGElement | null }[][]
  >([])
  const doodleRefs = React.useRef<(HTMLButtonElement | null)[]>([])

  const [play, setPlay] = React.useState(
    () => typeof IntersectionObserver === 'undefined',
  )
  const [reduced, setReduced] = React.useState(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const [paused, setPaused] = React.useState(false)
  const [visible, setVisible] = React.useState(
    () => typeof IntersectionObserver === 'undefined',
  )
  const [pageVisible, setPageVisible] = React.useState(
    () => typeof document === 'undefined' || !document.hidden,
  )
  const [minimumHitSize, setMinimumHitSize] = React.useState(48)
  const motionDisabled = reduced || paused
  const canAnimate = visible && pageVisible && !motionDisabled
  const [talking, setTalking] = React.useState(-1)
  const [hopping, setHopping] = React.useState(-1)
  const talkTimer = React.useRef(0)
  const hopFrame = React.useRef(0)
  React.useEffect(() => {
    if (!motionDisabled) return
    for (const eyes of eyeRefs.current) {
      for (const eye of eyes) eye.blink?.removeAttribute('transform')
    }
  }, [motionDisabled])

  const sim = React.useRef<Simulation>({
    floaters: [],
    w: 0,
    h: 0,
    px: NaN,
    py: NaN,
    inside: false,
    gaze: [],
    seed: 1,
    start: 0,
  })

  // Lay the doodles out once the world has a size; keep them when it resizes.
  useIso(() => {
    const el = worldRef.current
    if (!el) return
    const s = sim.current
    const size = () => {
      const r = el.getBoundingClientRect()
      const svgWidth = svgRef.current?.getBoundingClientRect().width ?? 0
      if (svgWidth > 0) setMinimumHitSize((24 * viewWidth) / svgWidth)
      const ow = s.w
      const oh = s.h
      s.w = r.width
      s.h = r.height
      if (s.floaters.length !== doodleList.length || !ow) {
        s.floaters = doodleList.map((_, k) => ({
          x:
            (0.04 +
              0.92 *
                ((k + hash(k * 9.1) * 0.8) / Math.max(1, doodleList.length))) *
            r.width,
          y: (0.02 + hash(k * 3.3) * 0.56) * r.height,
          vx: 0,
          vy: 0,
          rot: (hash(k * 1.7) - 0.5) * 50,
          vr: (hash(k * 6.1) - 0.5) * 30,
          fall: 9 + hash(k * 2.9) * 16,
          phase: hash(k * 8.3) * Math.PI * 2,
          pop: 0,
        }))
      } else if (ow && oh) {
        for (const f of s.floaters) {
          f.x *= r.width / ow
          f.y *= r.height / oh
        }
      }
      paintDoodles(s, doodleRefs.current)
    }
    size()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(size)
    ro.observe(el)
    return () => ro.disconnect()
  }, [doodleList, viewWidth])

  // ---- reduced motion ----
  React.useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const on = () => setReduced(mq.matches)
    on()
    mq.addEventListener?.('change', on)
    return () => mq.removeEventListener?.('change', on)
  }, [])

  // ---- the storyboard starts when the footer comes into view; the loop sleeps off-screen ----
  React.useEffect(() => {
    const root = rootRef.current
    if (!root) return
    if (typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          setVisible(e.isIntersecting)
          if (e.isIntersecting && e.intersectionRatio > 0.12) setPlay(true)
        }
      },
      { threshold: [0, 0.12, 0.3] },
    )
    io.observe(root)
    return () => io.disconnect()
  }, [])

  React.useEffect(() => {
    const onVisibilityChange = () => setPageVisible(!document.hidden)
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () =>
      document.removeEventListener('visibilitychange', onVisibilityChange)
  }, [])

  // ---- the living loop: eyes, blinks, doodles, line boil ----
  React.useEffect(() => {
    if (!canAnimate) return
    const s = sim.current
    let raf = 0
    let last = performance.now()
    let boilAt = 0
    let boil = 0
    const rand = () => {
      s.seed = (s.seed * 16807) % 2147483647
      return s.seed / 2147483647
    }
    const svgPoint = (svg: SVGSVGElement, cx: number, cy: number) => {
      const m = svg.getScreenCTM()
      if (!m) return null
      const inv = m.inverse()
      return {
        x: inv.a * cx + inv.c * cy + inv.e,
        y: inv.b * cx + inv.d * cy + inv.f,
      }
    }
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      if (document.hidden) {
        last = now
        return
      }
      if (play && !s.start) s.start = now
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const t = now / 1000
      const svg = svgRef.current
      const world = worldRef.current

      // eyes
      let target: { x: number; y: number } | null = null
      if (svg && s.inside && interactive) target = svgPoint(svg, s.px, s.py)
      for (let c = 0; c < placed.length; c++) {
        const p = placed[c]
        const g = (s.gaze[c] ||= {
          tx: 0,
          ty: 0,
          next: 0,
          blinkAt: t + 1 + hash(c * 3.7) * 3,
          blink: 0,
          offsets: [],
        })
        if (!target && t > g.next) {
          // idle: glance somewhere, now and then at a neighbour
          const other =
            placed[
              (c + 1 + Math.floor(rand() * Math.max(1, placed.length - 1))) %
                placed.length
            ]
          if (other && rand() < 0.45) {
            g.tx = other.x
            g.ty = other.y - 60 * other.scale
          } else {
            g.tx = p.x + (rand() - 0.5) * 900
            g.ty = p.y - 80 * p.scale + (rand() - 0.5) * 500
          }
          g.next = t + 1.4 + rand() * 2.6
        }
        if (t > g.blinkAt) {
          g.blink = 0.16
          g.blinkAt = t + 2.2 + rand() * 4
        }
        g.blink = Math.max(0, g.blink - dt)
        const lid =
          g.blink > 0 ? 0.12 + (Math.abs(g.blink - 0.08) / 0.08) * 0.88 : 1
        const eyes = eyeRefs.current[c] || []
        for (let e = 0; e < p.art.eyes.length; e++) {
          const eye = p.art.eyes[e]
          const ex = p.x + eye.x * p.scale * p.flip
          const ey = p.y + eye.y * p.scale
          const tx = target ? target.x : g.tx
          const ty = target ? target.y : g.ty
          const o = lookAt(ex, ey, tx, ty, eye.max, 220)
          const ref = eyes[e]
          if (!ref) continue
          const prev = g.offsets[e] ?? { x: 0, y: 0 }
          const ease = Math.min(1, dt * (target ? 14 : 6))
          const nx = prev.x + (o.x * p.flip - prev.x) * ease
          const ny = prev.y + (o.y - prev.y) * ease
          g.offsets[e] = { x: nx, y: ny }
          if (ref.pupil)
            ref.pupil.setAttribute(
              'transform',
              'translate(' + nx.toFixed(2) + ' ' + ny.toFixed(2) + ')',
            )
          if (ref.blink)
            ref.blink.setAttribute(
              'transform',
              'translate(0 ' +
                (eye.y * (1 - lid)).toFixed(2) +
                ') scale(1 ' +
                lid.toFixed(3) +
                ')',
            )
        }
      }

      // doodles
      if (world && s.floaters.length) {
        const started = play && s.start ? now - s.start > doodleDelay : false
        if (started) {
          const r = world.getBoundingClientRect()
          const px = s.inside && interactive ? s.px - r.left : NaN
          const py = s.inside && interactive ? s.py - r.top : NaN
          for (let i = 0; i < s.floaters.length; i++) {
            if (document.activeElement !== doodleRefs.current[i]) {
              stepFloater(s.floaters[i], dt, t, s.w, s.h, px, py, 110, rand)
            }
          }
          paintDoodles(s, doodleRefs.current)
        }
      }

      // line boil: three hand-drawn takes swapped at 8 fps
      if (now - boilAt > 125) {
        boilAt = now
        boil = (boil + 1) % 3
        const f = 'url(#' + uid + '-boil' + boil + ')'
        for (const el of crewLayerRefs.current)
          if (el) el.setAttribute('filter', f)
      }
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [placed, play, canAnimate, interactive, uid, doodleDelay])

  React.useEffect(
    () => () => {
      window.clearTimeout(talkTimer.current)
      cancelAnimationFrame(hopFrame.current)
    },
    [],
  )

  const onPointerMove = (e: React.PointerEvent) => {
    const s = sim.current
    s.px = e.clientX
    s.py = e.clientY
    s.inside = true
  }
  const onPointerLeave = () => {
    sim.current.inside = false
  }

  const poke = (c: number) => {
    if (!interactive) return
    setTalking(c)
    setHopping(-1)
    cancelAnimationFrame(hopFrame.current)
    if (!motionDisabled)
      hopFrame.current = requestAnimationFrame(() => setHopping(c))
    window.clearTimeout(talkTimer.current)
    talkTimer.current = window.setTimeout(() => {
      setTalking(-1)
      setHopping(-1)
    }, 2600)
  }

  const popDoodle = (k: number) => {
    if (!interactive) return
    const f = sim.current.floaters[k]
    if (f && f.pop <= 0) {
      f.pop = motionDisabled ? 1.05 : 1.4
      paintDoodles(sim.current, doodleRefs.current)
    }
  }

  const toTop = () => {
    if (typeof window === 'undefined') return
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' })
  }

  // A moving doodle can be outside the clipped world when reached by Tab.
  const focusDoodle = (index: number) => {
    const state = sim.current
    const floater = state.floaters[index]
    if (!floater || !state.w || !state.h) return
    const marginX = Math.min(40, state.w / 2)
    const marginY = Math.min(40, state.h / 2)
    floater.x = clamp(floater.x, marginX, state.w - marginX)
    floater.y = clamp(floater.y, marginY, state.h - marginY)
    paintDoodles(state, doodleRefs.current)
  }

  const setCrewLayerRef = (index: number, element: SVGGElement | null) => {
    crewLayerRefs.current[index] = element
  }
  const setEyeRef = (
    member: number,
    eye: number,
    part: 'blink' | 'pupil',
    element: SVGGElement | null,
  ) => {
    const eyes = (eyeRefs.current[member] ??= [])
    const pair = (eyes[eye] ??= { blink: null, pupil: null })
    pair[part] = element
  }
  const setDoodleRef = (index: number, element: HTMLButtonElement | null) => {
    doodleRefs.current[index] = element
  }

  return {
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
  }
}
