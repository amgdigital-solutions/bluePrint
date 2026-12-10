const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");
const ts = require("typescript");
const { PDFDocument } = require("pdf-lib");

// Execute the production counter, rather than duplicating its implementation.
const sourcePath = path.resolve(__dirname, "../src/lib/pdf-pages.ts");
const compiled = ts.transpileModule(fs.readFileSync(sourcePath, "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;
const counterModule = new Module(sourcePath, module);
counterModule.filename = sourcePath;
counterModule.paths = module.paths;
counterModule._compile(compiled, sourcePath);
const { countPdfPages } = counterModule.exports;

async function main() {
  for (const count of [1, 2, 4, 9, 17, 18]) {
    const doc = await PDFDocument.create();
    for (let index = 0; index < count; index++) doc.addPage();
    for (const useObjectStreams of [true, false]) {
      assert.equal(await countPdfPages(await doc.save({ useObjectStreams })), count);
    }
  }
  await assert.rejects(countPdfPages(Buffer.from("not a PDF")));
  await assert.rejects(countPdfPages(await (await PDFDocument.create()).save({ addDefaultPage: false })));
  const references = process.argv.slice(2);
  assert.ok(references.length === 0 || references.length === 2, "Pass both reference PDFs in MEP, letter order");
  for (const [index, filename] of references.entries()) {
    const bytes = fs.readFileSync(filename);
    const expected = [18, 4][index];
    const legacyCount = (bytes.toString("latin1").match(/\/Type\s*\/Page\b/g) || []).length;
    const actual = await countPdfPages(bytes);
    assert.equal(actual, expected);
    assert.equal(legacyCount, expected * 2);
    console.log(`${path.basename(filename)}: legacy=${legacyCount}, corrected=${actual}, expected=${expected}`);
  }
  console.log("Passed: compressed/uncompressed PDFs, supplied edited PDFs, empty and invalid file rejection.");
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
