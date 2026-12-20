import type { BrandColor } from "@/theme/brand";

export type MarkKind = "milestone" | "skill";

// Only the brand pairs where the glyph has 3:1 contrast on its disc
export const STICKERS = {
  "olive-yellow": { disc: "olive", glyph: "yellow" },
  "red-offWhite": { disc: "red", glyph: "offWhite" },
  "yellow-olive": { disc: "yellow", glyph: "olive" },
  "black-yellow": { disc: "black", glyph: "yellow" },
  "black-red": { disc: "black", glyph: "red" },
} as const satisfies Record<string, { disc: BrandColor; glyph: BrandColor }>;

export type Sticker = keyof typeof STICKERS;

type MarkInfo = {
  key: string;
  label: string;
  kind: MarkKind;
  hint: string;
  sticker: Sticker;
};

export const MARKS = [
  {
    key: "sprout",
    label: "Sprout",
    kind: "milestone",
    hint: "First shift",
    sticker: "olive-yellow",
  },
  {
    key: "sprig",
    label: "Sprig",
    kind: "milestone",
    hint: "A few shifts in",
    sticker: "olive-yellow",
  },
  {
    key: "sapling",
    label: "Sapling",
    kind: "milestone",
    hint: "Ten or so",
    sticker: "olive-yellow",
  },
  {
    key: "tree",
    label: "Tree",
    kind: "milestone",
    hint: "A steady hand",
    sticker: "olive-yellow",
  },
  {
    key: "grove",
    label: "Grove",
    kind: "milestone",
    hint: "Fifty and up",
    sticker: "olive-yellow",
  },
  {
    key: "lilac",
    label: "Lilac",
    kind: "milestone",
    hint: "A hundred and up",
    sticker: "red-offWhite",
  },
  {
    key: "knife",
    label: "Knife",
    kind: "skill",
    hint: "Knife skills, prep",
    sticker: "red-offWhite",
  },
  {
    key: "pot",
    label: "Pot",
    kind: "skill",
    hint: "Cooking",
    sticker: "yellow-olive",
  },
  {
    key: "bread",
    label: "Bread",
    kind: "skill",
    hint: "Baking",
    sticker: "black-yellow",
  },
  {
    key: "jar",
    label: "Jar",
    kind: "skill",
    hint: "Fermenting, preserving",
    sticker: "olive-yellow",
  },
  {
    key: "cup",
    label: "Cup",
    kind: "skill",
    hint: "Coffee, barista",
    sticker: "black-red",
  },
  {
    key: "glass",
    label: "Glass",
    kind: "skill",
    hint: "Bar",
    sticker: "red-offWhite",
  },
  {
    key: "bell",
    label: "Bell",
    kind: "skill",
    hint: "Welcome, hosting",
    sticker: "yellow-olive",
  },
  {
    key: "till",
    label: "Till",
    kind: "skill",
    hint: "Payments, the till",
    sticker: "black-yellow",
  },
  {
    key: "dishes",
    label: "Dishes",
    kind: "skill",
    hint: "Washing up",
    sticker: "olive-yellow",
  },
  {
    key: "broom",
    label: "Broom",
    kind: "skill",
    hint: "Cleaning, closing",
    sticker: "black-red",
  },
  {
    key: "crate",
    label: "Crate",
    kind: "skill",
    hint: "Deliveries, stock",
    sticker: "yellow-olive",
  },
  {
    key: "shield",
    label: "Shield",
    kind: "skill",
    hint: "Food safety",
    sticker: "olive-yellow",
  },
  {
    key: "aid",
    label: "First aid",
    kind: "skill",
    hint: "First aid (BHV)",
    sticker: "red-offWhite",
  },
  {
    key: "key",
    label: "Key",
    kind: "skill",
    hint: "Opening and locking up",
    sticker: "black-yellow",
  },
  {
    key: "compass",
    label: "Compass",
    kind: "skill",
    hint: "Leading a shift",
    sticker: "black-red",
  },
  {
    key: "bulb",
    label: "Bulb",
    kind: "skill",
    hint: "Lights, the room",
    sticker: "olive-yellow",
  },
  {
    key: "speaker",
    label: "Speaker",
    kind: "skill",
    hint: "Music, sound",
    sticker: "black-red",
  },
  {
    key: "clipboard",
    label: "Clipboard",
    kind: "skill",
    hint: "Planning, lists",
    sticker: "red-offWhite",
  },
  {
    key: "star",
    label: "Star",
    kind: "skill",
    hint: "Anything else",
    sticker: "yellow-olive",
  },
] as const satisfies readonly MarkInfo[];

export type MarkKey = (typeof MARKS)[number]["key"];

export const FALLBACK_MARK: MarkKey = "star";

export const isMarkKey = (value: unknown): value is MarkKey =>
  MARKS.some((mark) => mark.key === value);

export const markInfo = (key: MarkKey) =>
  MARKS.find((mark) => mark.key === key) as MarkInfo;

export const toMarkKey = (value: string | null | undefined) =>
  isMarkKey(value) ? value : FALLBACK_MARK;

const EMOJI_MARKS: Record<string, MarkKey> = {
  "🔪": "knife",
  "🥕": "knife",
  "🥬": "knife",
  "🧅": "knife",
  "🍲": "pot",
  "🥘": "pot",
  "🍳": "pot",
  "🍞": "bread",
  "🥖": "bread",
  "🫙": "jar",
  "☕": "cup",
  "🍷": "glass",
  "🍸": "glass",
  "🍺": "glass",
  "🍹": "glass",
  "🛎": "bell",
  "🤝": "bell",
  "👋": "bell",
  "💳": "till",
  "💶": "till",
  "💰": "till",
  "🧾": "till",
  "🧽": "dishes",
  "🍽": "dishes",
  "🫧": "dishes",
  "🧹": "broom",
  "📦": "crate",
  "🚚": "crate",
  "🛡": "shield",
  "🧼": "shield",
  "🧯": "shield",
  "🚨": "shield",
  "🔥": "shield",
  "🩹": "aid",
  "⛑": "aid",
  "🔑": "key",
  "🔒": "key",
  "🧭": "compass",
  "💡": "bulb",
  "🕯": "bulb",
  "🌡": "bulb",
  "🔊": "speaker",
  "🎵": "speaker",
  "🎶": "speaker",
  "🎛": "speaker",
  "🎚": "speaker",
  "📋": "clipboard",
  "📝": "clipboard",
  "🗒": "clipboard",
  "⭐": "star",
};

// Notion may add a variation selector or a skin tone
export const markForEmoji = (emoji: string) =>
  EMOJI_MARKS[emoji.replace(/[\uFE0F\u{1F3FB}-\u{1F3FF}]/gu, "")] ?? null;
