import type { Book, Rendition } from "epubjs";

const anchorLength = 48;
const minAnchorLength = 12;

function readerTextNodes(document: Document): TreeWalker {
  return document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
    acceptNode: (node) => node.parentElement?.closest("script, style")
      ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
  });
}

export function quoteAtEpubCfi(rendition: Rendition, cfi: string): string | undefined {
  try {
    const range = rendition.getRange(cfi);
    const node = range?.startContainer;
    if (!node?.ownerDocument?.body || node.nodeType !== Node.TEXT_NODE ||
        !node.ownerDocument.body.contains(node)) return;
    const walker = readerTextNodes(node.ownerDocument);
    walker.currentNode = node;
    let quote = node.textContent?.slice(range.startOffset).replace(/\s/g, "") ?? "";
    while (quote.length < anchorLength) {
      const next = walker.nextNode();
      if (!next) break;
      quote += next.textContent?.replace(/\s/g, "") ?? "";
    }
    return quote.length >= minAnchorLength ? quote.slice(0, anchorLength) : undefined;
  } catch {
    // A relocation can outlive its iframe. The renderer's native CFI is still usable.
    return undefined;
  }
}

export async function cfiForSyncedQuote(book: Book, target: string | undefined, quote: string): Promise<string | undefined> {
  const normalized = quote.replace(/\s/g, "");
  if (!target || normalized.length < minAnchorLength || normalized.length > anchorLength) return;
  const section = book.spine.get(target);
  if (!section) return;
  await section.load(book.load.bind(book));
  if (!section.document?.body) return;
  const walker = readerTextNodes(section.document);
  const nodes: { node: Node; text: string }[] = [];
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    nodes.push({ node, text: node.textContent?.replace(/\s/g, "") ?? "" });
  }
  const chapter = nodes.map(({ text }) => text).join("");
  let offset = chapter.indexOf(normalized);
  if (offset < 0 || chapter.indexOf(normalized, offset + 1) >= 0) return;
  for (const { node, text } of nodes) {
    if (offset >= text.length) {
      offset -= text.length;
      continue;
    }
    const raw = node.textContent ?? "";
    for (let i = 0; i < raw.length; i++) {
      if (/\s/.test(raw[i])) continue;
      if (offset-- !== 0) continue;
      const range = section.document.createRange();
      range.setStart(node, i);
      range.collapse(true);
      return section.cfiFromRange(range);
    }
  }
}
