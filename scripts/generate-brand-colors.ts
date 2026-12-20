/**
 * Writes src/theme/brand-colors.ts: the two 12-step Park UI scales (accent +
 * grey) built from De Sering's brand colours in src/theme/brand.ts.
 *
 *   bun scripts/generate-brand-colors.ts
 *
 * How the scales are made: every step keeps the lightness of the Park UI
 * scale it replaces (olive for the accent, sand for the grey), so the
 * component recipes keep the contrast they were designed with. The hue comes
 * from the brand colour, and the chroma follows a fixed curve per step. Two
 * steps are pinned to the brand itself: accent 9 (solid buttons, the selected
 * day) is the brand olive, and grey 4 (the page ground) is the brand
 * off-white. The alpha steps are the colours that, laid over white (light)
 * or the dark page (dark), give the solid step.
 *
 * The script prints the contrast of the pairs the interface relies on and
 * exits with an error if one falls below WCAG's 4.5:1 for text.
 */
import { writeFileSync } from "node:fs";
import olive from "@park-ui/panda-preset/colors/olive";
import sand from "@park-ui/panda-preset/colors/sand";
import { BRAND } from "../src/theme/brand";

type Rgb = [number, number, number];
type Oklch = [l: number, c: number, h: number];

const toLinear = (c: number) =>
  c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
const fromLinear = (c: number) =>
  c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;

const hexToRgb = (hex: string): Rgb => [
  Number.parseInt(hex.slice(1, 3), 16) / 255,
  Number.parseInt(hex.slice(3, 5), 16) / 255,
  Number.parseInt(hex.slice(5, 7), 16) / 255,
];

