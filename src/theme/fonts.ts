import { Anek_Devanagari, Cinzel, Montserrat, Montserrat_Alternates } from "next/font/google";

/**
 * Maya Hospital brand typefaces (self-hosted by next/font).
 *
 * Each font exposes a CSS variable that `src/styles/maya-theme.css` maps onto
 * the semantic `--maya-font-*` tokens. Use the semantic tokens in styles, not
 * these raw variables.
 */

/** Headings, navigation, buttons and UI labels. */
export const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  display: "swap",
  variable: "--font-montserrat",
});

/** Supporting body copy and descriptions. */
export const montserratAlternates = Montserrat_Alternates({
  subsets: ["latin"],
  weight: ["400"],
  display: "swap",
  variable: "--font-montserrat-alternates",
});

/** The "Maya Hospital" wordmark only. */
export const cinzel = Cinzel({
  subsets: ["latin"],
  weight: ["400"],
  display: "swap",
  variable: "--font-cinzel",
});

/**
 * Hindi (Devanagari) text such as "अस्पताल हेल्पलाइन", and the Hindi mode of
 * the booking flow. The Latin subset keeps mixed lines ("अपनी भाषा चुनें /
 * Choose the language…") and digits in the same face; unicode-range means it
 * only downloads where Latin text actually uses this family.
 */
export const anekDevanagari = Anek_Devanagari({
  subsets: ["devanagari", "latin"],
  weight: ["500"],
  display: "swap",
  preload: false,
  variable: "--font-anek-devanagari",
});

/** Class names to put on <html> so every brand font variable is defined. */
export const brandFontVariables = [
  montserrat.variable,
  montserratAlternates.variable,
  cinzel.variable,
  anekDevanagari.variable,
].join(" ");
