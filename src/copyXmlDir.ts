import { promises as fs } from "fs";
import path from "path";
import { RootSelectorNotFoundError, transformXmlContent } from "./transform";

export async function ensureSourceDirectory(sourceDir: string): Promise<void> {
  const stats = await fs.stat(sourceDir).catch(() => null);

  if (!stats) {
    throw new Error(`Source directory does not exist: ${sourceDir}`);
  }

  if (!stats.isDirectory()) {
    throw new Error(`Source path is not a directory: ${sourceDir}`);
  }
}

export async function ensureTargetDirectory(targetDir: string): Promise<void> {
  const stats = await fs.stat(targetDir).catch((error: NodeJS.ErrnoException) => {
    if (error.code === "ENOENT") {
      return undefined;
    }
    throw error;
  });

  if (!stats) {
    await fs.mkdir(targetDir, { recursive: true });
    return;
  }

  if (!stats.isDirectory()) {
    throw new Error(`Target path exists and is not a directory: ${targetDir}`);
  }

  const entries = await fs.readdir(targetDir);
  if (entries.length > 0) {
    throw new Error(`Target directory must be empty: ${targetDir}`);
  }
}

export async function copyDirectoryWithTransform(
  sourceDir: string,
  targetDir: string,
  rootSelector?: string,
  baseDir = sourceDir
): Promise<void> {
  await fs.mkdir(targetDir, { recursive: true });
  const entries = await fs.readdir(sourceDir, { withFileTypes: true });

  for (const entry of entries) {
    const sourcePath = path.join(sourceDir, entry.name);
    const targetPath = path.join(targetDir, entry.name);

    if (entry.isDirectory()) {
      await copyDirectoryWithTransform(sourcePath, targetPath, rootSelector, baseDir);
      continue;
    }

    if (entry.isFile()) {
      if (entry.name.toLowerCase().endsWith(".xml")) {
        const original = await fs.readFile(sourcePath, "utf8");
        try {
          const transformed = transformXmlContent(original, rootSelector);
          await fs.writeFile(targetPath, transformed, "utf8");
        } catch (error) {
          if (error instanceof RootSelectorNotFoundError && rootSelector) {
            const relativePath = path.relative(baseDir, sourcePath);
            const normalizedPath = `./${relativePath.split(path.sep).join("/")}`;
            console.warn(`Root element '${rootSelector}' not found: ${normalizedPath}`);
            await fs.writeFile(targetPath, original, "utf8");
            continue;
          }

          throw error;
        }
      } else {
        await fs.copyFile(sourcePath, targetPath);
      }
    }
  }
}
