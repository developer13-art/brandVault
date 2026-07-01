import { Router, type IRouter, type Request, type Response } from "express";
import { randomUUID } from "crypto";
import {
  b2Upload,
  b2Download,
  b2GetMetadata,
  b2KeyToObjectPath,
  objectPathToB2Key,
  generateUploadKey,
} from "../lib/b2Storage";

const router: IRouter = Router();

/**
 * POST /storage/uploads/upload
 *
 * Receives raw file body and streams it to Backblaze B2.
 * Returns the internal objectPath used to reference the file.
 *
 * Client must set:
 *   Content-Type: <file mime type>
 *   X-File-Name: <original filename>  (optional)
 */
router.post("/storage/uploads/upload", async (req: Request, res: Response) => {
  try {
    const contentType = (req.headers["content-type"] as string) || "application/octet-stream";
    const originalName = (req.headers["x-file-name"] as string) || "upload";

    const key = generateUploadKey(originalName);

    // Collect raw body chunks
    const chunks: Buffer[] = [];
    for await (const chunk of req as AsyncIterable<Buffer>) {
      chunks.push(chunk);
    }
    const body = Buffer.concat(chunks);

    await b2Upload(key, body, contentType);

    const objectPath = b2KeyToObjectPath(key);
    res.json({ objectPath });
  } catch (err) {
    req.log.error({ err }, "Error uploading to B2");
    res.status(500).json({ error: "Upload failed" });
  }
});

/**
 * GET /storage/objects/*path
 *
 * Streams a file from Backblaze B2 to the client.
 */
router.get("/storage/objects/*path", async (req: Request, res: Response) => {
  try {
    const raw = req.params.path;
    const wildcardPath = Array.isArray(raw) ? raw.join("/") : raw;
    const objectPath = `/objects/${wildcardPath}`;
    const key = objectPathToB2Key(objectPath);

    const meta = await b2GetMetadata(key);
    if (!meta) {
      res.status(404).json({ error: "File not found" });
      return;
    }

    res.setHeader("Content-Type", meta.contentType);
    if (meta.contentLength) res.setHeader("Content-Length", String(meta.contentLength));
    res.setHeader("Cache-Control", "private, max-age=3600");

    const stream = await b2Download(key);
    stream.pipe(res);
  } catch (err) {
    req.log.error({ err }, "Error serving B2 object");
    res.status(500).json({ error: "Failed to serve file" });
  }
});

export default router;
