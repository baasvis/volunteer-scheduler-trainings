// Email clients show neither inline SVG nor CSS variables, so emails link
// these PNGs. Run `bun run generate:marks` after changing a drawing or colour.

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import sharp from "sharp";
import {
  EmblemCentre,
  EmblemRing,
  Glyph,
  type MarkColors,
  Plate,
  stickerColors,
} from "@/components/marks/glyphs";
import { MARKS } from "@/lib/engagement/marks";
import { BRAND } from "@/theme/brand";

// As `EDGE` in mark.tsx, for the white of an email.
const EDGE = "rgba(0, 0, 0, 0.1)";

const ON_CARD: MarkColors = {
  plate: BRAND.yellow,
  ring: BRAND.olive,
  ink: BRAND.olive,
  paper: BRAND.yellow,
};

const svgDoc = (viewBox: number, title: string, children: ReactNode) =>
  renderToStaticMarkup(
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${viewBox} ${viewBox}`}
      width={viewBox}
      height={viewBox}
    >
      <title>{title}</title>
      {children}
    </svg>,
  );

const outDir = path.resolve(import.meta.dir, "../public/marks");
await mkdir(outDir, { recursive: true });

const write = async (name: string, svg: string, px: number) => {
  await writeFile(path.join(outDir, `${name}.svg`), `${svg}\n`);
  // Drawn at 3× the size the email shows them (36px) for sharp phone screens.
  await sharp(Buffer.from(svg), { density: (72 * px) / 48 })
    .resize(px, px)
    .png({ compressionLevel: 9 })
    .toFile(path.join(outDir, `${name}.png`));
};

for (const mark of MARKS) {
  const colors = stickerColors(mark.sticker, (name) => BRAND[name], EDGE);
  await write(
    mark.key,
    svgDoc(
      48,
      mark.label,
      <>
        <Plate colors={colors} />
        <Glyph name={mark.key} colors={colors} />
      </>,
    ),
    108,
  );
}

await write(
  "regular-emblem",
  svgDoc(
    64,
    "Regular volunteer emblem",
    <>
      <EmblemRing colors={ON_CARD} />
      <EmblemCentre colors={ON_CARD} />
    </>,
  ),
  192,
);

console.log(`Wrote ${MARKS.length + 1} marks to ${outDir}`);
