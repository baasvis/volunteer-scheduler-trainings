import type { CSSProperties, ReactNode } from "react";
import { type MarkKey, STICKERS, type Sticker } from "@/lib/engagement/marks";
import type { BrandColor } from "@/theme/brand";

// Colours go in `style`, not `fill=`/`stroke=`: only the style form takes CSS variables everywhere

export type MarkColors = {
  plate: string;
  ring: string;
  ink: string;
  paper: string;
};

const LINE = 2.4;

// `color` gives a CSS variable in the app and a hex value for the email PNGs
export const stickerColors = (
  sticker: Sticker,
  color: (name: BrandColor) => string,
  edge: string,
): MarkColors => {
  const { disc, glyph } = STICKERS[sticker];
  return {
    plate: color(disc),
    ring: edge,
    ink: color(glyph),
    paper: color(disc),
  };
};

const stroke = (
  colors: MarkColors,
  color = colors.ink,
  width = LINE,
): CSSProperties => ({
  fill: "none",
  stroke: color,
  strokeWidth: width,
  strokeLinecap: "round",
  strokeLinejoin: "round",
});

const shape = (colors: MarkColors, fill = colors.ink): CSSProperties => ({
  ...stroke(colors),
  fill,
});

const solid = (fill: string): CSSProperties => ({ fill });

// A fat stroke under the fills, so overlapping circles share one outline
const Cloud = (props: {
  colors: MarkColors;
  circles: [cx: number, cy: number, r: number][];
}) => (
  <>
    {props.circles.map(([cx, cy, r]) => (
      <circle
        key={`o${cx}-${cy}`}
        cx={cx}
        cy={cy}
        r={r}
        style={{
          ...stroke(props.colors, props.colors.ink, 4),
          fill: props.colors.ink,
        }}
      />
    ))}
    {props.circles.map(([cx, cy, r]) => (
      <circle
        key={`f${cx}-${cy}`}
        cx={cx}
        cy={cy}
        r={r}
        style={solid(props.colors.ink)}
      />
    ))}
  </>
);

const Floret = (props: { x: number; y: number; r: number; fill: string }) => {
  const { x, y, r } = props;
  const offset = r * 0.95;
  return (
    <g style={solid(props.fill)}>
      <circle cx={x - offset} cy={y} r={r} />
      <circle cx={x + offset} cy={y} r={r} />
      <circle cx={x} cy={y - offset} r={r} />
      <circle cx={x} cy={y + offset} r={r} />
    </g>
  );
};

type Drawing = (colors: MarkColors) => ReactNode;

const LILAC_CLUSTER: [number, number, number][] = [
  [24, 9.6, 2.7],
  [21.8, 13.6, 2.9],
  [26.2, 13.6, 2.9],
  [20, 18.2, 3.1],
  [24, 17.6, 3.1],
  [28, 18.2, 3.1],
  [19.4, 23, 3],
  [23.2, 22.6, 3.2],
  [27.4, 23, 3],
  [21.6, 26.6, 2.6],
  [26.2, 26.6, 2.6],
];
const LILAC_FLORETS: [number, number][] = [
  [24, 10],
  [21.8, 14.2],
  [26.2, 14.2],
  [20, 18.8],
  [24, 18.2],
  [28, 18.8],
  [21.6, 23.2],
  [26.4, 23.2],
];

const LILAC_LEAVES = [
  "M24 37.5 C 20.2 38.9 15.6 37 14.8 32.6 C 18.2 31.4 22.2 33.2 24 37.5 Z",
  "M24 37.5 C 27.8 38.9 32.4 37 33.2 32.6 C 29.8 31.4 25.8 33.2 24 37.5 Z",
];

