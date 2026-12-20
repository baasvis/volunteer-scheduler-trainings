import config from "@payload-config";
import { getPayload } from "payload";
import { z } from "zod";
import { logger } from "@/lib/logger";
import { getUser } from "@/lib/services/get-user";
import { trainingPhoto } from "@/lib/trainings/photos";
import { route } from "@/utils/http";

export const GET = route(
  "/api/training-photos/[blockId]",
  async (
    _req: Request,
    ctx: RouteContext<"/api/training-photos/[blockId]">,
  ) => {
    const { user } = await getUser();

    if (!user) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const parse = z
      .string()
      .regex(/^[0-9a-f-]{32,36}$/i)
      .safeParse((await ctx.params).blockId);

    if (!parse.success) {
      return Response.json({ error: "Invalid block id" }, { status: 400 });
    }

    const blockId = parse.data;
    const payload = await getPayload({ config });

    try {
      const photo = await trainingPhoto(payload, blockId);

      if (!photo) {
        return Response.json({ error: "Not found" }, { status: 404 });
      }

      const headers = {
        Location: photo.url,
        "Cache-Control": `private, max-age=${photo.maxAge}`,
      };
      return new Response(null, { status: 302, headers });
    } catch (err) {
      logger.error({ err, blockId }, "Failed to get training photo");
      return Response.json({ error: "Bad gateway" }, { status: 502 });
    }
  },
);
