// How a deployment turns an optional part off: "off", "false" or "0"
export const switchedOff = (value: string | undefined) =>
  ["off", "false", "0"].includes(value?.trim().toLowerCase() ?? "");
