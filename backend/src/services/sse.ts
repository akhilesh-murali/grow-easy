import { Response } from "express";
import { SseEvent } from "../types/index.js";

export class SseManager {
  private clients = new Map<string, Set<Response>>();

  addClient(importId: string, res: Response) {
    if (!this.clients.has(importId)) {
      this.clients.set(importId, new Set());
    }
    this.clients.get(importId)!.add(res);

    res.on("close", () => {
      this.clients.get(importId)?.delete(res);
      if (this.clients.get(importId)?.size === 0) {
        this.clients.delete(importId);
      }
    });
  }

  sendEvent(importId: string, event: SseEvent) {
    const clients = this.clients.get(importId);
    if (!clients) return;

    const data = `event: ${event.type}\ndata: ${JSON.stringify(event.data)}\n\n`;
    for (const client of clients) {
      client.write(data);
    }
  }

  removeClient(importId: string, res: Response) {
    this.clients.get(importId)?.delete(res);
    if (this.clients.get(importId)?.size === 0) {
      this.clients.delete(importId);
    }
  }
}

export const sseManager = new SseManager();
