import { Response } from 'express';

interface SseClient {
  userId: string;
  res: Response;
}

class SseService {
  private clients: SseClient[] = [];

  addClient(userId: bigint | string, res: Response) {
    const idStr = String(userId);
    const client: SseClient = { userId: idStr, res };
    this.clients.push(client);

    // Initial connection comment
    res.write(':connected\n\n');

    // Clean up when client disconnects
    res.on('close', () => {
      this.removeClient(client);
    });
  }

  removeClient(clientToRemove: SseClient) {
    this.clients = this.clients.filter((c) => c !== clientToRemove);
  }

  sendToUser(userId: bigint | string, event: string, data: any) {
    const idStr = String(userId);
    const userClients = this.clients.filter((c) => c.userId === idStr);
    const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;

    for (const client of userClients) {
      try {
        client.res.write(payload);
      } catch (err) {
        console.error('[sse] Failed to write event to client:', err);
      }
    }
  }

  broadcast(event: string, data: any) {
    const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    for (const client of this.clients) {
      try {
        client.res.write(payload);
      } catch (err) {
        console.error('[sse] Broadcast error:', err);
      }
    }
  }

  sendHeartbeat() {
    for (const client of this.clients) {
      try {
        client.res.write(':keepalive\n\n');
      } catch {
        // Ignored
      }
    }
  }
}

export const sseService = new SseService();

// Heartbeat every 25 seconds (unreferenced so test process can exit cleanly)
setInterval(() => {
  sseService.sendHeartbeat();
}, 25000).unref();
