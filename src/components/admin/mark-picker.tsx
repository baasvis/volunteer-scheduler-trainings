"use client";

import {
  FieldDescription,
  FieldError,
  FieldLabel,
  useField,
} from "@payloadcms/ui";
import Link from "next/link";
import type {
  DefaultCellComponentProps,
  TextFieldClientComponent,
} from "payload";
import { useState } from "react";
import { css, cx } from "styled-system/css";
import { Mark } from "@/components/marks/mark";
import { Button } from "@/components/ui/button";
import { muted } from "@/components/ui/utils";
import {
  MARKS,
  type MarkKind,
  markInfo,
  toMarkKey,
} from "@/lib/engagement/marks";

const GROUPS: { kind: MarkKind; label: string }[] = [
  { kind: "milestone", label: "Milestones" },
  { kind: "skill", label: "Skills" },
];

const option = css({
  position: "relative",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  width: "11",
  height: "11",
  borderWidth: "2px",
  borderColor: "transparent",
  borderRadius: "l3",
  cursor: "pointer",
  _hover: { bg: "bg.muted" },
  "&:has(input:focus-visible)": {
    outline: "2px solid",
    outlineColor: "fg.default",
    outlineOffset: "1px",
  },
  "&:has(input:checked)": { borderColor: "fg.default", bg: "bg.muted" },
  "& input": { srOnly: true },
});

export const MarkPickerField: TextFieldClientComponent = (props) => {
  const { path, field } = props;
  const { value, setValue, showError, errorMessage, disabled } =
    useField<string>({ potentiallyStalePath: path });
  const [open, setOpen] = useState(!value);

  const current = toMarkKey(value);
  const info = markInfo(current);
  const label = typeof field.label === "string" ? field.label : "Badge";

  return (
    <div className={cx("field-type", css({ marginBottom: "6" }))}>
      <FieldLabel label={label} path={path} required={field.required} />
      <div
        className={css({
          display: "flex",
          alignItems: "center",
          gap: "3",
          marginTop: "1",
          marginBottom: "2",
        })}
      >
        <Mark mark={current} size={44} />
        <div>
          <div className={css({ fontWeight: 600 })}>{info.label}</div>
          <div className={muted}>{info.hint}</div>
        </div>
        {!disabled && (
          <Button
            variant="outline"
            size="xs"
            marginLeft="2"
            onClick={() => setOpen((isOpen) => !isOpen)}
            aria-expanded={open}
          >
            {open ? "Done" : "Change"}
          </Button>
        )}
      </div>

      {open && !disabled && (
        <div
          className={css({
            borderWidth: "1px",
            borderColor: "border.default",
            borderRadius: "l2",
            padding: "3",
            display: "flex",
            flexDirection: "column",
            gap: "3",
          })}
        >
          {GROUPS.map((group) => (
            <fieldset
              key={group.kind}
              className={css({ border: "none", margin: 0, padding: 0 })}
            >
              <legend
                className={cx(muted, css({ marginBottom: "1", padding: "0" }))}
              >
                {group.label}
              </legend>
              <div
                className={css({
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "1",
                })}
              >
                {MARKS.filter((mark) => mark.kind === group.kind).map(
                  (mark) => (
                    <label
                      key={mark.key}
                      title={`${mark.label}: ${mark.hint}`}
                      className={option}
                    >
                      <input
                        type="radio"
                        name={`${path}-mark`}
                        value={mark.key}
                        checked={mark.key === current}
                        onChange={() => setValue(mark.key)}
                      />
                      <Mark mark={mark.key} size={36} ariaLabel={mark.label} />
                    </label>
                  ),
                )}
              </div>
            </fieldset>
          ))}
        </div>
      )}

      <FieldError path={path} showError={showError} message={errorMessage} />
      <FieldDescription path={path} description={field.admin?.description} />
    </div>
  );
};

// As the first column it also links to the document, like Payload's own cells
export const MarkCell = (props: DefaultCellComponentProps) => {
  const key = toMarkKey(
    typeof props.cellData === "string" ? props.cellData : null,
  );
  const mark = <Mark mark={key} size={28} ariaLabel={markInfo(key).label} />;
  if (props.onClick) {
    const { onClick, cellData, collectionSlug, rowData } = props;
    return (
      <button
        type="button"
        className={css({
          bg: "none",
          borderWidth: "0",
          padding: "0",
          cursor: "pointer",
        })}
        onClick={() => onClick({ cellData, collectionSlug, rowData })}
      >
        {mark}
      </button>
    );
  }
  if (props.link) {
    return (
      <Link
        prefetch={false}
        href={
          props.linkURL ??
          `/admin/collections/${props.collectionSlug}/${encodeURIComponent(String(props.rowData.id))}`
        }
      >
        {mark}
      </Link>
    );
  }
  return mark;
};
