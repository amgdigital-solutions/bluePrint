import { PDFDocument } from "pdf-lib";

/** Count only pages in the current PDF page tree, excluding obsolete revisions. */
export async function countPdfPages(data: ArrayBuffer | Uint8Array): Promise<number> {
  const document = await PDFDocument.load(data, { updateMetadata: false });
  const count = document.getPageCount();
  if (!Number.isSafeInteger(count) || count < 1) {
    throw new Error("This PDF does not contain any printable pages.");
  }
  return count;
}
