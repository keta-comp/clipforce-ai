import { Router } from "express";
import { createReadStream, existsSync, statSync } from "fs";
import { lookup } from "mime-types";
import { getStorageProvider } from "../services/storage/index.js";

const router = Router();
const storage = getStorageProvider();

/**
 * Serve files from mock storage. In production this route is replaced by signed
 * URLs from Supabase Storage; the same path shape is used so the client is
 * agnostic to the backend.
 */
router.get("/storage/:bucket/:key", (req, res) => {
  const { bucket, key } = req.params;
  const fullKey = decodeURIComponent(key);
  const local = storage.resolveLocalPath?.(bucket, fullKey);
  if (!local || !existsSync(local)) {
    res.status(404).json({ error: "File not found." });
    return;
  }
  const mime = lookup(local) || "application/octet-stream";
  res.setHeader("Content-Type", mime);
  const size = statSync(local).size;
  res.setHeader("Content-Length", size);
  res.setHeader("Accept-Ranges", "bytes");
  // Prevent inline display of videos jumping the viewport; allow download.
  res.setHeader("Content-Disposition", `inline; filename="${fullKey.split("/").pop()}"`);
  createReadStream(local).pipe(res);
});

export default router;
