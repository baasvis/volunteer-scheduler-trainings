// Plain data so scripts and emails that run without Panda can use it too.
export const BRAND = {
  red: "#FF3F00",
  offWhite: "#F3F1EC",
  olive: "#494C1A",
  yellow: "#ECEB01",
  black: "#000000",
} as const;

export type BrandColor = keyof typeof BRAND;
