const TOKEN_KEY = 'imposter_session_token';

const state = {
  token: sessionStorage.getItem(TOKEN_KEY) || null,
  playerId: null,
  room: null,
  me: null,
  socket: null,
  serverOffsetMs: 0,
  phaseDurationMs: 15000,
  lastPhase: null,
  lastPhaseEndsAt: null,
  selectedVoteId: null,
  resultTimers: []
};

const el = {
  topbar: document.getElementById('topbar'),
  headerRoomCode: document.getElementById('headerRoomCode'),
  connBadge: document.getElementById('connBadge'),
  connText: document.getElementById('connText'),
  leaveBtn: document.getElementById('leaveBtn'),
  toastStack: document.getElementById('toastStack'),
  updateBanner: document.getElementById('updateBanner'),
  updateAppBtn: document.getElementById('updateAppBtn'),
  loadingOverlay: document.getElementById('loadingOverlay'),
  loadingText: document.getElementById('loadingText'),

  screenHome: document.getElementById('screenHome'),
  screenLobby: document.getElementById('screenLobby'),
  screenReveal: document.getElementById('screenReveal'),
  screenPlay: document.getElementById('screenPlay'),
  screenVoting: document.getElementById('screenVoting'),
  screenResult: document.getElementById('screenResult'),

  playerNameInput: document.getElementById('playerNameInput'),
  createRoomBtn: document.getElementById('createRoomBtn'),
  roomCodeInput: document.getElementById('roomCodeInput'),
  joinRoomBtn: document.getElementById('joinRoomBtn'),

  lobbyCode: document.getElementById('lobbyCode'),
  copyCodeBtn: document.getElementById('copyCodeBtn'),
  categorySelect: document.getElementById('categorySelect'),
  categoryReadonlyBadge: document.getElementById('categoryReadonlyBadge'),
  playerCountBadge: document.getElementById('playerCountBadge'),
  lobbyPlayerList: document.getElementById('lobbyPlayerList'),
  readyToggleBtn: document.getElementById('readyToggleBtn'),
  startGameBtn: document.getElementById('startGameBtn'),
  lobbyHelperText: document.getElementById('lobbyHelperText'),

  revealTimer: document.getElementById('revealTimer'),
  revealProgress: document.getElementById('revealProgress'),
  revealCard: document.getElementById('revealCard'),
  revealRoleTag: document.getElementById('revealRoleTag'),
  revealWordDisplay: document.getElementById('revealWordDisplay'),
  revealSubDisplay: document.getElementById('revealSubDisplay'),
  skipRevealBtn: document.getElementById('skipRevealBtn'),

  playTimer: document.getElementById('playTimer'),
  playProgress: document.getElementById('playProgress'),
  turnBanner: document.getElementById('turnBanner'),
  turnLabel: document.getElementById('turnLabel'),
  turnPlayerName: document.getElementById('turnPlayerName'),
  clueInputCard: document.getElementById('clueInputCard'),
  clueInput: document.getElementById('clueInput'),
  submitClueBtn: document.getElementById('submitClueBtn'),
  clueList: document.getElementById('clueList'),

  votingTimer: document.getElementById('votingTimer'),
  votingProgress: document.getElementById('votingProgress'),
  votedCountBadge: document.getElementById('votedCountBadge'),
  votingInstruction: document.getElementById('votingInstruction'),
  voteGrid: document.getElementById('voteGrid'),
  confirmVoteBtn: document.getElementById('confirmVoteBtn'),

  resultOutcomePill: document.getElementById('resultOutcomePill'),
  resultTitle: document.getElementById('resultTitle'),
  resultReason: document.getElementById('resultReason'),
  stageImposter: document.getElementById('stageImposter'),
  stageWord: document.getElementById('stageWord'),
  stageVotes: document.getElementById('stageVotes'),
  resultImposterName: document.getElementById('resultImposterName'),
  resultSecretWord: document.getElementById('resultSecretWord'),
  resultWordCategory: document.getElementById('resultWordCategory'),
  resultVoteList: document.getElementById('resultVoteList'),
  playAgainBtn: document.getElementById('playAgainBtn'),
  resultWaitText: document.getElementById('resultWaitText')
};

