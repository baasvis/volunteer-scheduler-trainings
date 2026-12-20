import type { Payload } from "payload";
import { fetchPhotoUrl, notionSettings } from "@/lib/notion";

// Notion's file addresses expire within the hour, so pages link here instead.
export const photoPath = (blockId: string) => `/api/training-photos/${blockId}`;

const SAFETY_MS = 5 * 60_000;
const MAX_CACHED = 500;
const cache = new Map<string, { url: string; expiresAt: number }>();

const withMaxAge = (photo: { url: string; expiresAt: number }) => ({
  url: photo.url,
  maxAge: Math.max(
    Math.floor((photo.expiresAt - SAFETY_MS - Date.now()) / 1000),
    0,
  ),
});

export const trainingPhoto = async (payload: Payload, blockId: string) => {
  const settings = notionSettings();
  if (!settings) return null;

  const cached = cache.get(blockId);
  if (cached && cached.expiresAt - SAFETY_MS > Date.now()) {
    return withMaxAge(cached);
  }

  const { totalDocs } = await payload.count({
    collection: "skills",
    where: { "steps.photos.notionBlockId": { equals: blockId } },
  });
  if (totalDocs === 0) return null;

  const photo = await fetchPhotoUrl(settings, blockId);
  if (!photo) return null;

  if (cache.size >= MAX_CACHED) cache.clear();
  cache.set(blockId, photo);
  return withMaxAge(photo);
};
