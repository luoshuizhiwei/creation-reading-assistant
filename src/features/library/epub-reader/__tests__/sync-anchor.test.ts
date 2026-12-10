// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import type { Book, Rendition } from "epubjs";
import { cfiForSyncedQuote, quoteAtEpubCfi } from "../sync-anchor";

const quote = "Thegardenisquiettoday.";

function chapter(markup: string) {
  const doc = document.implementation.createHTMLDocument();
  doc.body.innerHTML = markup;
  return doc;
}

function bookFor(doc: Document) {
  const cfiFromRange = vi.fn((range: Range) => {
    expect(range.startContainer.textContent).toBe("Before. The garden ");
    expect(range.startOffset).toBe(8);
    return "test-cfi";
  });
  const section = { load: vi.fn(async () => doc), document: doc, cfiFromRange };
  return { book: { spine: { get: () => section }, load: vi.fn() } as unknown as Book, cfiFromRange };
}

describe("EPUB portable text anchor", () => {
  it("resolves a unique quotation split across inline markup", async () => {
    const doc = chapter("<p>Before. The garden <em>is quiet</em> today.</p>");
    const { book } = bookFor(doc);
    expect(await cfiForSyncedQuote(book, "chapter.xhtml", quote)).toBe("test-cfi");
    const range = doc.createRange();
    range.setStart(doc.querySelector("p")!.firstChild!, 8);
    range.collapse(true);
    const rendition = { getRange: () => range } as unknown as Rendition;
    expect(quoteAtEpubCfi(rendition, "test-cfi")).toBe(quote);
  });

  it("leaves the chapter fallback in place for missing or repeated quotations", async () => {
    const repeated = bookFor(chapter("<p>The garden is quiet today.</p><p>The garden is quiet today.</p>"));
    expect(await cfiForSyncedQuote(repeated.book, "chapter.xhtml", quote)).toBeUndefined();
    expect(await cfiForSyncedQuote(repeated.book, "chapter.xhtml", "The ocean is bright today.")).toBeUndefined();
    expect(repeated.cfiFromRange).not.toHaveBeenCalled();
  });
});
