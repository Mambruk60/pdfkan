import { PDFDocument, PDFName, PDFString, PDFArray } from "@cantoo/pdf-lib";
import fs from "node:fs";

const doc = await PDFDocument.load(fs.readFileSync("replica/testdata/sample-2p.pdf"), { updateMetadata: false });
doc.setTitle("Rahasia");
doc.setAuthor("Budi");
doc.setSubject("Dokumen internal");
doc.setKeywords(["rahasia", "internal"]);
doc.setCreator("Pembuat");
doc.setProducer("Produsen");
doc.addJavaScript("main", "app.alert('Halo dari skrip');");
await doc.attach(new Uint8Array([1, 2, 3, 4]), "rahasia.txt", { mimeType: "text/plain" });

const page = doc.getPage(0);
const annotRef = doc.context.register(
  doc.context.obj({
    Type: "Annot",
    Subtype: "Text",
    Rect: [50, 50, 120, 80],
    Contents: PDFString.of("Komentar rahasia"),
    T: PDFString.of("Reviewer"),
    F: 4,
  })
);
const annots = PDFArray.withContext(doc.context);
annots.push(annotRef);
page.node.set(PDFName.of("Annots"), annots);

const bytes = await doc.save();
fs.writeFileSync("replica/testdata/dirty-sample.pdf", bytes);
const check = await PDFDocument.load(bytes, { updateMetadata: false });
console.log("saved", bytes.length, "title", check.getTitle(), "att", check.getAttachments().length, "js", check.getDocumentJavaScripts().length, "annots", check.getPage(0).node.lookupMaybe(PDFName.of("Annots"), PDFArray)?.size());
