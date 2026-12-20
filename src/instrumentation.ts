export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    await import("./instrumentation.node");

    const { getPayload } = await import("payload");
    const { default: config } = await import("@payload-config");
    const { logger } = await import("@/lib/logger");
    // Otherwise the job crons only start once someone opens the admin
    getPayload({ config, cron: true }).catch((err: unknown) =>
      logger.error({ err }, "Payload could not start at boot"),
    );
  }
}