const milestoneGlyphs = {
  sprout: (colors) => (
    <>
      <path style={stroke(colors)} d="M16 35 H32" />
      <path style={stroke(colors)} d="M24 35 V23.5" />
      <path
        style={shape(colors)}
        d="M24 27.5 C 18.5 28 14.5 24.5 14.5 20 C 19.5 19.5 23.5 22.5 24 27.5 Z"
      />
      <path
        style={shape(colors)}
        d="M24 24 C 24 19 27.5 15 33 15 C 33.5 20 29.5 24 24 24 Z"
      />
    </>
  ),

  sprig: (colors) => (
    <>
      <path style={stroke(colors)} d="M19.5 37 C 20.5 29 22.5 20.5 28.5 12" />
      <path
        style={shape(colors)}
        d="M20.6 30.5 C 16.4 31.2 12.8 28.8 12.2 24.6 C 16.4 24 19.9 26.4 20.6 30.5 Z"
      />
      <path
        style={shape(colors)}
        d="M22.2 24 C 23 19.8 26.6 17.4 30.8 17.8 C 30.4 22 26.6 24.6 22.2 24 Z"
      />
      <path
        style={shape(colors)}
        d="M24.6 18.2 C 21 17.2 18.8 14.2 19.3 10.6 C 22.9 11.4 25.1 14.4 24.6 18.2 Z"
      />
      <path
        style={shape(colors)}
        d="M28.5 12 C 29.4 9.4 31.9 8 34.6 8.6 C 33.8 11.2 31.2 12.6 28.5 12 Z"
      />
    </>
  ),

  sapling: (colors) => (
    <>
      <path style={stroke(colors)} d="M15 36 H33" />
      <path style={stroke(colors)} d="M24 36 V25" />
      <ellipse style={shape(colors)} cx={24} cy={18.5} rx={7.5} ry={8.5} />
      <path
        style={stroke(colors, colors.paper, 1.6)}
        d="M24 26 V13 M24 22 L20.6 18.6 M24 18.6 L27.4 15.2"
      />
    </>
  ),

  tree: (colors) => (
    <>
      <path style={stroke(colors)} d="M13 37 H35" />
      <path style={stroke(colors)} d="M24 37 V24 M24 31 L20.5 28" />
      <Cloud
        colors={colors}
        circles={[
          [24, 16.5, 7],
          [17.5, 21.5, 5.5],
          [30.5, 21.5, 5.5],
          [24, 23, 4.5],
        ]}
      />
    </>
  ),

  grove: (colors) => (
    <>
      <path style={stroke(colors)} d="M10.5 37 H37.5" />
      <path style={stroke(colors)} d="M29 37 V24" />
      <Cloud
        colors={colors}
        circles={[
          [29, 15.5, 6.5],
          [23.5, 20.5, 4.75],
          [34.5, 20.5, 4.75],
          [29, 21.5, 4.5],
        ]}
      />
      <path style={stroke(colors)} d="M17 37 V29" />
      <Cloud
        colors={colors}
        circles={[
          [17, 24.5, 4.75],
          [14, 27.5, 3.25],
          [20, 27.5, 3.25],
        ]}
      />
    </>
  ),

  lilac: (colors) => (
    <>
      <path style={stroke(colors)} d="M24 28 V38.5" />
      <Cloud colors={colors} circles={LILAC_CLUSTER} />
      {LILAC_FLORETS.map(([x, y]) => (
        <Floret key={`${x}-${y}`} x={x} y={y} r={0.95} fill={colors.paper} />
      ))}
      {LILAC_LEAVES.map((leaf) => (
        <path key={leaf} style={shape(colors)} d={leaf} />
      ))}
    </>
  ),
} satisfies Record<string, Drawing>;

