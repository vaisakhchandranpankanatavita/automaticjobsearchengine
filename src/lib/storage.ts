import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const STORAGE_ROOT = path.join(process.cwd(), "storage", "documents");

export function documentRelativePath(
  applicationId: string,
  fileName: string
): string {
  return path.join(applicationId, fileName);
}

export async function saveDocumentFile(
  relativePath: string,
  buffer: Buffer
): Promise<void> {
  const fullPath = path.join(STORAGE_ROOT, relativePath);
  await mkdir(path.dirname(fullPath), { recursive: true });
  await writeFile(fullPath, buffer);
}

export async function readDocumentFile(relativePath: string): Promise<Buffer> {
  const fullPath = path.join(STORAGE_ROOT, relativePath);
  return readFile(fullPath);
}
