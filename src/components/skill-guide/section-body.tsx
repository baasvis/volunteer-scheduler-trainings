import { panda, VStack } from "styled-system/jsx";
import { RichText } from "@/components/lexical/rich-text";
import type { GuideSection } from "@/lib/services/get-skill-guide";

export const SectionBody = ({ section }: { section: GuideSection }) => {
  if (!section.body && !section.photos?.length) {
    return <panda.p color="fg.muted">Nothing written here yet.</panda.p>;
  }

  return (
    <VStack gap="4" alignItems="stretch">
      {section.body && <RichText data={section.body} />}
      {section.photos?.map((photo) => (
        <panda.figure
          key={photo.src}
          display="flex"
          flexDirection="column"
          gap="1.5"
        >
          {/* biome-ignore lint/performance/noImgElement: photos come from Notion through our own redirect */}
          <panda.img
            src={photo.src}
            alt={photo.caption ?? ""}
            loading="lazy"
            width="full"
            maxHeight="420px"
            objectFit="contain"
            bg="bg.muted"
            borderRadius="l3"
          />
          {photo.caption && (
            <panda.figcaption fontSize="sm" color="fg.muted">
              {photo.caption}
            </panda.figcaption>
          )}
        </panda.figure>
      ))}
    </VStack>
  );
};
