import { z } from "zod";
import { DOCUMENT_STATUSES } from "./document.model.js";

export const listQuery = z.object({
  q: z.string().trim().max(200).optional().transform((v) => v || undefined),
  status: z.enum(DOCUMENT_STATUSES).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(100),
  offset: z.coerce.number().int().min(0).default(0),
});

export const renameBody = z.object({
  name: z.string().trim().min(1, "Name cannot be empty.").max(200, "Name must be 200 characters or fewer."),
});
