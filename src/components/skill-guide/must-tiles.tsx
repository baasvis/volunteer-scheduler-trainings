import { css } from "styled-system/css";
import { panda } from "styled-system/jsx";
import { Card } from "@/components/card";
import { RichText } from "@/components/lexical/rich-text";
import type { GuideSection } from "@/lib/services/get-skill-guide";

export const MustTiles = ({ section }: { section: GuideSection }) => (
  <Card padding="4">
    <panda.p fontSize="sm" fontWeight="semibold" marginBottom="3">
      {section.title}
    </panda.p>
    {section.body && <RichText data={section.body} css={mustTiles} />}
  </Card>
);

// Overrides the list styles of RichText, so each point becomes a tile
const mustTiles = css.raw({
  "& ol, & ul": {
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    gap: "2",
    listStyleType: "none",
    paddingInlineStart: "0",
  },
  "& li": {
    bg: "colorPalette.a3",
    borderRadius: "l2",
    padding: "2.5",
    fontSize: "sm",
    fontWeight: "medium",
    lineHeight: "snug",
  },
  "& li + li": { marginTop: "0" },
});