const skillGlyphs = {
  knife: (colors) => (
    <g transform="rotate(-40 24 24)">
      <path
        style={shape(colors, colors.paper)}
        d="M22.5 20 H35 Q 38.6 20.4 38.6 21.2 Q 33.4 28 22.5 28 Z"
      />
      <rect style={shape(colors)} x={9.5} y={21} width={13} height={6} rx={3} />
      <circle style={solid(colors.paper)} cx={13.75} cy={24} r={1} />
      <circle style={solid(colors.paper)} cx={18.25} cy={24} r={1} />
    </g>
  ),

  pot: (colors) => (
    <>
      <path
        style={stroke(colors)}
        d="M20.5 11.5 C 19.5 10 21.5 8.8 20.5 7.5 M27.5 11.5 C 26.5 10 28.5 8.8 27.5 7.5"
      />
      <path style={stroke(colors)} d="M13 25 H10 M35 25 H38" />
      <path
        style={shape(colors)}
        d="M13 22.5 H35 V31.5 C 35 34 33 36 30.5 36 H17.5 C 15 36 13 34 13 31.5 Z"
      />
      <path
        style={shape(colors, colors.paper)}
        d="M12 20.5 C 12.5 17 17.5 15 24 15 C 30.5 15 35.5 17 36 20.5 Z"
      />
      <path style={stroke(colors)} d="M22 15 V13.5 H26 V15" />
    </>
  ),

  bread: (colors) => (
    <>
      <path
        style={shape(colors)}
        d="M11 30 C 11 21 16.8 15.5 24 15.5 C 31.2 15.5 37 21 37 30 C 37 32.2 35.8 33.5 33.5 33.5 H14.5 C 12.2 33.5 11 32.2 11 30 Z"
      />
      <path
        style={stroke(colors, colors.paper)}
        d="M16.5 22.5 L19.5 26 M22.5 19.5 L25.5 23.5 M28.5 20.5 L31 24"
      />
    </>
  ),

  jar: (colors) => {
    const body =
      "M18 16 H30 V17.8 C 32.8 19.2 34 21.4 34 24.2 V32 C 34 34.2 32.2 36 30 36 H18 C 15.8 36 14 34.2 14 32 V24.2 C 14 21.4 15.2 19.2 18 17.8 Z";
    return (
      <>
        <path style={solid(colors.paper)} d={body} />
        <path
          style={solid(colors.ink)}
          d="M14 25.5 H34 V32 C 34 34.2 32.2 36 30 36 H18 C 15.8 36 14 34.2 14 32 Z"
        />
        <circle style={solid(colors.paper)} cx={19.5} cy={31} r={1.2} />
        <circle style={solid(colors.paper)} cx={24} cy={28.5} r={1.2} />
        <circle style={solid(colors.paper)} cx={28.5} cy={32} r={1.2} />
        <path style={stroke(colors)} d={body} />
        <rect
          style={shape(colors)}
          x={16.5}
          y={11}
          width={15}
          height={5}
          rx={1.5}
        />
      </>
    );
  },

  cup: (colors) => (
    <>
      <path
        style={stroke(colors)}
        d="M20 16.5 C 19 15 21 13.6 20 12 M26 16.5 C 25 15 27 13.6 26 12"
      />
      <path
        style={stroke(colors)}
        d="M31 23 H32.5 A 3.25 3.25 0 0 1 32.5 29.5 H30"
      />
      <path style={stroke(colors)} d="M11.5 34 Q 24 38.5 36.5 34" />
      <path
        style={shape(colors)}
        d="M14.5 20.5 H31.5 V25.5 C 31.5 29.8 27.8 32.5 23 32.5 C 18.2 32.5 14.5 29.8 14.5 25.5 Z"
      />
    </>
  ),

  glass: (colors) => (
    <>
      <path
        style={solid(colors.ink)}
        d="M17.6 18 H30.4 C 29.8 22.4 27.4 25 24 25 C 20.6 25 18.2 22.4 17.6 18 Z"
      />
      <path
        style={stroke(colors)}
        d="M17 11 H31 C 31.6 19 29 25 24 25 C 19 25 16.4 19 17 11 Z"
      />
      <path style={stroke(colors)} d="M24 25 V35" />
      <path style={stroke(colors)} d="M18 36.5 C 20 35.2 28 35.2 30 36.5" />
    </>
  ),

  bell: (colors) => (
    <>
      <path style={stroke(colors)} d="M24 18.5 V16" />
      <circle style={shape(colors)} cx={24} cy={14.2} r={1.9} />
      <path
        style={shape(colors)}
        d="M13.5 30.5 C 13.5 23.5 18.2 18.5 24 18.5 C 29.8 18.5 34.5 23.5 34.5 30.5 Z"
      />
      <path
        style={stroke(colors, colors.paper)}
        d="M17.8 26.8 C 18.4 24.6 20 23 22 22.4"
      />
      <rect
        style={shape(colors, colors.paper)}
        x={11}
        y={30.5}
        width={26}
        height={4}
        rx={2}
      />
    </>
  ),

  till: (colors) => (
    <>
      <rect
        style={shape(colors, colors.paper)}
        x={15}
        y={10}
        width={18}
        height={28}
        rx={3.5}
      />
      <rect
        style={shape(colors)}
        x={18.5}
        y={13.5}
        width={11}
        height={7}
        rx={1.5}
      />
      {[24.5, 28.5, 32.5].flatMap((y) =>
        [19.8, 24, 28.2].map((x) => (
          <circle
            key={`${x}-${y}`}
            style={solid(colors.ink)}
            cx={x}
            cy={y}
            r={1.25}
          />
        )),
      )}
    </>
  ),

  dishes: (colors) => (
    <>
      <circle style={shape(colors, colors.paper)} cx={18.5} cy={17} r={3.25} />
      <circle style={shape(colors, colors.paper)} cx={26} cy={13.5} r={4} />
      <circle
        style={shape(colors, colors.paper)}
        cx={31.5}
        cy={19.5}
        r={2.25}
      />
      <path
        style={shape(colors)}
        d="M11 23.5 H37 C 37 30.4 31.2 35.5 24 35.5 C 16.8 35.5 11 30.4 11 23.5 Z"
      />
      <path
        style={stroke(colors, colors.paper)}
        d="M16 27.5 C 17.4 29.8 19.6 31 22 31.2"
      />
    </>
  ),

  broom: (colors) => (
    <g transform="rotate(32 24 24)">
      <path style={stroke(colors)} d="M24 7.5 V23" />
      <path style={shape(colors)} d="M19.5 26 H28.5 L32.5 38 H15.5 Z" />
      <path
        style={stroke(colors, colors.paper)}
        d="M21.7 29.5 L20.6 35.5 M26.3 29.5 L27.4 35.5"
      />
      <rect
        style={shape(colors, colors.ink)}
        x={19.5}
        y={22.5}
        width={9}
        height={3.5}
        rx={1.2}
      />
    </g>
  ),

  crate: (colors) => (
    <>
      <path style={stroke(colors)} d="M24 13.8 C 24.6 11.6 26.6 10.4 29 10.8" />
      <circle style={shape(colors)} cx={17.5} cy={19.5} r={3.75} />
      <circle style={shape(colors)} cx={30.5} cy={19.5} r={3.75} />
      <circle style={shape(colors)} cx={24} cy={18} r={4.25} />
      <rect
        style={shape(colors, colors.paper)}
        x={11}
        y={22}
        width={26}
        height={14}
        rx={2.5}
      />
      <path style={stroke(colors)} d="M11 29 H37" />
      <rect
        style={solid(colors.ink)}
        x={20.5}
        y={24.6}
        width={7}
        height={2}
        rx={1}
      />
    </>
  ),

  shield: (colors) => (
    <>
      <path
        style={shape(colors)}
        d="M24 10.5 L34.5 14.2 V22.5 C 34.5 29.4 30 34.8 24 37 C 18 34.8 13.5 29.4 13.5 22.5 V14.2 Z"
      />
      <path
        style={stroke(colors, colors.paper, 2.5)}
        d="M19 23.2 L22.6 26.8 L29 20.2"
      />
    </>
  ),

  aid: (colors) => (
    <>
      <circle style={shape(colors, colors.paper)} cx={24} cy={24} r={13} />
      <path
        style={shape(colors)}
        d="M20.75 15.5 H27.25 V20.75 H32.5 V27.25 H27.25 V32.5 H20.75 V27.25 H15.5 V20.75 H20.75 Z"
      />
    </>
  ),

  key: (colors) => (
    <g transform="rotate(-35 24 24)">
      <path
        style={stroke(colors)}
        d="M22 24 H38.5 M34.5 24 V28.5 M30 24 V27.5"
      />
      <circle style={shape(colors)} cx={16} cy={24} r={6.5} />
      <circle style={shape(colors, colors.paper)} cx={14.5} cy={24} r={2} />
    </g>
  ),

  compass: (colors) => (
    <>
      <circle style={shape(colors, colors.paper)} cx={24} cy={24} r={13} />
      <path
        style={stroke(colors, colors.ink, 1.6)}
        d="M24 11 V13.5 M24 34.5 V37 M11 24 H13.5 M34.5 24 H37"
      />
      <g transform="rotate(38 24 24)">
        <path style={shape(colors)} d="M24 14.5 L27.2 24 H20.8 Z" />
        <path
          style={shape(colors, colors.paper)}
          d="M24 33.5 L27.2 24 H20.8 Z"
        />
      </g>
      <circle style={solid(colors.ink)} cx={24} cy={24} r={1.4} />
    </>
  ),

  bulb: (colors) => (
    <>
      {[
        "M24 5.5 V8",
        "M12.2 10.2 L14 12",
        "M35.8 10.2 L34 12",
        "M8.5 21 H11",
        "M39.5 21 H37",
      ].map((d) => (
        <path key={d} style={stroke(colors)} d={d} />
      ))}
      <path
        style={shape(colors)}
        d="M19.5 30.5 C 19.5 27.5 15 25.5 15 20.5 A 9 9 0 0 1 33 20.5 C 33 25.5 28.5 27.5 28.5 30.5 Z"
      />
      <path
        style={stroke(colors, colors.paper)}
        d="M19.6 19.4 C 19.9 17 21.5 15.4 23.6 15"
      />
      <rect
        style={shape(colors, colors.paper)}
        x={19.5}
        y={30.5}
        width={9}
        height={3.6}
        rx={1.5}
      />
      <rect
        style={shape(colors, colors.paper)}
        x={20.5}
        y={34.1}
        width={7}
        height={3.4}
        rx={1.5}
      />
      <path style={stroke(colors)} d="M22.5 40 H25.5" />
    </>
  ),

  speaker: (colors) => (
    <>
      <rect
        style={shape(colors, colors.paper)}
        x={14}
        y={8.5}
        width={20}
        height={31}
        rx={3.5}
      />
      <circle style={shape(colors)} cx={24} cy={16} r={3} />
      <circle style={shape(colors)} cx={24} cy={29} r={6.5} />
      <circle style={solid(colors.paper)} cx={24} cy={29} r={2.2} />
    </>
  ),

  clipboard: (colors) => (
    <>
      <rect
        style={shape(colors)}
        x={12.5}
        y={11}
        width={23}
        height={29}
        rx={3.5}
      />
      <rect
        style={shape(colors, colors.paper)}
        x={16.5}
        y={16}
        width={15}
        height={20.5}
        rx={1.5}
      />
      <rect
        style={shape(colors, colors.paper)}
        x={19}
        y={8}
        width={10}
        height={5.5}
        rx={2}
      />
      {["M19.5 21.5 H28.5", "M19.5 26 H28.5", "M19.5 30.5 H25"].map((d) => (
        <path key={d} style={stroke(colors)} d={d} />
      ))}
    </>
  ),

  star: (colors) => (
    <path
      style={{ ...shape(colors), strokeWidth: LINE * 1.75 }}
      d="M24 11 C 26 18.5 29.5 22 37 24 C 29.5 26 26 29.5 24 37 C 22 29.5 18.5 26 11 24 C 18.5 22 22 18.5 24 11 Z"
    />
  ),
} satisfies Record<string, Drawing>;

