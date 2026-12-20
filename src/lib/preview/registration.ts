import { switchedOff } from "@/lib/switched-off";

// A shared preview keeps new accounts out, so nobody leaves real details in it
export const registrationOpen = () =>
  !switchedOff(process.env.PREVIEW_REGISTRATION);
