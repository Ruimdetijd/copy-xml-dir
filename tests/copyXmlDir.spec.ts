import { promises as fs } from "fs";
import os from "os";
import path from "path";
import { describe, expect, it, vi } from "vitest";

import { copyDirectoryWithTransform, ensureTargetDirectory } from "../src/copyXmlDir";
import { changeTextContent, transformXmlContent } from "../src/transform";

describe("changeTextContent", () => {
  it("shifts alphabetic characters and keeps others unchanged", () => {
    expect(changeTextContent("Abc xyz!"))
      .toBe("bcd yza!");
  });
});

describe("transformXmlContent", () => {
  it("shifts text nodes across the XML tree", () => {
    const input = "<root><greeting>Hello</greeting><items><item>ABC</item><item attr=\"value\">xyz</item></items></root>";
    const output = transformXmlContent(input);

  expect(output).toBe("<root><greeting>ifmmp</greeting><items><item>bcd</item><item attr=\"value\">yza</item></items></root>");
  });

  it("limits transformation to the selected root element", () => {
    const input = "<html><head><title>Title</title></head><body data=\"value\"><p>Hello</p></body></html>";
    const output = transformXmlContent(input, "body");

  expect(output).toBe("<html><head><title>Title</title></head><body data=\"value\"><p>ifmmp</p></body></html>");
  });

  it("throws on invalid xml", () => {
    expect(() => transformXmlContent("<root>"))
      .toThrow(/Failed to parse XML/);
  });

  it("throws when the root selector matches no elements", () => {
    const input = "<root><child>data</child></root>";

    expect(() => transformXmlContent(input, "body"))
      .toThrow(/No element matches selector/);
  });
});

describe("copyDirectoryWithTransform", () => {
  it("recursively copies directories and transforms xml files", async () => {
    const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "copy-xml-dir-"));
    const sourceDir = path.join(tempRoot, "source");
    const targetDir = path.join(tempRoot, "target");
    const nestedSource = path.join(sourceDir, "nested");

    try {
      await fs.mkdir(nestedSource, { recursive: true });
      await fs.writeFile(path.join(sourceDir, "root.xml"), "<root>Abc</root>");
      await fs.writeFile(path.join(nestedSource, "child.xml"), "<child>Zz</child>");
      await fs.writeFile(path.join(nestedSource, "notes.txt"), "Just text");

      await ensureTargetDirectory(targetDir);
      await copyDirectoryWithTransform(sourceDir, targetDir);

      const rootTransformed = await fs.readFile(path.join(targetDir, "root.xml"), "utf8");
      const childTransformed = await fs.readFile(path.join(targetDir, "nested", "child.xml"), "utf8");
      const notesCopy = await fs.readFile(path.join(targetDir, "nested", "notes.txt"), "utf8");

      expect(rootTransformed).toBe("<root>bcd</root>");
      expect(childTransformed).toBe("<child>aa</child>");
      expect(notesCopy).toBe("Just text");
    } finally {
      await fs.rm(tempRoot, { recursive: true, force: true });
    }
  });

  it("restricts transformation to the provided selector", async () => {
    const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "copy-xml-dir-"));
    const sourceDir = path.join(tempRoot, "source");
    const targetDir = path.join(tempRoot, "target");

    try {
      await fs.mkdir(sourceDir, { recursive: true });
      await fs.writeFile(
        path.join(sourceDir, "page.xml"),
        "<page><head>ABC</head><body><section>Hello</section></body></page>"
      );

      await ensureTargetDirectory(targetDir);
      await copyDirectoryWithTransform(sourceDir, targetDir, "body");

      const transformed = await fs.readFile(path.join(targetDir, "page.xml"), "utf8");
      expect(transformed).toBe("<page><head>ABC</head><body><section>ifmmp</section></body></page>");
    } finally {
      await fs.rm(tempRoot, { recursive: true, force: true });
    }
  });

  it("logs a warning and leaves the XML unchanged when the selector does not match", async () => {
    const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "copy-xml-dir-"));
    const sourceDir = path.join(tempRoot, "source");
    const targetDir = path.join(tempRoot, "target");
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => undefined);

    try {
      await fs.mkdir(sourceDir, { recursive: true });
      const sourceFile = path.join(sourceDir, "root.xml");
      const originalContent = "<root><child>data</child></root>";
      await fs.writeFile(sourceFile, originalContent);

      await ensureTargetDirectory(targetDir);

      await copyDirectoryWithTransform(sourceDir, targetDir, "body");

      const transformed = await fs.readFile(path.join(targetDir, "root.xml"), "utf8");
      expect(transformed).toBe(originalContent);
      expect(warnSpy).toHaveBeenCalledWith("Root element 'body' not found: ./root.xml");
    } finally {
      warnSpy.mockRestore();
      await fs.rm(tempRoot, { recursive: true, force: true });
    }
  });

  it("fails when the target directory already contains files", async () => {
    const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "copy-xml-dir-"));
    const targetDir = path.join(tempRoot, "existing");

    try {
      await fs.mkdir(targetDir, { recursive: true });
      await fs.writeFile(path.join(targetDir, "file.txt"), "data");

      await expect(ensureTargetDirectory(targetDir))
        .rejects
        .toThrow(/Target directory must be empty/);
    } finally {
      await fs.rm(tempRoot, { recursive: true, force: true });
    }
  });
});