const GLYPHS: Record<MarkKey, Drawing> = {
  ...milestoneGlyphs,
  ...skillGlyphs,
};

export const Plate = (props: { colors: MarkColors; dashed?: boolean }) => (
  <circle
    cx={24}
    cy={24}
    r={23}
    style={{
      fill: props.colors.plate,
      stroke: props.colors.ring,
      strokeWidth: props.dashed ? 1.5 : 1,
      strokeDasharray: props.dashed ? "3.2 2.6" : undefined,
    }}
  />
);

// Slightly smaller than its box, so the disc keeps a rim
export const Glyph = (props: { name: MarkKey; colors: MarkColors }) => (
  <g transform="translate(24 24) scale(0.88) translate(-24 -24)">
    {GLYPHS[props.name](props.colors)}
  </g>
);

const scallopPath = (
  cx: number,
  cy: number,
  radius: number,
  count: number,
  depth: number,
) => {
  const step = (Math.PI * 2) / count;
  const point = (angle: number, distance: number) =>
    `${(cx + distance * Math.cos(angle)).toFixed(2)} ${(cy + distance * Math.sin(angle)).toFixed(2)}`;
  let path = `M${point(-Math.PI / 2, radius - depth)}`;
  for (let i = 0; i < count; i++) {
    const start = -Math.PI / 2 + i * step;
    path += ` Q${point(start + step / 2, radius + depth)} ${point(start + step, radius - depth)}`;
  }
  return `${path} Z`;
};

