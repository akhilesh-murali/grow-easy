import { Router, Request, Response } from "express";
import logger from "../middleware/logger.js";
import { AppError } from "../middleware/error.js";
import { startImport } from "../services/importer.js";
import { sseManager } from "../services/sse.js";
import {
  getImport,
  listImports,
  confirmImport,
} from "../models/imports.js";
import { getRecords } from "../models/records.js";

const router = Router();

router.post("/", async (req: Request, res: Response) => {
  try {
    const { filename, rows } = req.body;

    if (!filename || !rows || !Array.isArray(rows) || rows.length === 0) {
      throw new AppError(400, "filename and rows array are required");
    }

    const importId = await startImport(filename, rows);

    res.status(201).json({ importId });
  } catch (err) {
    if (err instanceof AppError) throw err;
    logger.error({ err }, "Failed to create import");
    throw new AppError(500, "Failed to create import");
  }
});

router.get("/", async (req: Request, res: Response) => {
  const confirmedOnly = req.query.confirmed === "true";
  const imports = await listImports(confirmedOnly);
  res.json({ imports });
});

router.get("/:id", async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const imp = await getImport(id);
  if (!imp) throw new AppError(404, "Import not found");
  res.json(imp);
});

router.post("/:id/confirm", async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const imp = await getImport(id);
  if (!imp) throw new AppError(404, "Import not found");
  if (imp.confirmed) throw new AppError(400, "Import already confirmed");

  await confirmImport(id);

  res.json({ success: true, processed: imp.processedRows, skipped: imp.skippedRows });
});

router.get("/:id/events", (req: Request, res: Response) => {
  const importId = req.params.id as string;

  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  });

  sseManager.addClient(importId, res);

  res.write(
    `event: connected\ndata: ${JSON.stringify({ importId })}\n\n`
  );
});

router.get("/:id/records", async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const { status, page, limit } = req.query;
  const result = await getRecords(
    id,
    status as "parsed" | "skipped" | undefined,
    Number(page) || 1,
    Number(limit) || 50
  );
  res.json(result);
});

export default router;
