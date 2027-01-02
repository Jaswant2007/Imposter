import http from 'node:http';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import express from 'express';
import { Server as SocketIOServer } from 'socket.io';
import { BstClient } from './bstClient.js';
import { GameManager, MAX_PLAYERS, pickWeightedImposters, secureShuffle } from './gameEngine.js';
import { renderWordImageSvg } from './wordVisuals.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, '..', 'public');

export function createAppServer({ bstClient = new BstClient(), durations = {} } = {}) {
  const app = express();
  const server = http.createServer(app);
  const io = new SocketIOServer(server, {
    cors: { origin: false }
  });

  app.use(express.json({ limit: '16kb' }));
  app.use(express.static(PUBLIC_DIR));

  let gameManager;

  function emitRoomState(room, notice = null) {
    const publicState = gameManager.getPublicState(room);
    const roomSockets = io.sockets.adapter.rooms.get(`room:${room.code}`);
    if (!roomSockets) return;

    for (const socketId of roomSockets) {
      const sock = io.sockets.sockets.get(socketId);
      if (!sock || !sock.data.playerId) continue;
      const privateState = gameManager.getPrivateState(room, sock.data.playerId);
      sock.emit('state:update', {
        room: publicState,
        me: privateState,
        notice
      });
    }
  }

  gameManager = new GameManager({
    bstClient,
    durations,
    onRoomUpdate: emitRoomState
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, serverTime: Date.now() });
  });

  app.get('/api/word-image/:word', (req, res) => {
    const svg = renderWordImageSvg(req.params.word);
    res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(svg);
  });

  app.get('/api/categories', async (_req, res) => {
    try {
      const data = await bstClient.getCategories();
      res.json(data);
    } catch (err) {
      res.status(500).json({ error: 'Failed to load categories from BST engine.' });
    }
  });

  // Pass-and-Play (single-device) round setup powered by the C BST engine
  app.post('/api/quick-game', async (req, res) => {
    try {
      const {
        playerNames,
        category = 'All',
        imposterCount = 1,
        imposterGetsHint = true,
        imposterGetsCategory = true,
        imposterSeesTeammates = true,
        recentWordKeys = [],
        lastImposterNames = []
      } = req.body || {};
      if (!Array.isArray(playerNames)) {
        return res.status(400).json({ error: 'playerNames must be an array.' });
      }
      const cleaned = [];
      const seen = new Set();
      for (const raw of playerNames) {
        const name = typeof raw === 'string' ? raw.trim().replace(/\s+/g, ' ').slice(0, 20) : '';
        if (!name) continue;
        const lower = name.toLowerCase();
        if (seen.has(lower)) {
          return res.status(400).json({ error: `Duplicate player name "${name}".` });
        }
        seen.add(lower);
        cleaned.push(name);
      }
      if (cleaned.length < 3 || cleaned.length > MAX_PLAYERS) {
        return res.status(400).json({ error: `Add between 3 and ${MAX_PLAYERS} players to start.` });
      }

      const excludedKeys = new Set(
        Array.isArray(recentWordKeys) ? recentWordKeys.map(Number).filter(Number.isFinite) : []
      );
      const picked = await bstClient.selectRandomWord(category, excludedKeys);

      const candidates = cleaned.map((name, idx) => ({ id: name, name, idx }));
      const lastImposters = new Set(Array.isArray(lastImposterNames) ? lastImposterNames : []);
      const chosenImposters = pickWeightedImposters(candidates, Number(imposterCount) || 1, lastImposters);
      const imposterNameSet = new Set(chosenImposters.map((c) => c.name));

      const players = candidates.map((c) => ({
        id: `local-${c.idx + 1}`,
        name: c.name,
        isImposter: imposterNameSet.has(c.name)
      }));

      const turnOrder = secureShuffle(players.map((p) => p.id));

      return res.json({
        wordKey: picked.key,
        word: picked.word,
        category: picked.category,
        hint: imposterGetsHint ? (picked.hint || null) : null,
        imposterGetsCategory: Boolean(imposterGetsCategory),
        imposterSeesTeammates: Boolean(imposterSeesTeammates),
        imposterNames: Array.from(imposterNameSet),
        turnOrder,
        players
      });
    } catch (err) {
      return res.status(500).json({ error: err.message || 'Failed to start quick game.' });
    }
  });

  app.post('/api/rooms', (req, res) => {
    try {
      const { playerName } = req.body || {};
      const { room, player, token } = gameManager.createRoom(playerName);
      res.status(201).json({
        token,
        roomCode: room.code,
        playerId: player.id,
        room: gameManager.getPublicState(room),
        me: gameManager.getPrivateState(room, player.id)
      });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  app.post('/api/rooms/:code/join', (req, res) => {
    try {
      const { playerName } = req.body || {};
      const { room, player, token } = gameManager.joinRoom(req.params.code, playerName);
      res.status(200).json({
        token,
        roomCode: room.code,
        playerId: player.id,
        room: gameManager.getPublicState(room),
        me: gameManager.getPrivateState(room, player.id)
      });
    } catch (err) {
      const status = err.message.includes('not found') ? 404 : 400;
      res.status(status).json({ error: err.message });
    }
  });

  app.get('/api/rooms/me', (req, res) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : (req.headers['x-session-token'] || '');
    const session = gameManager.authenticate(token);
    if (!session) {
      return res.status(401).json({ error: 'Session expired or invalid.' });
    }
    const { room, player } = session;
    return res.json({
      roomCode: room.code,
      playerId: player.id,
      room: gameManager.getPublicState(room),
      me: gameManager.getPrivateState(room, player.id)
    });
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    const session = gameManager.authenticate(token);
    if (!session) {
      return next(new Error('Unauthorized session'));
    }
    socket.data.roomCode = session.room.code;
    socket.data.playerId = session.player.id;
    return next();
  });

  io.on('connection', (socket) => {
    const { roomCode, playerId } = socket.data;
    socket.join(`room:${roomCode}`);
    socket.join(`player:${playerId}`);

    const room = gameManager.markConnected(roomCode, playerId);
    if (room) {
      socket.emit('state:update', {
        room: gameManager.getPublicState(room),
        me: gameManager.getPrivateState(room, playerId),
        notice: null
      });
    }

    const handle = (fn) => async (payload, ack) => {
      const reply = typeof ack === 'function' ? ack : () => {};
      try {
        await fn(payload || {});
        reply({ ok: true });
      } catch (err) {
        reply({ ok: false, error: err.message });
      }
    };

    socket.on('lobby:ready', handle(({ ready }) => {
      gameManager.setReady(roomCode, playerId, ready);
    }));

    socket.on('lobby:category', handle(({ category }) => {
      gameManager.setCategory(roomCode, playerId, category);
    }));

    socket.on('lobby:settings', handle((settings) => {
      gameManager.updateSettings(roomCode, playerId, settings);
    }));

    socket.on('game:start', handle(async () => {
      await gameManager.startGame(roomCode, playerId);
    }));

    socket.on('reveal:skip', handle(() => {
      gameManager.advanceFromReveal(roomCode, playerId);
    }));

    socket.on('play:clue', handle(({ clue }) => {
      gameManager.submitClue(roomCode, playerId, clue);
    }));

    socket.on('voting:cast', handle(({ targetId }) => {
      gameManager.submitVote(roomCode, playerId, targetId);
    }));

    socket.on('result:playAgain', handle(() => {
      gameManager.playAgain(roomCode, playerId);
    }));

    socket.on('room:leave', handle(() => {
      socket.leave(`room:${roomCode}`);
      gameManager.leaveRoom(roomCode, playerId);
    }));

    socket.on('disconnect', () => {
      gameManager.markDisconnected(roomCode, playerId);
    });
  });

  return { app, server, io, gameManager };
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const PORT = Number(process.env.PORT) || 3000;
  const { server } = createAppServer();
  server.listen(PORT, () => {
    console.log(`Imposter BST server listening on http://localhost:${PORT}`);
  });
}
