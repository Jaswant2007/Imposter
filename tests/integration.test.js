import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { io as createClient } from 'socket.io-client';
import { createAppServer } from '../server/index.js';
import { WORD_ICONS } from '../server/wordVisuals.js';

function connectClient(baseUrl, token) {
  return new Promise((resolve, reject) => {
    const socket = createClient(baseUrl, {
      auth: { token },
      transports: ['websocket'],
      reconnection: false
    });
    const updates = [];
    socket.on('state:update', (payload) => {
      updates.push(payload);
    });
    socket.once('connect', () => resolve({ socket, updates }));
    socket.once('connect_error', reject);
  });
}

function emitAck(socket, event, payload = {}) {
  return new Promise((resolve) => {
    socket.emit(event, payload, resolve);
  });
}

async function waitFor(predicate, timeoutMs = 3000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (predicate()) return;
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error('Timed out waiting for condition');
}

describe('End-to-end 3-client round with real C BST engine', () => {
  it('plays a complete round, enforces imposter secrecy over the wire, and handles reconnect', async () => {
    const { server, io } = createAppServer({
      durations: { revealMs: 10000, turnMs: 10000, votingMs: 10000 }
    });

    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    const baseUrl = `http://127.0.0.1:${port}`;

    let c1, c2, c3, c2Reconnected;
    try {
      // 1. Categories from C BST
      const catRes = await fetch(`${baseUrl}/api/categories`);
      assert.equal(catRes.status, 200);
      const catData = await catRes.json();
      assert.ok(catData.total >= 50);

      // 2. Reject unauthenticated socket
      await assert.rejects(connectClient(baseUrl, 'invalid-token'));

      // 3. Create & join room with 3 separate clients
      const r1 = await fetch(`${baseUrl}/api/rooms`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerName: 'Alice' })
      }).then((r) => r.json());

      const r2 = await fetch(`${baseUrl}/api/rooms/${r1.roomCode}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerName: 'Bob' })
      }).then((r) => r.json());

      const r3 = await fetch(`${baseUrl}/api/rooms/${r1.roomCode}/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerName: 'Charlie' })
      }).then((r) => r.json());

      c1 = await connectClient(baseUrl, r1.token);
      c2 = await connectClient(baseUrl, r2.token);
      c3 = await connectClient(baseUrl, r3.token);

      await waitFor(() => c1.updates.at(-1)?.room?.players?.length === 3);

      // 4. Ready & Start (LOBBY -> REVEAL)
      assert.equal((await emitAck(c2.socket, 'lobby:ready', { ready: true })).ok, true);
      assert.equal((await emitAck(c3.socket, 'lobby:ready', { ready: true })).ok, true);
      assert.equal((await emitAck(c1.socket, 'game:start')).ok, true);

      await waitFor(() =>
        c1.updates.at(-1)?.room?.phase === 'REVEAL' &&
        c2.updates.at(-1)?.room?.phase === 'REVEAL' &&
        c3.updates.at(-1)?.room?.phase === 'REVEAL'
      );

      const clients = [
        { name: 'Alice', id: r1.playerId, token: r1.token, conn: c1 },
        { name: 'Bob', id: r2.playerId, token: r2.token, conn: c2 },
        { name: 'Charlie', id: r3.playerId, token: r3.token, conn: c3 }
      ];

      const imposter = clients.find((c) => c.conn.updates.at(-1).me.role === 'IMPOSTER');
      const crewmates = clients.filter((c) => c.conn.updates.at(-1).me.role === 'CREWMATE');
      assert.ok(imposter, 'Exactly one imposter');
      assert.equal(crewmates.length, 2);

      const secretWord = crewmates[0].conn.updates.at(-1).me.word;
      assert.ok(typeof secretWord === 'string' && secretWord.length > 0);
      assert.equal(crewmates[1].conn.updates.at(-1).me.word, secretWord);

      // Verify imposter never received secretWord in any frame so far
      for (const frame of imposter.conn.updates) {
        assert.equal(JSON.stringify(frame).includes(secretWord), false);
        assert.equal(frame.me.word, null);
      }

      // 5. REVEAL -> PLAY
      assert.equal((await emitAck(c1.socket, 'reveal:skip')).ok, true);
      await waitFor(() => c1.updates.at(-1)?.room?.phase === 'PLAY');

      for (let i = 0; i < 3; i++) {
        const turnId = c1.updates.at(-1).room.play.currentTurnPlayerId;
        const active = clients.find((c) => c.id === turnId);
        const ack = await emitAck(active.conn.socket, 'play:clue', { clue: `hint-${i}` });
        assert.equal(ack.ok, true);
        if (i < 2) {
          await waitFor(() => c1.updates.at(-1)?.room?.play?.clues?.length === i + 1);
        }
      }

      await waitFor(() => c1.updates.at(-1)?.room?.phase === 'VOTING');

      // 6. Test reconnect for Bob during VOTING
      c2.socket.disconnect();
      await waitFor(() => {
        const bob = c1.updates.at(-1).room.players.find((p) => p.id === r2.playerId);
        return bob && bob.connected === false;
      });

      c2Reconnected = await connectClient(baseUrl, r2.token);
      await waitFor(() => c2Reconnected.updates.length > 0);
      const bobRestored = c2Reconnected.updates.at(-1);
      assert.equal(bobRestored.room.phase, 'VOTING');
      assert.equal(bobRestored.me.playerId, r2.playerId);
      if (imposter.id === r2.playerId) {
        assert.equal(bobRestored.me.role, 'IMPOSTER');
        assert.equal(bobRestored.me.word, null);
      } else {
        assert.equal(bobRestored.me.role, 'CREWMATE');
        assert.equal(bobRestored.me.word, secretWord);
      }

      // Replace c2 ref with reconnected socket
      clients.find((c) => c.id === r2.playerId).conn = c2Reconnected;

      // Verify imposter still hasn't received secretWord in VOTING
      for (const frame of imposter.conn.updates) {
        assert.equal(JSON.stringify(frame).includes(secretWord), false);
      }

      // 7. Vote out the imposter (VOTING -> RESULT)
      for (const c of crewmates) {
        const ack = await emitAck(c.conn.socket, 'voting:cast', { targetId: imposter.id });
        assert.equal(ack.ok, true);
      }
      // Imposter votes for first crewmate
      assert.equal(
        (await emitAck(imposter.conn.socket, 'voting:cast', { targetId: crewmates[0].id })).ok,
        true
      );

      await waitFor(() => c1.updates.at(-1)?.room?.phase === 'RESULT');
      const result = c1.updates.at(-1).room.result;
      assert.equal(result.outcome, 'CREWMATES_WIN');
      assert.equal(result.imposterId, imposter.id);
      assert.equal(result.secretWord, secretWord);

      // 8. Play Again (RESULT -> LOBBY)
      assert.equal((await emitAck(c1.socket, 'result:playAgain')).ok, true);
      await waitFor(() => c1.updates.at(-1)?.room?.phase === 'LOBBY');
      assert.equal(c1.updates.at(-1).me.role, null);
      assert.equal(c1.updates.at(-1).me.word, null);

      // 9. Quick Pass & Play endpoint uses real C BST & independent imposter count
      const quickRes = await fetch(`${baseUrl}/api/quick-game`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerNames: ['Sam', 'Mia', 'Leo'], category: 'Food', imposterCount: 2 })
      });
      assert.equal(quickRes.status, 200);
      const quickData = await quickRes.json();
      assert.equal(quickData.category, 'Food');
      assert.ok(typeof quickData.word === 'string' && quickData.word.length > 0);
      assert.equal(quickData.players.filter((p) => p.isImposter).length, 2);

      // 10. Every word in data/words.txt has an exact visual icon and valid SVG image endpoint
      const lines = fs.readFileSync('data/words.txt', 'utf8').trim().split(/\r?\n/);
      for (const line of lines) {
        const word = line.split('|')[2];
        assert.ok(WORD_ICONS[word], `Missing exact icon for word: ${word}`);
      }
      const imgRes = await fetch(`${baseUrl}/api/word-image/${encodeURIComponent(quickData.word)}`);
      assert.equal(imgRes.status, 200);
      assert.match(imgRes.headers.get('content-type') || '', /image\/svg\+xml/);
      const svgBody = await imgRes.text();
      assert.ok(svgBody.includes('<svg') && svgBody.includes(quickData.word));
    } finally {
      c1?.socket?.disconnect();
      c2?.socket?.disconnect();
      c2Reconnected?.socket?.disconnect();
      c3?.socket?.disconnect();
      io.close();
      await new Promise((resolve) => server.close(resolve));
    }
  });
});
