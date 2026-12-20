import { css } from "styled-system/css";
import { token } from "styled-system/tokens";
import { EmblemCentre, EmblemRing, type MarkColors } from "./glyphs";

const ON_CARD: MarkColors = {
  plate: token.var("colors.brand.yellow"),
  ring: token.var("colors.brand.olive"),
  ink: token.var("colors.brand.olive"),
  paper: token.var("colors.brand.yellow"),
};

const turning = css({
  transformBox: "fill-box",
  transformOrigin: "center",
  animation: "spin 12s linear infinite",
  _motionReduce: { animation: "none" },
});

type Props = {
  size: number;
  still?: boolean;
};

export const RegularEmblem = (props: Props) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 64 64"
    width={props.size}
    height={props.size}
    aria-hidden="true"
    focusable="false"
  >
    <g className={props.still ? undefined : turning}>
      <EmblemRing colors={ON_CARD} />
    </g>
    <EmblemCentre colors={ON_CARD} />
  </svg>
);