const EMBLEM_FLORETS = Array.from({ length: 12 }, (_, i) => {
  const angle = -Math.PI / 2 + (i * Math.PI * 2) / 12;
  return {
    x: Number((32 + 23.2 * Math.cos(angle)).toFixed(2)),
    y: Number((32 + 23.2 * Math.sin(angle)).toFixed(2)),
  };
});

export const EmblemRing = (props: { colors: MarkColors }) => (
  <>
    <path
      d={scallopPath(32, 32, 29, 24, 1.6)}
      style={{
        fill: props.colors.plate,
        stroke: props.colors.ring,
        strokeWidth: 1.5,
        strokeLinejoin: "round",
      }}
    />
    <circle
      cx={32}
      cy={32}
      r={19.5}
      style={{ fill: "none", stroke: props.colors.ring, strokeWidth: 1.25 }}
    />
    {EMBLEM_FLORETS.map((floret) => (
      <Floret
        key={`${floret.x}-${floret.y}`}
        x={floret.x}
        y={floret.y}
        r={1.35}
        fill={props.colors.ink}
      />
    ))}
  </>
);

export const EmblemCentre = (props: { colors: MarkColors }) => (
  <g transform="translate(14 13) scale(0.75)">{GLYPHS.lilac(props.colors)}</g>
);
