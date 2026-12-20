import { describe, expect, it } from "bun:test";
import { richTextToMarkdown, safeHref } from "./rich-text-to-markdown";

describe("safeHref", () => {
  it("keeps web and mail links", () => {
    expect(safeHref("https://example.org/a")).toBe("https://example.org/a");
    expect(safeHref(" http://example.org ")).toBe("http://example.org");
    expect(safeHref("mailto:info@example.org")).toBe("mailto:info@example.org");
  });

  it("points a workspace link to Notion", () => {
    const id = "0123456789abcdef0123456789abcdef";

    expect(safeHref(`/${id}`)).toBe(`https://www.notion.so/${id}`);
  });

  it("drops script and data links", () => {
    expect(safeHref("javascript:alert(1)")).toBeNull();
    expect(safeHref(" JavaScript:alert(1)")).toBeNull();
    expect(safeHref("data:text/html,<script>alert(1)</script>")).toBeNull();
    expect(safeHref("/not-a-page")).toBeNull();
    expect(safeHref(null)).toBeNull();
  });
});

describe("richTextToMarkdown", () => {
  it("prints the text of an unsafe link without the link", () => {
    const markdown = richTextToMarkdown([
      { plain_text: "click", href: "javascript:alert(1)" },
    ]);

    expect(markdown).toBe("click");
  });
});
