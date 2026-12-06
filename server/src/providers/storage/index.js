import { env } from "../../config/env.js";
import { LocalObjectStorage } from "./LocalObjectStorage.js";

/**
 * ObjectStorage interface:
 *   putFile(key, sourcePath) → Promise<void>
 *   readBuffer(key)          → Promise<Buffer>
 *   createReadStream(key)    → Readable
 *   exists(key)              → Promise<boolean>
 *   delete(key)              → Promise<void>
 *
 * An S3-compatible adapter (AWS S3 / MinIO) is selected here once STORAGE_DRIVER=s3 is added.
 */
function createStorage() {
  switch (env.STORAGE_DRIVER) {
    case "local":
      return new LocalObjectStorage(env.storageRoot);
    default:
      throw new Error(`Unknown storage driver: ${env.STORAGE_DRIVER}`);
  }
}

export const storage = createStorage();

export const documentKey = (userId, documentId, extension) =>
  `users/${userId}/documents/${documentId}${extension}`;
