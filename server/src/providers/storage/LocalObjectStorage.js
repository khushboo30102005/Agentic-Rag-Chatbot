import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";

/**
 * Filesystem implementation of the ObjectStorage interface (see providers/storage/index.js).
 * Keys look like "users/<userId>/documents/<docId>.pdf". Every resolved path is checked
 * to stay inside the root.
 */
export class LocalObjectStorage {
  constructor(root) {
    this.root = path.resolve(root);
    fs.mkdirSync(this.root, { recursive: true });
  }

  #resolve(key) {
    const full = path.resolve(this.root, key);
    if (!full.startsWith(this.root + path.sep)) throw new Error("Invalid storage key");
    return full;
  }

  /** Move a local temp file into storage under `key`. */
  async putFile(key, sourcePath) {
    const dest = this.#resolve(key);
    await fsp.mkdir(path.dirname(dest), { recursive: true });
    try {
      await fsp.rename(sourcePath, dest);
    } catch (err) {
      if (err.code !== "EXDEV") throw err; // different volume: copy then remove
      await fsp.copyFile(sourcePath, dest);
      await fsp.rm(sourcePath, { force: true });
    }
  }

  readBuffer(key) {
    return fsp.readFile(this.#resolve(key));
  }

  createReadStream(key) {
    return fs.createReadStream(this.#resolve(key));
  }

  async exists(key) {
    try {
      await fsp.access(this.#resolve(key));
      return true;
    } catch {
      return false;
    }
  }

  async delete(key) {
    await fsp.rm(this.#resolve(key), { force: true });
  }
}
