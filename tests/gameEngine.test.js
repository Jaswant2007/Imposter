import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { GameManager, PHASES, MAX_PLAYERS, pickWeightedImposters } from '../server/gameEngine.js';

function createMockBstClient(word = 'Submarine', key = 42, category = 'Objects', hint = 'Underwater') {
  return {
    async getCategories() {
      return { total: 1, categories: [{ name: category, count: 1 }] };
    },
    async selectRandomWord() {
      return { key, category, word, hint, poolSize: 1 };
    }
  };
}

describe('GameManager state machine and secrecy', () => {
  it('enforces room validation, duplicate names, and full rooms', () => {
    const gm = new GameManager({ bstClient: createMockBstClient() });
    const { room } = gm.createRoom('Alice');

    assert.throws(() => gm.joinRoom('ZZZZ', 'Bob'), /Room not found/);
    assert.throws(() => gm.joinRoom(room.code, 'alice'), /already taken/);
    assert.throws(() => gm.joinRoom(room.code, '   '), /valid player name/);

    // Lowercase / whitespace-padded room code should still join cleanly
    const joined = gm.joinRoom(` ${room.code.toLowerCase()} `, 'Zoe');
    assert.equal(joined.player.name, 'Zoe');

    for (let i = 2; i < MAX_PLAYERS; i++) {
      gm.joinRoom(room.code, `Player${i}`);
    }
    assert.throws(() => gm.joinRoom(room.code, 'Extra'), /Room is full/);
  });

  it('never leaks secret word, wordKey, or imposter identity to unauthorized projections', async () => {
    const secretWord = 'Cappuccino';
    const wordKey = 777;
    const gm = new GameManager({
      bstClient: createMockBstClient(secretWord, wordKey, 'Food'),
      durations: { revealMs: 5000, turnMs: 5000, votingMs: 5000 }
    });

    const p1 = gm.createRoom('Alice');
    const p2 = gm.joinRoom(p1.room.code, 'Bob');
    const p3 = gm.joinRoom(p1.room.code, 'Charlie');
    const code = p1.room.code;

    gm.setReady(code, p2.player.id, true);
    gm.setReady(code, p3.player.id, true);
    gm.updateSettings(code, p1.player.id, { imposterGetsHint: false, imposterGetsCategory: false });

    // Non-host cannot start
    await assert.rejects(() => gm.startGame(code, p2.player.id), /Only the host/);

    await gm.startGame(code, p1.player.id);
    assert.equal(p1.room.phase, PHASES.REVEAL);

    // Public state must never contain secret word, wordKey, or imposterId
    const pubJson = JSON.stringify(gm.getPublicState(p1.room));
    assert.equal(pubJson.includes(secretWord), false);
    assert.equal(pubJson.includes(String(wordKey)), false);
    assert.equal(pubJson.includes('imposterId'), false);
    assert.equal(pubJson.includes(p1.token), false);

    // Exactly one imposter, two crewmates
    const privates = [p1, p2, p3].map((p) => gm.getPrivateState(p1.room, p.player.id));
    const imposters = privates.filter((s) => s.role === 'IMPOSTER');
    const crewmates = privates.filter((s) => s.role === 'CREWMATE');
    assert.equal(imposters.length, 1);
    assert.equal(crewmates.length, 2);

    // Imposter must never receive word, wordCategory, or wordKey
    const imp = imposters[0];
    assert.equal(imp.word, null);
    assert.equal(imp.wordCategory, null);
    assert.equal(JSON.stringify(imp).includes(secretWord), false);
    assert.equal(JSON.stringify(imp).includes(String(wordKey)), false);

    // Crewmates receive the word, not wordKey
    for (const c of crewmates) {
      assert.equal(c.word, secretWord);
      assert.equal(JSON.stringify(c).includes(String(wordKey)), false);
    }

    gm._clearTimer(p1.room);
  });

  it('runs a full round, prevents double/self votes, handles ties, and resets cleanly', async () => {
    const gm = new GameManager({
      bstClient: createMockBstClient('Volcano', 4, 'Places'),
      durations: { revealMs: 5000, turnMs: 5000, votingMs: 5000 }
    });

    const p1 = gm.createRoom('Alice');
    const p2 = gm.joinRoom(p1.room.code, 'Bob');
    const p3 = gm.joinRoom(p1.room.code, 'Charlie');
    const code = p1.room.code;

    gm.setReady(code, p2.player.id, true);
    gm.setReady(code, p3.player.id, true);
    gm.updateSettings(code, p1.player.id, { imposterGetsHint: false, imposterGetsCategory: false });
    await gm.startGame(code, p1.player.id);

    // Wrong-phase action rejected
    assert.throws(() => gm.submitVote(code, p1.player.id, p2.player.id), /not active/);

    gm.advanceFromReveal(code, p1.player.id);
    assert.equal(p1.room.phase, PHASES.PLAY);

    // Play turns in order
    for (let i = 0; i < 3; i++) {
      const currentId = p1.room.round.turnOrder[p1.room.round.turnIndex];
      const otherId = [p1, p2, p3].find((p) => p.player.id !== currentId).player.id;
      assert.throws(() => gm.submitClue(code, otherId, 'cheat'), /not your turn/);
      gm.submitClue(code, currentId, `clue-${i}`);
    }

    assert.equal(p1.room.phase, PHASES.VOTING);

    // Self-vote rejected
    assert.throws(() => gm.submitVote(code, p1.player.id, p1.player.id), /yourself/);

    // 3-way tie: 1->2, 2->3, 3->1
    gm.submitVote(code, p1.player.id, p2.player.id);
    assert.throws(() => gm.submitVote(code, p1.player.id, p3.player.id), /already voted/);

    // Public state during voting shows count only, not choices
    const votingPub = gm.getPublicState(p1.room);
    assert.equal(votingPub.voting.votedCount, 1);
    assert.equal(votingPub.voting.totalVoters, 3);
    assert.equal(JSON.stringify(votingPub).includes(p2.player.id) && JSON.stringify(votingPub.voting).includes(p2.player.id), false);

    gm.submitVote(code, p2.player.id, p3.player.id);
    gm.submitVote(code, p3.player.id, p1.player.id);

    assert.equal(p1.room.phase, PHASES.RESULT);
    assert.equal(p1.room.round.result.isTie, true);
    assert.equal(p1.room.round.result.outcome, 'IMPOSTER_WIN');
    assert.equal(p1.room.round.result.secretWord, 'Volcano');

    // Play again returns to LOBBY and clears secrets
    gm.playAgain(code, p1.player.id);
    assert.equal(p1.room.phase, PHASES.LOBBY);
    assert.equal(p1.room.round.secretWord, null);
    assert.equal(p1.room.round.imposterIds.size, 0);
    assert.equal(gm.getPrivateState(p1.room, p1.player.id).role, null);
  });

  it('migrates host when host disconnects', () => {
    const gm = new GameManager({ bstClient: createMockBstClient() });
    const p1 = gm.createRoom('Alice');
    const p2 = gm.joinRoom(p1.room.code, 'Bob');

    gm.markDisconnected(p1.room.code, p1.player.id);
    assert.equal(p1.room.hostId, p2.player.id);
  });

  it('supports multi-imposter settings, optional hint/category/teammates, and anti-repeat weighting', async () => {
    const gm = new GameManager({
      bstClient: createMockBstClient('Train', 202, 'Vehicles', 'Iron tracks'),
      durations: { revealMs: 5000, turnMs: 5000, votingMs: 5000 }
    });

    const players = [gm.createRoom('P1')];
    const code = players[0].room.code;
    for (let i = 2; i <= 5; i++) {
      const joined = gm.joinRoom(code, `P${i}`);
      gm.setReady(code, joined.player.id, true);
      players.push(joined);
    }

    gm.updateSettings(code, players[0].player.id, {
      imposterCount: 2,
      imposterGetsHint: true,
      imposterGetsCategory: true,
      imposterSeesTeammates: true
    });

    await gm.startGame(code, players[0].player.id);
    const privs = players.map((p) => gm.getPrivateState(players[0].room, p.player.id));
    const imposters = privs.filter((s) => s.role === 'IMPOSTER');
    const crewmates = privs.filter((s) => s.role === 'CREWMATE');

    assert.equal(imposters.length, 2);
    assert.equal(crewmates.length, 3);
    for (const imp of imposters) {
      assert.equal(imp.word, null);
      assert.equal(imp.wordHint, 'Iron tracks');
      assert.equal(imp.wordCategory, 'Vehicles');
      assert.equal(imp.teammates.length, 1);
    }

    // Weighted imposter selection strongly avoids repeating last imposter
    const candidates = [{ id: 'A' }, { id: 'B' }, { id: 'C' }, { id: 'D' }];
    let repeatCount = 0;
    for (let i = 0; i < 60; i++) {
      const picked = pickWeightedImposters(candidates, 1, new Set(['A']));
      if (picked[0].id === 'A') repeatCount++;
    }
    assert.ok(repeatCount < 15, `Expected A to repeat rarely, got ${repeatCount}/60`);

    gm._clearTimer(players[0].room);
  });
});
