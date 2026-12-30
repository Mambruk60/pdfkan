import type { Paragraph as DocxParagraph, Table as DocxTableType } from "docx";

export type DocxTable = { page: number; rows: string[][] };

/**
 * Builds a real WordprocessingML package (.docx) with the `docx` library:
 * paragraphs per PDF page (optional page breaks), detected tables as native
 * Word tables, and document metadata. The library is loaded lazily.
 */
export async function buildDocx(
  pages: string[][],
  pageBreaks = true,
  options: { tables?: DocxTable[]; title?: string } = {}
): Promise<Uint8Array> {
  const { Document, Packer, PageBreak, Paragraph, Table, TableCell, TableRow, TextRun, WidthType } = await import("docx");

  const tablesByPage = new Map<number, string[][][]>();
  for (const t of options.tables ?? []) {
    if (t.rows.length === 0) continue;
    const list = tablesByPage.get(t.page) ?? [];
    list.push(t.rows);
    tablesByPage.set(t.page, list);
  }

  const children: Array<DocxParagraph | DocxTableType> = [];
  pages.forEach((paragraphs, pi) => {
    if (pi > 0 && pageBreaks) {
      children.push(new Paragraph({ children: [new PageBreak()] }));
    }
    if (paragraphs.length === 0) children.push(new Paragraph({}));
    for (const text of paragraphs) {
      children.push(new Paragraph({ spacing: { after: 120 }, children: [new TextRun({ text })] }));
    }
    for (const rows of tablesByPage.get(pi + 1) ?? []) {
      const cols = Math.max(...rows.map((r) => r.length), 1);
      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: rows.map((row, ri) => {
            const cells = [...row];
            while (cells.length < cols) cells.push("");
            return new TableRow({
              children: cells.map(
                (cell) =>
                  new TableCell({
                    children: [new Paragraph({ children: [new TextRun({ text: cell || " ", bold: ri === 0 })] })],
                  })
              ),
            });
          }),
        })
      );
      children.push(new Paragraph({}));
    }
  });
  if (children.length === 0) children.push(new Paragraph({}));

  const doc = new Document({
    creator: "pdfkan",
    title: options.title ?? "Dokumen",
    sections: [{ properties: {}, children }],
  });
  const blob = await Packer.toBlob(doc);
  return new Uint8Array(await blob.arrayBuffer());
}
