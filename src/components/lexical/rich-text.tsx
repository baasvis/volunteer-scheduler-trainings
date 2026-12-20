import { RichText as LexicalRichText } from "@payloadcms/richtext-lexical/react";
import type { ComponentProps } from "react";
import { Box } from "styled-system/jsx";
import type { SystemStyleObject } from "styled-system/types";
import { linkConverters } from "./link";

type Props = ComponentProps<typeof LexicalRichText> & {
  css?: SystemStyleObject;
};

// The CSS reset removes list markers and paragraph spacing
export const RichText = ({ css = {}, ...props }: Props) => (
  <Box
    lineHeight="relaxed"
    css={[
      {
        "& > * + *": { marginTop: "3" },
        "& ol": { listStyleType: "decimal", paddingInlineStart: "6" },
        "& ul": { listStyleType: "disc", paddingInlineStart: "6" },
        "& li + li": { marginTop: "1" },
      },
      css,
    ]}
  >
    <LexicalRichText converters={linkConverters} {...props} />
  </Box>
);
