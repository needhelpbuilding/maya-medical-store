/**
 * Maya Hospital brand kit — typed mirror of src/styles/maya-theme.css.
 *
 * Use these where CSS variables are not available (OG images, canvas, charts,
 * emails, inline SVG). In stylesheets prefer the CSS variables, e.g.
 * `color: var(--maya-color-primary)`. Keep both files in sync.
 */

export const colors = {
  navy900: "#12314e",
  navy800: "#123f7a",
  navy750: "#123d76",
  blue700: "#0062bd",
  blue600: "#0070d7",
  blue400: "#39a0ff",
  blue300: "#2863a7",
  slate600: "#50677d",
  slate650: "#415e78",
  slate700: "#39556d",
  mist100: "#d9edff",
  mist200: "#d1e5f5",
  grey300: "#d3d3d3",
  white: "#ffffff",
  black: "#000000",
  surface50: "#f6fafe",
  surface100: "#f5faff",
  surface150: "#f1f7fd",
  surface200: "#edf6ff",
  line100: "#e1edf7",
  line200: "#dceaf7",
  line300: "#d9e8f5",
  line400: "#c7e4ff",
  star: "#ffa200",
  successWash: "#e7f3ff",
  danger: "#b3261e",
} as const;

export const semanticColors = {
  primary: colors.navy800,
  primaryStrong: colors.navy900,
  accent: colors.blue600,
  accentStrong: colors.blue700,
  heading: colors.navy900,
  text: colors.slate600,
  textMuted: colors.slate650,
  border: colors.line200,
  onPrimary: colors.white,
} as const;

export const fonts = {
  /** Headings, navigation, buttons, UI labels. */
  sans: "Montserrat",
  /** Supporting body copy. */
  body: "Montserrat Alternates",
  /** "Maya Hospital" wordmark. */
  brand: "Cinzel",
  /** Hindi / Devanagari text. */
  devanagari: "Anek Devanagari",
} as const;

export const fontWeights = { regular: 400, medium: 500, bold: 700 } as const;

/** [font-size px, line-height] */
export const typeScale = {
  displayXl: [75, 1.13],
  displayLg: [50, 1.25],
  displayMd: [44, 1.25],
  displaySm: [42, 54 / 42],
  headingLg: [30.667, 1.4],
  headingMd: [25, 1.25],
  headingSm: [22, 1.25],
  lead: [20, 1.4],
  bodyLg: [19, 1.65],
  body: [18, 1.45],
  button: [17, 1.4],
  bodyMd: [16, 1.55],
  bodySm: [15, 1.55],
  caption: [13, 1.45],
  label: [12, 1.4],
  micro: [11, 1.4],
} as const;

export const radii = {
  xs: 6,
  sm: 10,
  md: 12,
  lg: 20,
  xl: 24,
  "2xl": 30,
  "3xl": 32,
  tab: 50,
  swoop: 96,
  swoopLg: 148,
  card: 30.667,
  pill: 999,
} as const;

export const layout = {
  frameMax: 1440,
  contentMax: 1312,
  gutter: 64,
  gutterMobile: 20,
  buttonHeight: 56,
  buttonHeightLg: 64,
  navHeight: 96,
  utilityBarHeight: 34,
} as const;

/** Booking-flow surface gradients as [from, to] stop pairs. */
export const surfaceGradients = {
  strong: ["#c9e5fd 0%", "#add4fb 83.333%"],
  soft: ["#f7fbff 0%", "#e5f2ff 89.286%"],
  aqua: ["#eaf9ff 0%", "#c2e6f4 83.333%"],
} as const;

/** Motion. Springs are damped (ζ 0.72 / 0.86); CSS uses linear() samples of them. */
export const motion = {
  springDurationMs: 760,
  springSnappyDurationMs: 460,
  revealDistancePx: 18,
  revealStaggerMs: 55,
} as const;
