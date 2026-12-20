import { ClientProviders } from "@/app/(scheduler)/client-providers";
import { MessageAudienceClient } from "./message-audience.client";

export const MessageAudience = () => (
  <ClientProviders>
    <MessageAudienceClient />
  </ClientProviders>
);
