import type { Art } from './doodle-crew-footer.art'
import type { Seat } from './doodle-crew-footer.utils'

export type CrewKind = 'yeti' | 'kid' | 'bird' | 'cat' | 'ghost' | 'mushroom'
export type DoodleKind =
  | 'flame'
  | 'sandwich'
  | 'star'
  | 'heart'
  | 'bolt'
  | 'sparkle'
  | 'spiral'
  | 'plane'
export type DoodleCrewPreset = 'auto' | 'paper' | 'night' | 'riso' | 'sunny'

export interface CrewMember {
  kind: CrewKind
  /** Index of the wordmark letter it lives on. */
  letter: number
  /** `front` stands before the letter, `top` sits on it, `behind` peeks over it. Defaults per kind. */
  seat?: Seat
  /** Slides it along the letter, in letter widths. 0 is centred. */
  offset?: number
  /** Size relative to the letter. Defaults to 1. */
  scale?: number
  /** Faces the other way. */
  flip?: boolean
  /** Used in its accessible label. */
  name?: string
  /** What it says when clicked. */
  says?: string
}

export interface FooterLink {
  label: string
  href?: string
}

export interface FooterColumn {
  title: string
  links: FooterLink[]
}

export interface FooterAction {
  label: string
  href?: string
  icon?: DoodleKind
  variant?: 'solid' | 'outline'
  onClick?: () => void
}

export interface DoodleCrewFooterProps {
  /** The giant word. Short, upper case, 4–9 letters reads best. */
  wordmark?: string
  /** Brand name, top left. */
  brand?: string
  /** One or two sentences under the brand. */
  blurb?: string
  /** The line under the wordmark. */
  tagline?: string
  columns?: FooterColumn[]
  /** The pill buttons under the tagline. */
  actions?: FooterAction[]
  /** Bottom bar, left. */
  copyright?: string
  legal?: FooterLink[]
  socials?: FooterLink[]
  /** Shows a back-to-top button in the bottom bar. Defaults to true. */
  backToTop?: boolean
  crew?: CrewMember[]
  /** Which doodles drift around the word. An empty list turns them off. */
  doodles?: DoodleKind[]
  /** How many doodles at a time. Defaults to 12. */
  doodleCount?: number
  /** `auto` follows the page's --color-background / --color-foreground tokens. */
  preset?: DoodleCrewPreset
  palette?: { background?: string; ink?: string; accent?: string }
  /** Display face for the wordmark. Heavy grotesks stamp best. */
  fontFamily?: string
  /** Face for the tagline and blurb. */
  serifFamily?: string
  /** Letter spacing of the wordmark, in em. Defaults to -0.02. */
  tracking?: number
  /** Pointer, hover and click play. Defaults to true. */
  interactive?: boolean
  /** Shows the animation playback control. Defaults to true. */
  showMotionControl?: boolean
  /** Minimum height, a definite length. The footer grows past it if its content needs to. */
  height?: string
  className?: string
}

export type PlacedCrew = {
  i: number
  m: CrewMember
  art: Art
  seat: Seat
  scale: number
  x: number
  y: number
  flip: number
}

export type DoodleParticle = { kind: DoodleKind; size: number; seed: number }