function showToast(message, isError = false) {
  const div = document.createElement('div');
  div.className = `toast${isError ? ' error' : ''}`;
  div.textContent = message;
  el.toastStack.appendChild(div);
  setTimeout(() => div.remove(), 3500);
}

function setLoading(active, text = 'Loading...') {
  el.loadingText.textContent = text;
  el.loadingOverlay.hidden = !active;
}

function setConnectionStatus(online) {
  el.connBadge.classList.toggle('offline', !online);
  el.connText.textContent = online ? 'Online' : 'Reconnecting...';
}

function showScreen(name) {
  const map = {
    HOME: el.screenHome,
    LOBBY: el.screenLobby,
    REVEAL: el.screenReveal,
    PLAY: el.screenPlay,
    VOTING: el.screenVoting,
    RESULT: el.screenResult
  };
  for (const [key, node] of Object.entries(map)) {
    node.hidden = key !== name;
  }
  el.topbar.hidden = name === 'HOME';
}

async function apiJson(url, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (state.token) {
    headers.Authorization = `Bearer ${state.token}`;
  }
  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

function emitAction(event, payload = {}) {
  if (!state.socket) return;
  state.socket.emit(event, payload, (ack) => {
    if (ack && !ack.ok && ack.error) {
      showToast(ack.error, true);
    }
  });
}

function clearSession() {
  state.token = null;
  state.playerId = null;
  state.room = null;
  state.me = null;
  state.selectedVoteId = null;
  sessionStorage.removeItem(TOKEN_KEY);
  if (state.socket) {
    state.socket.disconnect();
    state.socket = null;
  }
  showScreen('HOME');
}

function connectSocket() {
  if (state.socket) {
    state.socket.disconnect();
  }
  const socket = io({
    auth: { token: state.token }
  });
  state.socket = socket;

  socket.on('connect', () => {
    setConnectionStatus(true);
  });

  socket.on('disconnect', () => {
    setConnectionStatus(false);
  });

  socket.on('connect_error', (err) => {
    setConnectionStatus(false);
    if (err.message === 'Unauthorized session') {
      clearSession();
      showToast('Session expired. Please join again.', true);
    }
  });

  socket.on('state:update', ({ room, me, notice }) => {
    if (notice) showToast(notice, false);
    applyState(room, me);
  });
}

function applyState(room, me) {
  const prevPhase = state.lastPhase;
  state.room = room;
  state.me = me;
  state.playerId = me.playerId;

  if (room.serverTime) {
    state.serverOffsetMs = room.serverTime - Date.now();
  }
  if (room.phaseEndsAt && room.phaseEndsAt !== state.lastPhaseEndsAt) {
    const nowServer = Date.now() + state.serverOffsetMs;
    state.phaseDurationMs = Math.max(1000, room.phaseEndsAt - nowServer);
    state.lastPhaseEndsAt = room.phaseEndsAt;
  }

  if (prevPhase !== room.phase) {
    state.lastPhase = room.phase;
    state.selectedVoteId = null;
    el.revealCard.classList.remove('is-flipped');
    if (room.phase === 'RESULT') {
      triggerStagedResultReveal();
    }
  }

  el.headerRoomCode.textContent = room.code;
  showScreen(room.phase);

  if (room.phase === 'LOBBY') renderLobby(room, me);
  else if (room.phase === 'REVEAL') renderReveal(room, me);
  else if (room.phase === 'PLAY') renderPlay(room, me);
  else if (room.phase === 'VOTING') renderVoting(room, me);
  else if (room.phase === 'RESULT') renderResult(room, me);
}

function renderLobby(room, me) {
  const isHost = room.hostId === me.playerId;
  el.lobbyCode.textContent = room.code;
  el.categorySelect.value = room.category || 'All';
  el.categorySelect.disabled = !isHost;
  el.categoryReadonlyBadge.hidden = isHost;
  el.playerCountBadge.textContent = `${room.players.length}/${room.maxPlayers}`;

  el.lobbyPlayerList.innerHTML = '';
  room.players.forEach((p, idx) => {
    const li = document.createElement('li');
    li.className = `player-item${p.connected ? '' : ' disconnected'}`;
    li.style.animationDelay = `${idx * 40}ms`;

    const left = document.createElement('div');
    left.className = 'player-name-wrap';
    left.textContent = p.name + (p.id === me.playerId ? ' (You)' : '');

    const right = document.createElement('div');
    if (p.isHost) {
      const b = document.createElement('span');
      b.className = 'badge badge-host';
      b.textContent = 'HOST';
      right.appendChild(b);
    } else {
      const b = document.createElement('span');
      b.className = `badge ${p.ready ? 'badge-ready' : 'badge-wait'}`;
      b.textContent = p.ready ? 'READY' : 'WAITING';
      right.appendChild(b);
    }

    li.append(left, right);
    el.lobbyPlayerList.appendChild(li);
  });

  const selfPlayer = room.players.find((p) => p.id === me.playerId);
  if (isHost) {
    el.readyToggleBtn.hidden = true;
    el.startGameBtn.hidden = false;

    const connected = room.players.filter((p) => p.connected);
    const unready = connected.filter((p) => !p.isHost && !p.ready);
    const canStart = connected.length >= room.minPlayers && unready.length === 0;
    el.startGameBtn.disabled = !canStart;

    if (connected.length < room.minPlayers) {
      el.lobbyHelperText.textContent = `Need ${room.minPlayers - connected.length} more player(s) to start.`;
    } else if (unready.length > 0) {
      el.lobbyHelperText.textContent = `Waiting for ${unready.length} player(s) to ready up.`;
    } else {
      el.lobbyHelperText.textContent = 'Everyone is ready!';
    }
  } else {
    el.readyToggleBtn.hidden = false;
    el.startGameBtn.hidden = true;
    const isReady = Boolean(selfPlayer?.ready);
    el.readyToggleBtn.textContent = isReady ? 'Cancel Ready' : "I'm Ready";
    el.readyToggleBtn.className = `btn btn-block ${isReady ? 'btn-secondary' : 'btn-primary'}`;
    el.lobbyHelperText.textContent = 'Waiting for host to start the round.';
  }
}

function renderReveal(room, me) {
  const isHost = room.hostId === me.playerId;
  el.skipRevealBtn.hidden = !isHost;

  if (me.role === 'IMPOSTER') {
    el.revealRoleTag.textContent = 'IMPOSTER';
    el.revealWordDisplay.textContent = 'BLUFF!';
    el.revealSubDisplay.textContent = 'You do not know the secret word. Blend in!';
  } else {
    el.revealRoleTag.textContent = 'CREWMATE';
    el.revealWordDisplay.textContent = me.word || '---';
    el.revealSubDisplay.textContent = me.wordCategory ? `Category: ${me.wordCategory}` : 'Give a subtle clue!';
  }
}

function renderPlay(room, me) {
  const play = room.play || { clues: [] };
  const currentPlayer = room.players.find((p) => p.id === play.currentTurnPlayerId);
  const isMyTurn = play.currentTurnPlayerId === me.playerId;

  el.turnBanner.classList.toggle('is-mine', isMyTurn);
  el.turnLabel.textContent = isMyTurn ? 'YOUR TURN!' : 'CURRENT TURN';
  el.turnPlayerName.textContent = currentPlayer ? currentPlayer.name : '---';
  el.clueInputCard.hidden = !isMyTurn;

  el.clueList.innerHTML = '';
  if (!play.clues.length) {
    const empty = document.createElement('li');
    empty.className = 'muted-hint';
    empty.textContent = 'No clues yet.';
    el.clueList.appendChild(empty);
  } else {
    for (const c of play.clues) {
      const li = document.createElement('li');
      li.className = 'clue-item';
      const author = document.createElement('span');
      author.className = 'clue-author';
      author.textContent = c.playerName;
      const text = document.createElement('span');
      text.textContent = c.text;
      li.append(author, text);
      el.clueList.appendChild(li);
    }
  }
}

function renderVoting(room, me) {
  const voting = room.voting || { votedCount: 0, totalVoters: 0 };
  el.votedCountBadge.textContent = `${voting.votedCount} / ${voting.totalVoters}`;

  if (me.hasVoted) {
    const target = room.players.find((p) => p.id === me.myVoteTargetId);
    el.votingInstruction.textContent = `Vote locked in for ${target ? target.name : 'player'}. Waiting for others...`;
    el.confirmVoteBtn.disabled = true;
    el.confirmVoteBtn.textContent = 'Vote Submitted';
  } else {
    el.votingInstruction.textContent = 'Tap a player you suspect, then confirm your vote.';
    const picked = room.players.find((p) => p.id === state.selectedVoteId);
    el.confirmVoteBtn.disabled = !picked;
    el.confirmVoteBtn.textContent = picked ? `Confirm Vote for ${picked.name}` : 'Select a Player to Vote';
  }

  el.voteGrid.innerHTML = '';
  for (const p of room.players) {
    if (p.id === me.playerId) continue;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'vote-card';
    const activeTarget = me.hasVoted ? me.myVoteTargetId : state.selectedVoteId;
    if (activeTarget === p.id) btn.classList.add('selected');
    btn.disabled = me.hasVoted;
    btn.textContent = p.name;
    btn.addEventListener('click', () => {
      if (me.hasVoted) return;
      state.selectedVoteId = p.id;
      renderVoting(room, me);
    });
    el.voteGrid.appendChild(btn);
  }
}

function triggerStagedResultReveal() {
  for (const t of state.resultTimers) clearTimeout(t);
  state.resultTimers = [];

  const stages = [el.stageVotes, el.stageImposter, el.stageWord];
  stages.forEach((s) => s.classList.remove('visible'));

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const delays = reduced ? [0, 0, 0] : [180, 700, 1250];
  stages.forEach((s, idx) => {
    const id = setTimeout(() => s.classList.add('visible'), delays[idx]);
    state.resultTimers.push(id);
  });
}

function renderResult(room, me) {
  const res = room.result;
  if (!res) return;

  const isCrewWin = res.outcome === 'CREWMATES_WIN';
  el.resultOutcomePill.textContent = isCrewWin ? 'CREWMATES WIN' : 'IMPOSTER WINS';
  el.resultTitle.textContent = isCrewWin ? 'Imposter Caught!' : 'Imposter Escaped!';
  el.resultReason.textContent = res.reason;
  el.resultImposterName.textContent = res.imposterName;
  el.resultSecretWord.textContent = res.secretWord;
  el.resultWordCategory.textContent = res.wordCategory ? `Category: ${res.wordCategory}` : '';

  el.resultVoteList.innerHTML = '';
  for (const v of res.voteCounts) {
    const li = document.createElement('li');
    li.className = 'tally-item';
    const nameSpan = document.createElement('span');
    nameSpan.textContent = v.playerName + (v.playerId === res.imposterId ? ' (Imposter)' : '');
    const countSpan = document.createElement('span');
    countSpan.className = 'count-pill';
    countSpan.textContent = `${v.count} vote${v.count === 1 ? '' : 's'}`;
    li.append(nameSpan, countSpan);
    el.resultVoteList.appendChild(li);
  }

  const isHost = room.hostId === me.playerId;
  el.playAgainBtn.hidden = !isHost;
  el.resultWaitText.hidden = isHost;
}

// Synced timer loop
setInterval(() => {
  const room = state.room;
  if (!room || !room.phaseEndsAt) return;
  const nowServer = Date.now() + state.serverOffsetMs;
  const remainingMs = Math.max(0, room.phaseEndsAt - nowServer);
  const secs = Math.ceil(remainingMs / 1000);
  const pct = Math.max(0, Math.min(100, (remainingMs / state.phaseDurationMs) * 100));

  if (room.phase === 'REVEAL') {
    el.revealTimer.textContent = `${secs}s`;
    el.revealProgress.style.width = `${pct}%`;
  } else if (room.phase === 'PLAY') {
    el.playTimer.textContent = `${secs}s`;
    el.playProgress.style.width = `${pct}%`;
  } else if (room.phase === 'VOTING') {
    el.votingTimer.textContent = `${secs}s`;
    el.votingProgress.style.width = `${pct}%`;
  }
}, 150);

// Tap-and-hold role reveal card
function setCardFlipped(flipped) {
  el.revealCard.classList.toggle('is-flipped', flipped);
}
el.revealCard.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  setCardFlipped(true);
});
['pointerup', 'pointercancel', 'pointerleave'].forEach((evt) => {
  el.revealCard.addEventListener(evt, () => setCardFlipped(false));
});

