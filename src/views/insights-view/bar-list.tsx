import { css } from "styled-system/css";

type Props = {
  bars: { label: string; value: number }[];
};

export const BarList = ({ bars }: Props) => {
  const max = Math.max(0, ...bars.map((bar) => bar.value));

  return (
    <div
      className={css({
        display: "flex",
        flexDirection: "column",
        gap: "1.5",
        marginTop: "3",
        maxWidth: "48rem",
      })}
    >
      {bars.map((bar) => (
        <div
          key={bar.label}
          className={css({
            display: "grid",
            // The label column shrinks on a phone, so the bars stay on screen.
            gridTemplateColumns: "clamp(5rem, 35%, 12rem) minmax(0, 1fr) 4rem",
            gap: "2",
            alignItems: "center",
          })}
        >
          <span className={css({ overflowWrap: "anywhere" })}>{bar.label}</span>
          <span
            className={css({
              height: "3.5",
              bg: "colorPalette.default",
              borderRadius: "l1",
            })}
            style={{ width: `${max === 0 ? 0 : (bar.value / max) * 100}%` }}
          />
          <span className={css({ textAlign: "right" })}>{bar.value}</span>
        </div>
      ))}
    </div>
  );
};
