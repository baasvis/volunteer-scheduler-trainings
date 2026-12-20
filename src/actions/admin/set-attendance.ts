"use server";

import config from "@payload-config";
import { getPayload } from "payload";
import { z } from "zod";
import { logger } from "@/lib/logger";
import { getUser } from "@/lib/services/get-user";

const schema = z.object({
  signupId: z.number().int().positive(),
  attendance: z.enum(["attended", "no-show"]).nullable(),
});

export type SetAttendanceRequest = z.infer<typeof schema>;

export type SetAttendanceResponse =
  | { success: true }
  | {
      success: false;
      message: string;
      errors?: ReturnType<typeof z.flattenError<SetAttendanceRequest>>;
    };

export async function setAttendance(
  request: SetAttendanceRequest,
): Promise<SetAttendanceResponse> {
  const { user } = await getUser();

  if (user?.roles !== "admin" && user?.roles !== "editor") {
    return { success: false, message: "Only admins and editors can do this" };
  }

  const parse = schema.safeParse(request);

  if (!parse.success) {
    return {
      success: false,
      message: "Submitted data incorrect",
      errors: z.flattenError(parse.error),
    };
  }

  const payload = await getPayload({ config });

  try {
    await payload.update({
      collection: "signups",
      id: parse.data.signupId,
      data: { attendance: parse.data.attendance },
      depth: 0,
    });
  } catch (err) {
    logger.error({ err, ...parse.data }, "Failed to save attendance");
    return { success: false, message: "Attendance could not be saved" };
  }

  return { success: true };
}
