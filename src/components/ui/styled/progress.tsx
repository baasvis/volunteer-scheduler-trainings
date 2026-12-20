"use client";

import type { Assign } from "@ark-ui/react";
import { Progress } from "@ark-ui/react/progress";
import { type ProgressVariantProps, progress } from "styled-system/recipes";
import type { ComponentProps, HTMLPandaProps } from "styled-system/types";
import { createStyleContext } from "./utils/create-style-context";

const { withProvider, withContext } = createStyleContext(progress);

export type RootProps = ComponentProps<typeof Root>;
export const Root = withProvider<
  HTMLDivElement,
  Assign<
    Assign<HTMLPandaProps<"div">, Progress.RootBaseProps>,
    ProgressVariantProps
  >
>(Progress.Root, "root");

export const Track = withContext<
  HTMLDivElement,
  Assign<HTMLPandaProps<"div">, Progress.TrackBaseProps>
>(Progress.Track, "track");

export const Range = withContext<
  HTMLDivElement,
  Assign<HTMLPandaProps<"div">, Progress.RangeBaseProps>
>(Progress.Range, "range");
