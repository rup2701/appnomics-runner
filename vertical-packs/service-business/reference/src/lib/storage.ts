import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export const UPLOAD_DIR = path.join(process.cwd(), ".uploads");
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
export const IMAGE_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export type StorageStatus = { ok: true; kind: "blob" | "local" } | { ok: false; reason: string };

/** Local disk in development, Vercel Blob when deployed. A deployed site without a token cannot upload. */
export function storageStatus(): StorageStatus {
  if (process.env.BLOB_READ_WRITE_TOKEN) return { ok: true, kind: "blob" };
  if (process.env.VERCEL) {
    return {
      ok: false,
      reason:
        "Photos cannot be uploaded yet: photo storage is not set up for this site (BLOB_READ_WRITE_TOKEN is missing). Ask whoever set up the site to connect Vercel Blob storage.",
    };
  }
  return { ok: true, kind: "local" };
}

export async function saveImage(data: Buffer, mime: string): Promise<string> {
  const ext = IMAGE_TYPES[mime];
  if (!ext) throw new Error("Unsupported image type");
  const name = `${randomUUID()}.${ext}`;
  const status = storageStatus();
  if (!status.ok) throw new Error(status.reason);
  if (status.kind === "blob") {
    const { put } = await import("@vercel/blob");
    const res = await put(`photos/${name}`, data, { access: "public", contentType: mime });
    return res.url;
  }
  await mkdir(UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(UPLOAD_DIR, name), data);
  return `/api/images/${name}`;
}

export async function readLocalImage(name: string): Promise<Buffer | null> {
  if (!/^[a-f0-9-]+\.(jpg|png|webp)$/.test(name)) return null;
  try {
    return await readFile(path.join(UPLOAD_DIR, name));
  } catch {
    return null;
  }
}
