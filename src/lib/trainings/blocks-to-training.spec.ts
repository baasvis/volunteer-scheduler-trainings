import { describe, expect, it } from "bun:test";
import type { NotionBlock } from "@/lib/notion";
import { blocksToTraining } from "./blocks-to-training";

const text = (content: string) => [{ plain_text: content }];
const paragraph = (content: string) =>
  ({
    type: "paragraph",
    paragraph: { rich_text: text(content) },
  }) as NotionBlock;
const toggle = (title: string, children: NotionBlock[]) =>
  ({
    type: "toggle",
    has_children: children.length > 0,
    toggle: { rich_text: text(title) },
    _children: children,
  }) as NotionBlock;
const heading = (title: string) =>
  ({ type: "heading_2", heading_2: { rich_text: text(title) } }) as NotionBlock;

describe("blocksToTraining", () => {
  it("makes each top-level toggle a step, in page order, after the intro", () => {
    const page = blocksToTraining([
      paragraph("Why the dishwasher matters."),
      toggle("Turn it on", [paragraph("Fill the soap first.")]),
      toggle("When something goes wrong", [paragraph("Check the soap.")]),
    ]);
    expect(page.intro).toBe("Why the dishwasher matters.");
    expect(page.steps).toEqual([
      { title: "Turn it on", markdown: "Fill the soap first.", photos: [] },
      {
        title: "When something goes wrong",
        markdown: "Check the soap.",
        photos: [],
      },
    ]);
  });

  it("falls back to headings when the page has no toggles", () => {
    const page = blocksToTraining([
      heading("Open"),
      paragraph("Lights on."),
      heading("Close"),
      paragraph("Lights off."),
    ]);
    expect(page.intro).toBe("");
    expect(page.steps.map((s) => s.title)).toEqual(["Open", "Close"]);
    expect(page.steps[1].markdown).toBe("Lights off.");
  });

  it("keeps a page without toggles or headings as intro only", () => {
    const page = blocksToTraining([paragraph("Just text.")]);
    expect(page.intro).toBe("Just text.");
    expect(page.steps).toEqual([]);
  });

  it("names a section with an empty toggle title", () => {
    const page = blocksToTraining([toggle("  ", [])]);
    expect(page.steps[0].title).toBe("Untitled section");
  });
});

const PHOTO_ID = "6008f154-9962-8266-b6e0-012db820265a";
const image = (source: object, caption: string) =>
  ({
    type: "image",
    id: PHOTO_ID,
    image: { ...source, caption: text(caption) },
  }) as NotionBlock;

describe("photos", () => {
  it("keeps an uploaded photo by its block, beside the section's text", () => {
    const page = blocksToTraining([
      heading("Step 2. Start up"),
      paragraph("Check all parts are in place."),
      image(
        {
          type: "file",
          file: {
            url: "https://prod-files-secure.s3.us-west-2.amazonaws.com/x.jpg",
          },
        },
        "All parts in place",
      ),
    ]);
    expect(page.steps[0].markdown).toBe("Check all parts are in place.");
    expect(page.steps[0].photos).toEqual([
      { notionBlockId: PHOTO_ID, url: null, caption: "All parts in place" },
    ]);
  });

  it("keeps a linked photo by its own address", () => {
    const page = blocksToTraining([
      heading("Step 1. Why"),
      image(
        { type: "external", external: { url: "https://example.org/a.jpg" } },
        "",
      ),
    ]);
    expect(page.steps[0].photos).toEqual([
      { notionBlockId: null, url: "https://example.org/a.jpg", caption: "" },
    ]);
  });
});

describe("facts", () => {
  const bold = (content: string) => ({
    plain_text: content,
    annotations: { bold: true },
  });
  const fact = (label: string, value: string) =>
    ({
      type: "paragraph",
      paragraph: { rich_text: [bold(label), { plain_text: value }] },
    }) as NotionBlock;

  it("takes the label lines out of the intro, in order", () => {
    const page = blocksToTraining([
      fact("For:", " staff and volunteers (same training)."),
      fact("Time:", " about 15 to 20 minutes."),
      paragraph("Read this first."),
    ]);
    expect(page.facts).toEqual([
      { label: "For", value: "staff and volunteers (same training)." },
      { label: "Time", value: "about 15 to 20 minutes." },
    ]);
    expect(page.intro).toBe("Read this first.");
  });

  it("leaves a bold sentence that is not a label alone", () => {
    const page = blocksToTraining([fact("Never", " leave the door open.")]);
    expect(page.facts).toEqual([]);
  });
});
