import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocket, WebSocketServer } from 'ws';
import { GameWorld } from './src/server/gameWorld.ts';
import type { ClientMessage, ServerMessage } from './src/shared/gameData.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  const clients = new Map<string, WebSocket>();
  let seq = 1;

  const broadcast = (msg: ServerMessage) => {
    const raw = JSON.stringify(msg);
    for (const ws of clients.values()) {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(raw);
      }
    }
  };

  const world = new GameWorld(broadcast);

  wss.on('connection', (ws) => {
    const playerId = `p_${seq++}`;
    clients.set(playerId, ws);

    ws.on('message', (data) => {
      try {
        const msg = JSON.parse(data.toString()) as ClientMessage;
        if (msg.type === 'join') {
          world.addPlayer(playerId, msg.name || 'Выживший');
          const welcome: ServerMessage = { type: 'welcome', playerId };
          ws.send(JSON.stringify(welcome));
          ws.send(JSON.stringify({ type: 'snapshot', data: world.getSnapshot() }));
        } else if (msg.type === 'input') {
          world.setInput(playerId, msg.moveX, msg.moveY, msg.angle, msg.attacking);
        } else if (msg.type === 'equip') {
          world.equipItem(playerId, msg.itemId);
        } else if (msg.type === 'craft') {
          const ok = world.craftItem(playerId, msg.itemId);
          if (ok) {
            ws.send(JSON.stringify({ type: 'event', kind: 'craft', message: 'Предмет создан!' }));
          }
        } else if (msg.type === 'craft_ammo') {
          const ok = world.craftAmmo(playerId);
          if (ok) {
            ws.send(JSON.stringify({ type: 'event', kind: 'craft', message: '+20 патронов' }));
          }
        } else if (msg.type === 'build') {
          world.buildPiece(playerId, msg.pieceType, msg.x, msg.y);
        } else if (msg.type === 'upgrade') {
          world.upgradeBuilding(playerId, msg.buildingId);
        } else if (msg.type === 'interact') {
          world.interact(playerId);
        } else if (msg.type === 'consume') {
          world.consume(playerId, msg.kind);
        } else if (msg.type === 'chat') {
          world.addChat(playerId, msg.text);
        } else if (msg.type === 'respawn') {
          world.respawnPlayer(playerId);
        } else if (msg.type === 'wipe_now') {
          const snap = world.getSnapshot();
          if (snap.onlineHumans <= 1) {
            world.resetWorld(true);
          }
        }
      } catch {
        // Ignore malformed packets
      }
    });

    ws.on('close', () => {
      clients.delete(playerId);
      world.removePlayer(playerId);
    });
  });

  // Authoritative 20Hz simulation + state broadcast
  let lastTick = Date.now();
  setInterval(() => {
    const now = Date.now();
    const dt = Math.min(0.08, (now - lastTick) / 1000);
    lastTick = now;
    world.tick(dt);

    if (clients.size > 0) {
      const payload = JSON.stringify({ type: 'snapshot', data: world.getSnapshot() } satisfies ServerMessage);
      for (const ws of clients.values()) {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(payload);
        }
      }
    }
  }, 50);

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, players: world.getSnapshot().onlineHumans });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = 3000;
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Rust Island PvP Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
