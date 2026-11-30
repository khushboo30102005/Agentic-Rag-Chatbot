import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import multer from "multer";
import { env } from "../config/env.js";
import { getFileType, FILE_TYPES } from "../modules/documents/fileTypes.js";
import { HttpError } from "../lib/HttpError.js";

const tmpDir = path.join(os.tmpdir(), "rag-platform-uploads");
fs.mkdirSync(tmpDir, { recursive: true });

/**
 * Accepts exactly one file in the "file" field and streams it to a temp directory, never into
 * memory. The random temp name means user input never decides a path on disk.
 */
export const singleDocumentUpload = multer({
  storage: multer.diskStorage({
    destination: tmpDir,
    filename: (_req, _file, cb) => cb(null, crypto.randomUUID()),
  }),
  limits: { fileSize: env.maxUploadBytes, files: 1, fields: 5, fieldSize: 1024 },
  fileFilter: (_req, file, cb) => {
    // multer decodes names as latin1; restore UTF-8 so non-ASCII names survive.
    file.originalname = Buffer.from(file.originalname, "latin1").toString("utf8");
    if (!getFileType(file.originalname)) {
      return cb(
        HttpError.unsupported(
          `Unsupported file type. Allowed: ${Object.keys(FILE_TYPES).join(", ")}.`,
        ),
      );
    }
    cb(null, true);
  },
}).single("file");
