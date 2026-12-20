"use server";

import config from "@payload-config";
import { getPayload } from "payload";
import { z } from "zod";
import { missingTrainings } from "@/lib/engagement/role-needs";
import { relationIds } from "@/lib/relations";
import { getUser } from "@/lib/services/get-user";
import type { Signup } from "@/payload-types";

const schema = z.object({
  eventId: z.number(),
  roleId: z.number(),
});

export type CreateSignupRequest = z.infer<typeof schema>;

export type CreateSignupResponse =
  | {
      success: true;
      data: Signup;
    }
  | {
      success: false;
      message: string;
      errors?: ReturnType<typeof z.flattenError<CreateSignupRequest>>;
    };

export async function createSignup(
  request: CreateSignupRequest,
): Promise<CreateSignupResponse> {
  const { user } = await getUser();

  if (!user) {
    return {
      success: false,
      message: "User must be signed in",
    };
  }

  const parse = schema.safeParse(request);

  if (!parse.success) {
    return {
      success: false,
      message: "Submitted data incorrect",
      errors: z.flattenError(parse.error),
    };
  }

  const data = parse.data;

  const payload = await getPayload({ config });

  const alreadySignedUp = await payload.count({
    collection: "signups",
    where: {
      role: { equals: data.roleId },
      user: { equals: user.id },
    },
  });

  if (alreadySignedUp.totalDocs > 0) {
    return {
      success: false,
      message: "You are already signed up for this role.",
    };
  }

  const existingSignups = await payload.find({
    collection: "signups",
    where: {
      event: { equals: data.eventId },
      role: { equals: data.roleId },
    },
  });

  const role = await payload.findByID({
    collection: "roles",
    id: data.roleId,
    depth: 0,
  });

  if (!role) {
    return {
      success: false,
      message: "Role does not exist",
    };
  }

  if (role.maxSignups !== 0 && existingSignups.totalDocs >= role.maxSignups) {
    return {
      success: false,
      message:
        "This role unfortunately has reached the maximum number of signups.",
    };
  }

  const missing = await missingTrainings(
    payload,
    relationIds(role.requiredSkills),
    user.id,
  );

  if (missing.size > 0) {
    const titles = [...missing.values()].map((need) => need.title).join(", ");
    return {
      success: false,
      message: `This role needs a training you don't have yet: ${titles}.`,
    };
  }

  const signup = await payload.create({
    collection: "signups",
    data: {
      event: data.eventId,
      role: data.roleId,
      user: user.id,
    },
  });

  return {
    success: true,
    data: signup,
  };
}