const rgbToHex = (rgb: Rgb) =>
  `#${rgb
    .map((c) =>
      Math.round(Math.min(1, Math.max(0, c)) * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;

const rgbToOklch = (rgb: Rgb): Oklch => {
  const [r, g, b] = rgb.map(toLinear);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [
    L,
    Math.hypot(A, B),
    ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360,
  ];
};

/** OKLCH to sRGB, unclamped (a channel outside 0–1 means out of gamut). */
const oklchToRgbRaw = ([L, C, h]: Oklch): Rgb => {
  const a = C * Math.cos((h * Math.PI) / 180);
  const b = C * Math.sin((h * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    fromLinear(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    fromLinear(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    fromLinear(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  ];
};

/** OKLCH to hex, lowering chroma until the colour fits in sRGB. */
const oklchToHex = ([L, C, h]: Oklch) => {
  let c = C;
  let rgb = oklchToRgbRaw([L, c, h]);
  while (rgb.some((v) => v < -0.0005 || v > 1.0005) && c > 0) {
    c -= 0.001;
    rgb = oklchToRgbRaw([L, c, h]);
  }
  return rgbToHex(rgb);
};

const luminance = (hex: string) => {
  const [r, g, b] = hexToRgb(hex).map(toLinear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

/** The colour that, at the least opacity, lays over `bg` to give `target`. */
const alphaOver = (target: string, bg: string) => {
  const t = hexToRgb(target);
  const b = hexToRgb(bg);
  const alpha = Math.max(
    ...t.map((tc, i) =>
      tc > b[i] ? (tc - b[i]) / (1 - b[i]) : tc < b[i] ? (b[i] - tc) / b[i] : 0,
    ),
  );
  if (alpha === 0) return `${bg}00`;
  const rgb = t.map((tc, i) => b[i] + (tc - b[i]) / alpha) as Rgb;
  const a = Math.round(alpha * 255)
    .toString(16)
    .padStart(2, "0");
  return `${rgbToHex(rgb)}${a}`;
};

type Scale = Record<string, string>; // "1".."12"

const lightnessOf = (
  mod: { tokens: unknown },
  mode: "light" | "dark",
  step: number,
) => {
  const tokens = mod.tokens as Record<
    string,
    Record<string, { value: string }>
  >;
  return rgbToOklch(hexToRgb(tokens[mode][String(step)].value))[0];
};

const STEPS = Array.from({ length: 12 }, (_, i) => i + 1);

// --- The accent: brand olive -------------------------------------------------

const [, BRAND_C, BRAND_H] = rgbToOklch(hexToRgb(BRAND.olive));

/** Chroma per step, as a share of the brand olive's chroma. */
const ACCENT_CHROMA_LIGHT = [
  0.06, 0.12, 0.25, 0.36, 0.47, 0.58, 0.72, 0.88, 1, 1.02, 1, 0.6,
];
const ACCENT_CHROMA_DARK = [
  0.12, 0.18, 0.28, 0.4, 0.5, 0.6, 0.74, 0.9, 1.1, 1.12, 1, 0.35,
];

const accentLight: Scale = Object.fromEntries(
  STEPS.map((step) => {
    if (step === 9) return [step, BRAND.olive.toLowerCase()];
    // Steps 10 to 12 sit around the dark brand olive, not Park UI's
    // mid-grey olive: 10 is the hover (a touch lighter), 11 readable text,
    // 12 near-black text.
    const L =
      { 10: 0.45, 11: 0.47, 12: 0.27 }[step] ??
      lightnessOf(olive, "light", step);
    return [
      step,
      oklchToHex([L, BRAND_C * ACCENT_CHROMA_LIGHT[step - 1], BRAND_H]),
    ];
  }),
);

const accentDark: Scale = Object.fromEntries(
  STEPS.map((step) => {
    // In the dark the solid steps sit a little lighter than the brand olive,
    // so a button still stands out from the dark page.
    const L =
      { 9: 0.46, 10: 0.51, 11: 0.8, 12: 0.95 }[step] ??
      lightnessOf(olive, "dark", step);
    return [
      step,
      oklchToHex([L, BRAND_C * ACCENT_CHROMA_DARK[step - 1], BRAND_H]),
    ];
  }),
);

// --- The grey: warm, on the brand off-white ---------------------------------

const [, OFF_C, OFF_H] = rgbToOklch(hexToRgb(BRAND.offWhite));

const grayLight: Scale = Object.fromEntries(
  STEPS.map((step) => {
    if (step === 4) return [step, BRAND.offWhite.toLowerCase()];
    // The page ground (4) is lighter than sand's, so 1 to 3 close up
    // between near-white and the off-white.
    const L =
      { 1: 0.994, 2: 0.986, 3: 0.973 }[step] ??
      lightnessOf(sand, "light", step);
    const c =
      step <= 4 ? OFF_C * (step / 4) : Math.max(OFF_C, 0.0035 + step * 0.0006);
    return [step, oklchToHex([L, c, OFF_H])];
  }),
);

const grayDark: Scale = Object.fromEntries(
  STEPS.map((step) => {
    const L = lightnessOf(sand, "dark", step);
    return [step, oklchToHex([L, 0.002 + step * 0.0007, OFF_H])];
  }),
);

// --- Checks ------------------------------------------------------------------

const checks: [label: string, fg: string, bg: string, min: number][] = [
  ["Button label on accent 9 (light)", BRAND.offWhite, accentLight[9], 4.5],
  [
    "Button label on accent 10 (light hover)",
    BRAND.offWhite,
    accentLight[10],
    4.5,
  ],
  ["Button label on accent 9 (dark)", BRAND.offWhite, accentDark[9], 4.5],
  ["Accent 11 text on the page (light)", accentLight[11], grayLight[4], 4.5],
  ["Accent 11 text on a card (light)", accentLight[11], "#ffffff", 4.5],
  ["Accent 11 text on the page (dark)", accentDark[11], grayDark[2], 4.5],
  ["Text (grey 12) on the page (light)", grayLight[12], grayLight[4], 4.5],
  [
    "Muted text (grey 11) on the page (light)",
    grayLight[11],
    grayLight[4],
    4.5,
  ],
  ["Muted text (grey 11) on a card (light)", grayLight[11], "#ffffff", 4.5],
  ["Muted text (grey 11) on the page (dark)", grayDark[11], grayDark[2], 4.5],
  ["Subtle text (grey 10) on a card (light)", grayLight[10], "#ffffff", 3],
];

let failed = false;
for (const [label, fg, bg, min] of checks) {
  const ratio = contrast(fg, bg);
  const ok = ratio >= min;
  failed ||= !ok;
  console.log(`${ok ? "ok  " : "FAIL"} ${ratio.toFixed(2)}  ${label}`);
}

// --- Output ------------------------------------------------------------------

const tokenBlock = (scale: Scale, bg: string) => {
  const lines = STEPS.map((s) => `    "${s}": { value: "${scale[s]}" },`);
  const alpha = STEPS.map(
    (s) => `    a${s}: { value: "${alphaOver(scale[s], bg)}" },`,
  );
  return [...lines, ...alpha].join("\n");
};

const semanticBlock = (name: string, extra: string) => {
  const ref = (key: string) =>
    `{ value: { _light: "{colors.${name}.light.${key}}", _dark: "{colors.${name}.dark.${key}}" } }`;
  const keys = [...STEPS.map(String), ...STEPS.map((s) => `a${s}`)];
  return [
    ...keys.map((k) => `  ${/^\d/.test(k) ? `"${k}"` : k}: ${ref(k)},`),
    extra,
  ].join("\n");
};

const file = `// Generated by scripts/generate-brand-colors.ts. Change the script, not this file.
import { defineSemanticTokens, defineTokens } from "@pandacss/dev";

