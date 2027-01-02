import crypto from 'node:crypto';

export const PHASES = Object.freeze({
  LOBBY: 'LOBBY',
  REVEAL: 'REVEAL',
  PLAY: 'PLAY',
  VOTING: 'VOTING',
  RESULT: 'RESULT'
});

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 12;

const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateRoomCode(existingRooms) {
  for (let attempt = 0; attempt < 50; attempt++) {
    let code = '';
    for (let i = 0; i < 4; i++) {
      code += ROOM_CODE_ALPHABET[crypto.randomInt(0, ROOM_CODE_ALPHABET.length)];
    }
    if (!existingRooms.has(code)) return code;
  }
  throw new Error('Failed to generate unique room code');
}

function generateToken() {
  return crypto.randomBytes(32).toString('hex');
}

export function secureShuffle(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Weighted random selection without replacement so players who were
 * recently imposters have a much lower probability of repeating.
 */
export function pickWeightedImposters(candidates, requestedCount, lastImposterKeys = new Set()) {
  const maxAllowed = Math.max(1, Math.floor((candidates.length - 1) / 2));
  const count = Math.max(1, Math.min(requestedCount, maxAllowed));
  const pool = candidates.map((item) => ({
    item,
    weight: lastImposterKeys.has(item.id ?? item) ? 1 : 12
  }));

  const chosen = [];
  for (let i = 0; i < count && pool.length > 0; i++) {
    const totalWeight = pool.reduce((sum, entry) => sum + entry.weight, 0);
    let roll = crypto.randomInt(0, totalWeight);
    let pickedIdx = 0;
    for (let j = 0; j < pool.length; j++) {
      roll -= pool[j].weight;
      if (roll < 0) {
        pickedIdx = j;
        break;
      }
    }
    chosen.push(pool[pickedIdx].item);
    pool.splice(pickedIdx, 1);
  }
  return chosen;
}

function sanitizeName(name) {
  if (typeof name !== 'string') return '';
  return name.trim().replace(/\s+/g, ' ').slice(0, 20);
}

function sanitizeClue(clue) {
  if (typeof clue !== 'string') return '';
  return clue.trim().replace(/\s+/g, ' ').slice(0, 40);
}

function createEmptyRound(number = 0) {
  return {
    number,
    secretWord: null,
    wordKey: null,
    wordCategory: null,
    wordHint: null,
    imposterIds: new Set(),
    turnOrder: [],
    turnIndex: 0,
    clues: [],
    votes: new Map(),
    result: null
  };
}

export class GameManager {
  constructor({
    bstClient,
    onRoomUpdate = () => {},
    durations = {}
  }) {
    this.bstClient = bstClient;
    this.onRoomUpdate = onRoomUpdate;
    this.durations = {
      revealMs: durations.revealMs ?? 15000,
      turnMs: durations.turnMs ?? 25000,
      votingMs: durations.votingMs ?? 30000
    };
    this.rooms = new Map();
    this.tokenIndex = new Map();
  }

  _clearTimer(room) {
    if (room.timer) {
      clearTimeout(room.timer);
      room.timer = null;
    }
    room.phaseEndsAt = null;
  }

  _scheduleTimer(room, ms, callback) {
    this._clearTimer(room);
    room.phaseEndsAt = Date.now() + ms;
    room.timer = setTimeout(() => {
      room.timer = null;
      callback();
    }, ms);
    if (typeof room.timer.unref === 'function') {
      room.timer.unref();
    }
  }

  _emit(room, notice = null) {
    this.onRoomUpdate(room, notice);
  }

  _getConnectedPlayers(room) {
    return Array.from(room.players.values()).filter((p) => p.connected);
  }

  _migrateHostIfNeeded(room) {
    const currentHost = room.players.get(room.hostId);
    if (currentHost && currentHost.connected) return false;
    const nextHost = this._getConnectedPlayers(room)[0];
    if (nextHost) {
      room.hostId = nextHost.id;
      return true;
    }
    return false;
  }

  _deleteRoomIfEmpty(room) {
    if (room.players.size === 0) {
      this._clearTimer(room);
      this.rooms.delete(room.code);
      return true;
    }
    return false;
  }

  createRoom(rawName) {
    const name = sanitizeName(rawName);
    if (!name) {
      throw new Error('Please enter a valid player name.');
    }

    const code = generateRoomCode(this.rooms);
    const playerId = crypto.randomUUID();
    const token = generateToken();

    const player = {
      id: playerId,
      name,
      token,
      ready: true,
      connected: true,
      joinedAt: Date.now()
    };

    const room = {
      code,
      hostId: playerId,
      phase: PHASES.LOBBY,
      category: 'All',
      settings: {
        imposterCount: 1,
        imposterGetsHint: false,
        imposterGetsCategory: false,
        imposterSeesTeammates: true
      },
      recentWordKeys: [],
      lastImposterIds: new Set(),
      players: new Map([[playerId, player]]),
      round: createEmptyRound(0),
      phaseEndsAt: null,
      timer: null
    };

    this.rooms.set(code, room);
    this.tokenIndex.set(token, { roomCode: code, playerId });

    return { room, player, token };
  }

  joinRoom(rawCode, rawName) {
    const code = typeof rawCode === 'string'
      ? rawCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '')
      : '';
    const name = sanitizeName(rawName);

    if (!code) throw new Error('Please enter a room code.');
    if (!name) throw new Error('Please enter a valid player name.');

    const room = this.rooms.get(code);
    if (!room) throw new Error('Room not found. Check the code and try again.');

    if (room.phase !== PHASES.LOBBY) {
      throw new Error('Game is already in progress. Wait for the next round.');
    }

    if (room.players.size >= MAX_PLAYERS) {
      throw new Error(`Room is full (max ${MAX_PLAYERS} players).`);
    }

    const lowerName = name.toLowerCase();
    for (const p of room.players.values()) {
      if (p.name.toLowerCase() === lowerName) {
        throw new Error(`The name "${name}" is already taken in this room.`);
      }
    }

    const playerId = crypto.randomUUID();
    const token = generateToken();
    const player = {
      id: playerId,
      name,
      token,
      ready: false,
      connected: true,
      joinedAt: Date.now()
    };

    room.players.set(playerId, player);
    this.tokenIndex.set(token, { roomCode: code, playerId });
    this._emit(room);

    return { room, player, token };
  }

  authenticate(token) {
    if (!token || typeof token !== 'string') return null;
    const entry = this.tokenIndex.get(token);
    if (!entry) return null;
    const room = this.rooms.get(entry.roomCode);
    if (!room) {
      this.tokenIndex.delete(token);
      return null;
    }
    const player = room.players.get(entry.playerId);
    if (!player) {
      this.tokenIndex.delete(token);
      return null;
    }
    return { room, player };
  }

  markConnected(roomCode, playerId) {
    const room = this.rooms.get(roomCode);
    if (!room) return null;
    const player = room.players.get(playerId);
    if (!player) return null;
    player.connected = true;
    this._emit(room);
    return room;
  }

  markDisconnected(roomCode, playerId) {
    const room = this.rooms.get(roomCode);
    if (!room) return;
    const player = room.players.get(playerId);
    if (!player) return;
    player.connected = false;

    const hostChanged = this._migrateHostIfNeeded(room);
    const connected = this._getConnectedPlayers(room);

    if (connected.length === 0) {
      this._clearTimer(room);
      return;
    }

    if (room.phase !== PHASES.LOBBY && room.phase !== PHASES.RESULT && connected.length < 2) {
      this._abortToLobby(room, `${player.name} disconnected. Too few connected players to continue.`);
      return;
    }

    if (room.phase === PHASES.PLAY) {
      const currentId = room.round.turnOrder[room.round.turnIndex];
      if (currentId === playerId) {
        this._advanceTurn(room, `${player.name} disconnected; turn skipped.`);
        return;
      }
    }

    if (room.phase === PHASES.VOTING && this._haveAllConnectedVoted(room)) {
      this._tallyAndFinishVoting(room);
      return;
    }

    this._emit(room, hostChanged ? 'Host migrated to another player.' : null);
  }

  leaveRoom(roomCode, playerId) {
    const room = this.rooms.get(roomCode);
    if (!room) return;
    const player = room.players.get(playerId);
    if (!player) return;

    this.tokenIndex.delete(player.token);
    room.players.delete(playerId);

    if (this._deleteRoomIfEmpty(room)) return;

    this._migrateHostIfNeeded(room);
    const connected = this._getConnectedPlayers(room);

    if (room.phase !== PHASES.LOBBY && room.phase !== PHASES.RESULT && connected.length < MIN_PLAYERS) {
      this._abortToLobby(room, `${player.name} left. Need at least ${MIN_PLAYERS} players.`);
      return;
    }

    if (room.phase === PHASES.PLAY) {
      const currentId = room.round.turnOrder[room.round.turnIndex];
      if (currentId === playerId) {
        this._advanceTurn(room, `${player.name} left; turn skipped.`);
        return;
      }
    }

    if (room.phase === PHASES.VOTING && this._haveAllConnectedVoted(room)) {
      this._tallyAndFinishVoting(room);
      return;
    }

    this._emit(room);
  }

  setReady(roomCode, playerId, ready) {
    const room = this._requireRoom(roomCode);
    if (room.phase !== PHASES.LOBBY) {
      throw new Error('Can only change ready status in the lobby.');
    }
    const player = room.players.get(playerId);
    if (!player) throw new Error('Player not found.');
    player.ready = Boolean(ready);
    this._emit(room);
  }

  setCategory(roomCode, playerId, category) {
    const room = this._requireRoom(roomCode);
    if (room.hostId !== playerId) {
      throw new Error('Only the host can change the category.');
    }
    if (room.phase !== PHASES.LOBBY) {
      throw new Error('Can only change category in the lobby.');
    }
    room.category = typeof category === 'string' && category.trim() ? category.trim() : 'All';
    this._emit(room);
  }

  updateSettings(roomCode, playerId, partial = {}) {
    const room = this._requireRoom(roomCode);
    if (room.hostId !== playerId) {
      throw new Error('Only the host can change game settings.');
    }
    if (room.phase !== PHASES.LOBBY) {
      throw new Error('Settings can only be changed in the lobby.');
    }
    if (partial.imposterCount !== undefined) {
      const n = Number(partial.imposterCount);
      if (Number.isInteger(n) && n >= 1 && n <= 3) {
        room.settings.imposterCount = n;
      }
    }
    if (partial.imposterGetsHint !== undefined) {
      room.settings.imposterGetsHint = Boolean(partial.imposterGetsHint);
    }
    if (partial.imposterGetsCategory !== undefined) {
      room.settings.imposterGetsCategory = Boolean(partial.imposterGetsCategory);
    }
    if (partial.imposterSeesTeammates !== undefined) {
      room.settings.imposterSeesTeammates = Boolean(partial.imposterSeesTeammates);
    }
    this._emit(room);
  }

  async startGame(roomCode, playerId) {
    const room = this._requireRoom(roomCode);
    if (room.hostId !== playerId) {
      throw new Error('Only the host can start the game.');
    }
    if (room.phase !== PHASES.LOBBY) {
      throw new Error('Game has already started.');
    }

    const connected = this._getConnectedPlayers(room);
    if (connected.length < MIN_PLAYERS) {
      throw new Error(`Need at least ${MIN_PLAYERS} connected players to start.`);
    }

    const unready = connected.filter((p) => p.id !== room.hostId && !p.ready);
    if (unready.length > 0) {
      throw new Error('All players must be ready before starting.');
    }

    const picked = await this.bstClient.selectRandomWord(
      room.category,
      new Set(room.recentWordKeys)
    );

    if (picked.key !== undefined) {
      room.recentWordKeys.push(picked.key);
      if (room.recentWordKeys.length > 40) {
        room.recentWordKeys.shift();
      }
    }

    const chosenImposters = pickWeightedImposters(
      connected,
      room.settings.imposterCount,
      room.lastImposterIds
    );
    const imposterIds = new Set(chosenImposters.map((p) => p.id));
    room.lastImposterIds = new Set(imposterIds);

    const turnOrder = secureShuffle(connected.map((p) => p.id));

    room.round = {
      number: room.round.number + 1,
      secretWord: picked.word,
      wordKey: picked.key,
      wordCategory: picked.category,
      wordHint: picked.hint || null,
      imposterIds,
      turnOrder,
      turnIndex: 0,
      clues: [],
      votes: new Map(),
      result: null
    };

    room.phase = PHASES.REVEAL;
    this._scheduleTimer(room, this.durations.revealMs, () => {
      if (room.phase === PHASES.REVEAL) {
        this._enterPlayPhase(room);
      }
    });
    this._emit(room);
  }

  advanceFromReveal(roomCode, playerId) {
    const room = this._requireRoom(roomCode);
    if (room.phase !== PHASES.REVEAL) {
      throw new Error('Not currently in role reveal phase.');
    }
    if (room.hostId !== playerId) {
      throw new Error('Only the host can skip the reveal timer.');
    }
    this._enterPlayPhase(room);
  }

  _enterPlayPhase(room) {
    room.phase = PHASES.PLAY;
    room.round.turnIndex = 0;
    this._ensureValidTurnOrAdvance(room);
  }

  _ensureValidTurnOrAdvance(room, notice = null) {
    while (room.round.turnIndex < room.round.turnOrder.length) {
      const pid = room.round.turnOrder[room.round.turnIndex];
      const p = room.players.get(pid);
      if (p && p.connected) {
        this._scheduleTimer(room, this.durations.turnMs, () => {
          if (room.phase === PHASES.PLAY) {
            const currentPlayer = room.players.get(room.round.turnOrder[room.round.turnIndex]);
            room.round.clues.push({
              playerId: pid,
              playerName: currentPlayer ? currentPlayer.name : 'Player',
              text: '(timed out)'
            });
            this._advanceTurn(room);
          }
        });
        this._emit(room, notice);
        return;
      }
      room.round.turnIndex++;
    }
    this._enterVotingPhase(room);
  }

  submitClue(roomCode, playerId, rawClue) {
    const room = this._requireRoom(roomCode);
    if (room.phase !== PHASES.PLAY) {
      throw new Error('Clues can only be submitted during the play phase.');
    }
    const currentId = room.round.turnOrder[room.round.turnIndex];
    if (currentId !== playerId) {
      throw new Error('It is not your turn.');
    }
    const player = room.players.get(playerId);
    const text = sanitizeClue(rawClue) || '(spoke aloud)';
    room.round.clues.push({
      playerId,
      playerName: player.name,
      text
    });
    this._advanceTurn(room);
  }

  _advanceTurn(room, notice = null) {
    room.round.turnIndex++;
    this._ensureValidTurnOrAdvance(room, notice);
  }

  _enterVotingPhase(room) {
    room.phase = PHASES.VOTING;
    room.round.votes.clear();
    this._scheduleTimer(room, this.durations.votingMs, () => {
      if (room.phase === PHASES.VOTING) {
        this._tallyAndFinishVoting(room);
      }
    });
    this._emit(room);
  }

  _haveAllConnectedVoted(room) {
    const connected = this._getConnectedPlayers(room);
    return connected.length > 0 && connected.every((p) => room.round.votes.has(p.id));
  }

  submitVote(roomCode, voterId, targetId) {
    const room = this._requireRoom(roomCode);
    if (room.phase !== PHASES.VOTING) {
      throw new Error('Voting is not active right now.');
    }
    if (!room.players.has(voterId)) {
      throw new Error('Voter not in room.');
    }
    if (room.round.votes.has(voterId)) {
      throw new Error('You have already voted.');
    }
    if (!room.players.has(targetId)) {
      throw new Error('Invalid vote target.');
    }
    if (voterId === targetId) {
      throw new Error('You cannot vote for yourself.');
    }

    room.round.votes.set(voterId, targetId);

    if (this._haveAllConnectedVoted(room)) {
      this._tallyAndFinishVoting(room);
    } else {
      this._emit(room);
    }
  }

  _tallyAndFinishVoting(room) {
    this._clearTimer(room);
    room.phase = PHASES.RESULT;

    const counts = new Map();
    for (const p of room.players.values()) {
      counts.set(p.id, 0);
    }
    for (const targetId of room.round.votes.values()) {
      counts.set(targetId, (counts.get(targetId) || 0) + 1);
    }

    let maxVotes = 0;
    for (const c of counts.values()) {
      if (c > maxVotes) maxVotes = c;
    }

    const topIds = [];
    if (maxVotes > 0) {
      for (const [pid, c] of counts.entries()) {
        if (c === maxVotes) topIds.push(pid);
      }
    }

    const isTie = topIds.length !== 1;
    const ejectedId = isTie ? null : topIds[0];
    const imposterCaught = !isTie && room.round.imposterIds.has(ejectedId);

    const imposterIds = Array.from(room.round.imposterIds);
    const imposterNames = imposterIds
      .map((id) => room.players.get(id)?.name || 'Unknown');

    const voteCounts = Array.from(room.players.values())
      .map((p) => ({
        playerId: p.id,
        playerName: p.name,
        count: counts.get(p.id) || 0
      }))
      .sort((a, b) => b.count - a.count);

    let reason = '';
    if (maxVotes === 0) {
      reason = 'No votes were cast. The Imposter escapes!';
    } else if (isTie) {
      reason = 'The vote ended in a tie! Nobody was ejected, so the Imposter wins!';
    } else if (imposterCaught) {
      const ejected = room.players.get(ejectedId);
      reason = `${ejected ? ejected.name : 'An Imposter'} was caught by the crew!`;
    } else {
      const ejected = room.players.get(ejectedId);
      reason = `${ejected ? ejected.name : 'An innocent player'} was ejected! The Imposter escapes!`;
    }

    room.round.result = {
      outcome: imposterCaught ? 'CREWMATES_WIN' : 'IMPOSTER_WIN',
      reason,
      isTie,
      ejectedId,
      imposterId: imposterIds[0] || null,
      imposterIds,
      imposterName: imposterNames.join(', '),
      imposterNames,
      secretWord: room.round.secretWord,
      wordCategory: room.round.wordCategory,
      voteCounts
    };

    this._emit(room);
  }

  playAgain(roomCode, playerId) {
    const room = this._requireRoom(roomCode);
    if (room.hostId !== playerId) {
      throw new Error('Only the host can start a new round.');
    }
    if (room.phase !== PHASES.RESULT) {
      throw new Error('Can only return to lobby from the result screen.');
    }
    this._resetToLobby(room);
  }

  _abortToLobby(room, notice) {
    this._resetToLobby(room, notice);
  }

  _resetToLobby(room, notice = null) {
    this._clearTimer(room);
    room.phase = PHASES.LOBBY;
    const prevNumber = room.round.number;
    room.round = createEmptyRound(prevNumber);
    for (const p of room.players.values()) {
      p.ready = p.id === room.hostId;
    }
    this._emit(room, notice);
  }

  _requireRoom(roomCode) {
    const room = this.rooms.get(roomCode);
    if (!room) throw new Error('Room not found.');
    return room;
  }

  getPublicState(room) {
    const connectedCount = this._getConnectedPlayers(room).length;
    const players = Array.from(room.players.values()).map((p) => ({
      id: p.id,
      name: p.name,
      ready: p.ready,
      connected: p.connected,
      isHost: p.id === room.hostId
    }));

    const state = {
      code: room.code,
      phase: room.phase,
      category: room.category,
      settings: { ...room.settings },
      hostId: room.hostId,
      roundNumber: room.round.number,
      serverTime: Date.now(),
      phaseEndsAt: room.phaseEndsAt,
      players,
      minPlayers: MIN_PLAYERS,
      maxPlayers: MAX_PLAYERS
    };

    if (room.phase === PHASES.PLAY) {
      state.play = {
        turnOrder: room.round.turnOrder,
        currentTurnIndex: room.round.turnIndex,
        currentTurnPlayerId: room.round.turnOrder[room.round.turnIndex] || null,
        clues: room.round.clues
      };
    }

    if (room.phase === PHASES.VOTING) {
      state.voting = {
        votedCount: room.round.votes.size,
        totalVoters: connectedCount
      };
    }

    if (room.phase === PHASES.RESULT) {
      state.result = room.round.result;
      state.clues = room.round.clues;
    }

    return state;
  }

  getPrivateState(room, playerId) {
    const hasVoted = room.round.votes.has(playerId);
    const myVoteTargetId = hasVoted ? room.round.votes.get(playerId) : null;

    if (room.phase === PHASES.LOBBY) {
      return {
        playerId,
        role: null,
        word: null,
        wordCategory: null,
        wordHint: null,
        teammates: [],
        hasVoted: false,
        myVoteTargetId: null
      };
    }

    const isImposter = room.round.imposterIds.has(playerId);

    if (room.phase === PHASES.RESULT) {
      return {
        playerId,
        role: isImposter ? 'IMPOSTER' : 'CREWMATE',
        word: room.round.secretWord,
        wordCategory: room.round.wordCategory,
        wordHint: room.round.wordHint,
        teammates: [],
        hasVoted,
        myVoteTargetId
      };
    }

    let teammates = [];
    if (isImposter && room.settings.imposterSeesTeammates && room.round.imposterIds.size > 1) {
      teammates = Array.from(room.round.imposterIds)
        .filter((id) => id !== playerId)
        .map((id) => room.players.get(id)?.name)
        .filter(Boolean);
    }

    // Imposter NEVER receives word or wordKey; only receives hint/category if explicitly enabled
    return {
      playerId,
      role: isImposter ? 'IMPOSTER' : 'CREWMATE',
      word: isImposter ? null : room.round.secretWord,
      wordCategory: isImposter
        ? (room.settings.imposterGetsCategory ? room.round.wordCategory : null)
        : room.round.wordCategory,
      wordHint: isImposter && room.settings.imposterGetsHint ? room.round.wordHint : null,
      teammates,
      hasVoted,
      myVoteTargetId
    };
  }
}