// UI Event listeners
el.createRoomBtn.addEventListener('click', async () => {
  const playerName = el.playerNameInput.value;
  setLoading(true, 'Creating room...');
  try {
    const data = await apiJson('/api/rooms', {
      method: 'POST',
      body: JSON.stringify({ playerName })
    });
    state.token = data.token;
    sessionStorage.setItem(TOKEN_KEY, data.token);
    applyState(data.room, data.me);
    connectSocket();
  } catch (err) {
    showToast(err.message, true);
  } finally {
    setLoading(false);
  }
});

el.joinRoomBtn.addEventListener('click', async () => {
  const playerName = el.playerNameInput.value;
  const code = el.roomCodeInput.value.trim().toUpperCase();
  setLoading(true, 'Joining room...');
  try {
    const data = await apiJson(`/api/rooms/${encodeURIComponent(code)}/join`, {
      method: 'POST',
      body: JSON.stringify({ playerName })
    });
    state.token = data.token;
    sessionStorage.setItem(TOKEN_KEY, data.token);
    applyState(data.room, data.me);
    connectSocket();
  } catch (err) {
    showToast(err.message, true);
  } finally {
    setLoading(false);
  }
});

el.copyCodeBtn.addEventListener('click', async () => {
  if (!state.room) return;
  try {
    await navigator.clipboard.writeText(state.room.code);
    el.copyCodeBtn.textContent = 'Copied!';
    setTimeout(() => { el.copyCodeBtn.textContent = 'Copy Code'; }, 1500);
  } catch {
    showToast(`Room code: ${state.room.code}`, false);
  }
});