/**
 * The accent, built on the brand olive: accent 9 is the brand olive itself.
 * Named "olive" so Park UI's \`colorPalette: olive\` and every \`olive.N\` in the
 * code pick it up unchanged.
 */
export const brandOlive = {
  name: "olive",
  tokens: defineTokens.colors({
  light: {
${tokenBlock(accentLight, "#ffffff")}
  },
  dark: {
${tokenBlock(accentDark, grayDark[1])}
  },
}),
  semanticTokens: defineSemanticTokens.colors({
${semanticBlock(
  "olive",
  `  default: { value: { _light: "{colors.olive.light.9}", _dark: "{colors.olive.dark.9}" } },
  emphasized: { value: { _light: "{colors.olive.light.10}", _dark: "{colors.olive.dark.10}" } },
  fg: { value: { _light: "${BRAND.offWhite}", _dark: "${BRAND.offWhite}" } },
  text: { value: { _light: "{colors.olive.light.11}", _dark: "{colors.olive.dark.11}" } },`,
)}
}),
};

/**
 * The grey, warm and on the brand off-white: grey 4, the page ground, is the
 * off-white itself. Park UI's preset renames it to \`gray\`.
 */
export const brandPaper = {
  name: "paper",
  tokens: defineTokens.colors({
  light: {
${tokenBlock(grayLight, "#ffffff")}
  },
  dark: {
${tokenBlock(grayDark, grayDark[1])}
  },
}),
  semanticTokens: defineSemanticTokens.colors({
${semanticBlock(
  "paper",
  `  default: { value: { _light: "{colors.paper.light.9}", _dark: "{colors.paper.dark.9}" } },
  emphasized: { value: { _light: "{colors.paper.light.10}", _dark: "{colors.paper.dark.10}" } },
  fg: { value: { _light: "white", _dark: "white" } },
  text: { value: { _light: "{colors.paper.light.12}", _dark: "{colors.paper.dark.12}" } },`,
)}
}),
};
`;

writeFileSync("src/theme/brand-colors.ts", file);
console.log("Wrote src/theme/brand-colors.ts");
if (failed) process.exit(1);
