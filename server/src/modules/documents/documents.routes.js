import { Router } from "express";
import * as controller from "./documents.controller.js";
import { listQuery, renameBody } from "./documents.validation.js";
import { validate, validateObjectId } from "../../middleware/validate.js";
import { singleDocumentUpload } from "../../middleware/upload.js";
import { uploadLimiter } from "../../middleware/rateLimit.js";

export const documentsRouter = Router();

documentsRouter.param("id", (req, res, next) => validateObjectId("id")(req, res, next));

documentsRouter.get("/", validate({ query: listQuery }), controller.list);
documentsRouter.post("/", uploadLimiter, singleDocumentUpload, controller.upload);
documentsRouter.get("/:id", controller.get);
documentsRouter.patch("/:id", validate({ body: renameBody }), controller.rename);
documentsRouter.delete("/:id", controller.remove);
documentsRouter.post("/:id/reprocess", controller.reprocess);
documentsRouter.get("/:id/file", controller.file);
