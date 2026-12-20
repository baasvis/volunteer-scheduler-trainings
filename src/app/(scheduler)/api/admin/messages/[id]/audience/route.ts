import config from "@payload-config";
import type { NextRequest } from "next/server";
import { getPayload } from "payload";
import { z } from "zod";
import { csvResponse, volunteersCsv } from "@/lib/engagement/export";
import { loadEngagement } from "@/lib/engagement/load";
import { resolveAudience } from "@/lib/engagement/messages";
import { getUser } from "@/lib/services/get-user";
import { route } from "@/utils/http";

// Includes people who switched off email invitations, which are only about email
export const GET = route(
  "/api/admin/messages/[id]/audience",
  async (
    _req: NextRequest,
    ctx: RouteContext<"/api/admin/messages/[id]/audience">,
  ) => {
    const { user } = await getUser();

    if (!user) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (user?.roles !== "admin") {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    const parse = z.coerce
      .number()
      .int()
      .positive()
      .safeParse((await ctx.params).id);

    if (!parse.success) {
      return Response.json({ error: "Invalid ID" }, { status: 400 });
    }

    const id = parse.data;

    const payload = await getPayload({ config });
    const message = await payload.findByID({
      collection: "messages",
      id,
      depth: 0,
      disableErrors: true,
    });

    if (!message) {
      return Response.json({ error: "Not found" }, { status: 404 });
    }

    const data = await loadEngagement(payload);
    const audience = resolveAudience(data, message.audience);

    return csvResponse(
      volunteersCsv(data, audience),
      `message-${id}-audience.csv`,
    );
  },
);
