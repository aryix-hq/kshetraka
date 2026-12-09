export type ThemeMode = "dark" | "light";

export type PaletteToken =
  | "ochre-saffron"
  | "peacock-teal"
  | "vermilion-terracotta"
  | "indus-cerulean"
  | "cardamom-sage"
  | "marigold-amber"
  | "sandstone-rose"
  | "malabar-olive"
  | "ganga-cobalt"
  | "coral-rust"
  | "turmeric-gold"
  | "deccan-slate";

export interface PaletteSwatch {
  dark: string;
  light: string;
  label: string;
}

/**
 * 12 colorblind-safe qualitative choropleth tokens (Okabe-Ito / Paul Tol principles).
 * Calibrated for WCAG AA boundary contrast against Archival Obsidian (dark) and Archival Vellum (light).
 */
export const CHOROPLETH_PALETTE: Record<PaletteToken, PaletteSwatch> = {
  "ochre-saffron": { dark: "#D99338", light: "#C77A1C", label: "Ochre Saffron" },
  "peacock-teal": { dark: "#2D9C8F", light: "#1B7D72", label: "Peacock Teal" },
  "vermilion-terracotta": { dark: "#D46246", light: "#B8472D", label: "Vermilion Terracotta" },
  "indus-cerulean": { dark: "#4C8CC4", light: "#2B6AA3", label: "Indus Cerulean" },
  "cardamom-sage": { dark: "#6FA864", light: "#4C8242", label: "Cardamom Sage" },
  "marigold-amber": { dark: "#E6B84C", light: "#B88A18", label: "Marigold Amber" },
  "sandstone-rose": { dark: "#CC798E", light: "#A64D64", label: "Sandstone Rose" },
  "malabar-olive": { dark: "#9CA64E", light: "#6E7822", label: "Malabar Olive" },
  "ganga-cobalt": { dark: "#5E74B8", light: "#3A5096", label: "Ganga Cobalt" },
  "coral-rust": { dark: "#C77858", light: "#9E5234", label: "Coral Rust" },
  "turmeric-gold": { dark: "#C9A438", light: "#947614", label: "Turmeric Gold" },
  "deccan-slate": { dark: "#7E93A6", light: "#556B7D", label: "Deccan Slate" }
};

export function isValidPaletteToken(token: string): token is PaletteToken {
  return Object.hasOwn(CHOROPLETH_PALETTE, token);
}

export function resolvePaletteHex(token: string, theme: ThemeMode): string {
  if (isValidPaletteToken(token)) {
    return CHOROPLETH_PALETTE[token][theme];
  }
  return CHOROPLETH_PALETTE["deccan-slate"][theme];
}
