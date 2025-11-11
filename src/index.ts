#!/usr/bin/env node
import path from "path";
import {
  copyDirectoryWithTransform,
  ensureSourceDirectory,
  ensureTargetDirectory
} from "./copyXmlDir";

async function main(): Promise<void> {
  const [, , sourceArg, targetArg, selectorArg] = process.argv;

  if (!sourceArg || !targetArg) {
    printUsage();
    process.exitCode = 1;
    return;
  }

  const sourceDir = path.resolve(sourceArg);
  const targetDir = path.resolve(targetArg);

  try {
    await ensureSourceDirectory(sourceDir);
    await ensureTargetDirectory(targetDir);
  } catch (error) {
    reportError(error);
    process.exitCode = 1;
    return;
  }

  try {
    await copyDirectoryWithTransform(sourceDir, targetDir, selectorArg);
    const selectorSuffix = selectorArg ? ` using selector "${selectorArg}"` : "";
    console.log(`Copied XML files from ${sourceDir} to ${targetDir}${selectorSuffix}.`);
  } catch (error) {
    reportError(error, "Failed to copy directory");
    process.exitCode = 1;
  }
}

function printUsage(): void {
  console.error("Usage: npm run copy -- <sourceDir> <targetDir> [rootSelector]");
}

function reportError(error: unknown, prefix = ""): void {
  const message = error instanceof Error ? error.message : String(error);
  if (prefix) {
    console.error(`${prefix}: ${message}`);
    return;
  }

  console.error(message);
}

main().catch((error) => {
  reportError(error, "Unexpected failure");
  process.exit(1);
});
