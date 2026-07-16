import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const uploadRoot = process.env.UPLOAD_DIR || path.join(process.cwd(), 'uploads');

export function safeFileName(fileName: string) { return fileName.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 160) || 'attachment'; }
export async function saveUpload(file: File) {
  if (file.size <= 0 || file.size > 10 * 1024 * 1024) throw new Error('ATTACHMENT_SIZE_INVALID');
  const storageKey = `${Date.now()}-${crypto.randomUUID()}-${safeFileName(file.name)}`;
  await mkdir(uploadRoot, { recursive: true }); await writeFile(path.join(uploadRoot, storageKey), Buffer.from(await file.arrayBuffer()));
  return { storageKey, fileName: safeFileName(file.name), mimeType: file.type || 'application/octet-stream', sizeBytes: file.size };
}
export async function readUpload(storageKey: string) { return readFile(path.join(uploadRoot, path.basename(storageKey))); }
