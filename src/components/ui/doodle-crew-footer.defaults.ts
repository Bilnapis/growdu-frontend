import type {
  CrewMember,
  DoodleKind,
  FooterAction,
  FooterColumn,
} from './doodle-crew-footer.types'

export const PRESETS = {
  auto: {
    background: 'var(--color-surface, #ffffff)',
    ink: 'var(--color-text, #0d0d0d)',
    accent: '#ff6b2c',
  },
  paper: { background: '#ffffff', ink: '#0d0d0d', accent: '#ff6b2c' },
  night: { background: '#0e0e10', ink: '#f4f1ea', accent: '#ff8a3d' },
  riso: { background: '#f4f2ff', ink: '#2433c9', accent: '#ff4f8b' },
  sunny: { background: '#ffd94a', ink: '#141414', accent: '#e8402a' },
}

export const DEFAULT_CREW: CrewMember[] = [
  {
    kind: 'yeti',
    letter: 0,
    seat: 'front',
    offset: -0.32,
    name: 'Bruno',
    says: 'Hungry. Got snacks?',
  },
  {
    kind: 'bird',
    letter: 1,
    seat: 'top',
    offset: 0.02,
    name: 'Pip',
    says: 'Tweet us! Seriously.',
  },
  {
    kind: 'mushroom',
    letter: 2,
    seat: 'front',
    offset: 0.12,
    scale: 0.95,
    name: 'Morel',
    says: "I'm a fun guy.",
  },
  {
    kind: 'kid',
    letter: 4,
    seat: 'top',
    offset: -0.05,
    name: 'Juno',
    says: 'Up here! Best seat in the house.',
  },
  {
    kind: 'ghost',
    letter: 6,
    seat: 'behind',
    offset: 0,
    name: 'Boo',
    says: 'Boo! …sorry. Hi.',
  },
  {
    kind: 'cat',
    letter: 7,
    seat: 'front',
    offset: 0.42,
    flip: true,
    name: 'Patch',
    says: 'Arr. Nice cursor.',
  },
]

export const DEFAULT_COLUMNS: FooterColumn[] = [
  {
    title: 'Play',
    links: [
      { label: 'Download', href: '#' },
      { label: 'Patch notes', href: '#' },
      { label: 'Roadmap', href: '#' },
      { label: 'Wiki', href: '#' },
    ],
  },
  {
    title: 'Shop',
    links: [
      { label: 'Sticker packs', href: '#' },
      { label: 'Plushies', href: '#' },
      { label: 'Art prints', href: '#' },
      { label: 'Gift cards', href: '#' },
    ],
  },
  {
    title: 'Community',
    links: [
      { label: 'Discord', href: '#' },
      { label: 'Fan art', href: '#' },
      { label: 'Events', href: '#' },
      { label: 'Creators', href: '#' },
    ],
  },
  {
    title: 'Studio',
    links: [
      { label: 'About', href: '#' },
      { label: 'Careers', href: '#' },
      { label: 'Press kit', href: '#' },
      { label: 'Contact', href: '#' },
    ],
  },
]

export const DEFAULT_ACTIONS: FooterAction[] = [
  {
    label: 'Grab a sticker pack',
    href: '#',
    icon: 'sandwich',
    variant: 'outline',
  },
  { label: 'Play free', href: '#', icon: 'bolt', variant: 'solid' },
]

export const DEFAULT_DOODLES: DoodleKind[] = [
  'flame',
  'sandwich',
  'star',
  'flame',
  'heart',
  'sandwich',
  'bolt',
  'sparkle',
]

export const DOODLE_LABELS: Record<DoodleKind, string> = {
  flame: 'api',
  sandwich: 'roti',
  star: 'bintang',
  heart: 'hati',
  bolt: 'kilat',
  sparkle: 'kilau',
  spiral: 'spiral',
  plane: 'pesawat kertas',
}
