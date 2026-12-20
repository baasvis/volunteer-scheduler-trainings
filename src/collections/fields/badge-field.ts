import type { TextField } from "payload";
import { FALLBACK_MARK, isMarkKey, type MarkKey } from "@/lib/engagement/marks";

// Text rather than a select, so adding a mark needs no database migration.
export const badgeField = ({
  defaultValue = FALLBACK_MARK,
  description,
}: {
  defaultValue?: MarkKey;
  description?: string;
}): TextField => ({
  name: "badge",
  label: "Badge",
  type: "text",
  required: true,
  defaultValue,
  maxLength: 16,
  validate: (value: string | null | undefined) =>
    isMarkKey(value) || "Pick one of the badges.",
  admin: {
    description,
    components: {
      Field: "@/components/admin/mark-picker#MarkPickerField",
      Cell: "@/components/admin/mark-picker#MarkCell",
    },
  },
});