el.categorySelect.addEventListener('change', () => {
  emitAction('lobby:category', { category: el.categorySelect.value });
});

el.readyToggleBtn.addEventListener('click', () => {
  if (!state.room || !state.me) return;
  const selfPlayer = state.room.players.find((p) => p.id === state.me.playerId);
  emitAction('lobby:ready', { ready: !selfPlayer?.ready });
});

el.startGameBtn.addEventListener('click', () => emitAction('game:start'));
el.skipRevealBtn.addEventListener('click', () => emitAction('reveal:skip'));

el.submitClueBtn.addEventListener('click', () => {
  const clue = el.clueInput.value;
  el.clueInput.value = '';
  emitAction('play:clue', { clue });
});

el.confirmVoteBtn.addEventListener('click', () => {
  if (!state.selectedVoteId) return;
  emitAction('voting:cast', { targetId: state.selectedVoteId });
});

el.playAgainBtn.addEventListener('click', () => emitAction('result:playAgain'));

el.leaveBtn.addEventListener('click', () => {
  emitAction('room:leave');
  clearSession();
});

async function bootstrap() {
  try {
    const catData = await apiJson('/api/categories');
    for (const c of catData.categories || []) {
      const opt = document.createElement('option');
      opt.value = c.name;
      opt.textContent = `${c.name} (${c.count})`;
      el.categorySelect.appendChild(opt);
    }
  } catch {
    // Non-fatal on home screen
  }

  if (state.token) {
    setLoading(true, 'Reconnecting to room...');
    try {
      const data = await apiJson('/api/rooms/me');
      applyState(data.room, data.me);
      connectSocket();
    } catch {
      clearSession();
    } finally {
      setLoading(false);
    }
  } else {
    showScreen('HOME');
  }
}

function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;

  let refreshing = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (refreshing) return;
    refreshing = true;
    window.location.reload();
  });

  const promptUpdate = (worker) => {
    if (!worker) return;
    el.updateBanner.hidden = false;
    el.updateAppBtn.onclick = () => {
      el.updateAppBtn.disabled = true;
      el.updateAppBtn.textContent = 'Updating...';
      worker.postMessage({ type: 'SKIP_WAITING' });
    };
  };

  navigator.serviceWorker.register('/sw.js').then((reg) => {
    if (reg.waiting) {
      promptUpdate(reg.waiting);
    }
    reg.addEventListener('updatefound', () => {
      const newWorker = reg.installing;
      if (!newWorker) return;
      newWorker.addEventListener('statechange', () => {
        if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
          promptUpdate(newWorker);
        }
      });
    });
  }).catch(() => {});
}

registerServiceWorker();
bootstrap();
