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
  resultTimers: [],
  quick: {
    players: [],
    round: null,
    peekIndex: 0
  }
};

const el = {
  splashOverlay: document.getElementById('splashOverlay'),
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
  screenQuickPeek: document.getElementById('screenQuickPeek'),
  screenQuickDiscuss: document.getElementById('screenQuickDiscuss'),
  screenLobby: document.getElementById('screenLobby'),
  screenReveal: document.getElementById('screenReveal'),
  screenPlay: document.getElementById('screenPlay'),
  screenVoting: document.getElementById('screenVoting'),
  screenResult: document.getElementById('screenResult'),

  tabQuickPlay: document.getElementById('tabQuickPlay'),
  tabOnlineRoom: document.getElementById('tabOnlineRoom'),
  panelQuickPlay: document.getElementById('panelQuickPlay'),
  panelOnlineRoom: document.getElementById('panelOnlineRoom'),

  quickNameInput: document.getElementById('quickNameInput'),
  quickAddBtn: document.getElementById('quickAddBtn'),
  quickPlayerList: document.getElementById('quickPlayerList'),
  quickCountBadge: document.getElementById('quickCountBadge'),
  quickEmptyHint: document.getElementById('quickEmptyHint'),
  quickCategorySelect: document.getElementById('quickCategorySelect'),
  quickStartBtn: document.getElementById('quickStartBtn'),

  quickPeekProgressText: document.getElementById('quickPeekProgressText'),
  quickPeekPlayerName: document.getElementById('quickPeekPlayerName'),
  quickFlipCard: document.getElementById('quickFlipCard'),
  quickRoleTag: document.getElementById('quickRoleTag'),
  quickWordDisplay: document.getElementById('quickWordDisplay'),
  quickSubDisplay: document.getElementById('quickSubDisplay'),
  quickNextPlayerBtn: document.getElementById('quickNextPlayerBtn'),
  quickCancelBtn: document.getElementById('quickCancelBtn'),

  quickDiscussCategory: document.getElementById('quickDiscussCategory'),
  quickRevealBox: document.getElementById('quickRevealBox'),
  quickResultImposter: document.getElementById('quickResultImposter'),
  quickResultWord: document.getElementById('quickResultWord'),
  quickRevealAnswerBtn: document.getElementById('quickRevealAnswerBtn'),
  quickPlayAgainBtn: document.getElementById('quickPlayAgainBtn'),
  quickEditPlayersBtn: document.getElementById('quickEditPlayersBtn'),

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
    QUICK_PEEK: el.screenQuickPeek,
    QUICK_DISCUSS: el.screenQuickDiscuss,
    LOBBY: el.screenLobby,
    REVEAL: el.screenReveal,
    PLAY: el.screenPlay,
    VOTING: el.screenVoting,
    RESULT: el.screenResult
  };
  for (const [key, node] of Object.entries(map)) {
    node.hidden = key !== name;
  }
  const isOnlineScreen = ['LOBBY', 'REVEAL', 'PLAY', 'VOTING', 'RESULT'].includes(name);
  el.topbar.hidden = !isOnlineScreen;
}

function dismissSplash(immediate = false) {
  if (!el.splashOverlay || el.splashOverlay.hidden) return;
  if (immediate) {
    el.splashOverlay.hidden = true;
    return;
  }
  el.splashOverlay.classList.add('is-leaving');
  setTimeout(() => {
    el.splashOverlay.hidden = true;
  }, 360);
}

el.splashOverlay.addEventListener('click', () => dismissSplash(false));

function setHomeMode(mode) {
  const isQuick = mode === 'quick';
  el.tabQuickPlay.classList.toggle('active', isQuick);
  el.tabOnlineRoom.classList.toggle('active', !isQuick);
  el.tabQuickPlay.setAttribute('aria-selected', String(isQuick));
  el.tabOnlineRoom.setAttribute('aria-selected', String(!isQuick));
  el.panelQuickPlay.hidden = !isQuick;
  el.panelOnlineRoom.hidden = isQuick;
}

el.tabQuickPlay.addEventListener('click', () => setHomeMode('quick'));
el.tabOnlineRoom.addEventListener('click', () => setHomeMode('online'));

// --- Pass & Play (Quick Local Game) ---
function renderQuickPlayers() {
  const list = state.quick.players;
  el.quickCountBadge.textContent = `${list.length} / 12`;
  el.quickEmptyHint.hidden = list.length >= 3;
  el.quickStartBtn.disabled = list.length < 3;
  el.quickStartBtn.textContent = list.length < 3
    ? `Start Game (Need ${3 - list.length} More)`
    : `Start Game (${list.length} Players)`;

  el.quickPlayerList.innerHTML = '';
  list.forEach((name, idx) => {
    const li = document.createElement('li');
    li.className = 'player-chip';
    const span = document.createElement('span');
    span.textContent = name;
    const rm = document.createElement('button');
    rm.type = 'button';
    rm.className = 'chip-remove';
    rm.textContent = '×';
    rm.setAttribute('aria-label', `Remove ${name}`);
    rm.addEventListener('click', () => {
      state.quick.players.splice(idx, 1);
      renderQuickPlayers();
    });
    li.append(span, rm);
    el.quickPlayerList.appendChild(li);
  });
}

function addQuickPlayer() {
  const raw = el.quickNameInput.value.trim().replace(/\s+/g, ' ').slice(0, 20);
  if (!raw) {
    showToast('Enter a player name first.', true);
    return;
  }
  if (state.quick.players.length >= 12) {
    showToast('Maximum 12 players.', true);
    return;
  }
  if (state.quick.players.some((p) => p.toLowerCase() === raw.toLowerCase())) {
    showToast(`"${raw}" is already in the list.`, true);
    return;
  }
  state.quick.players.push(raw);
  el.quickNameInput.value = '';
  el.quickNameInput.focus();
  renderQuickPlayers();
}

el.quickAddBtn.addEventListener('click', addQuickPlayer);
el.quickNameInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    addQuickPlayer();
  }
});

async function startQuickGame() {
  setLoading(true, 'Picking word from C BST...');
  try {
    const data = await apiJson('/api/quick-game', {
      method: 'POST',
      body: JSON.stringify({
        playerNames: state.quick.players,
        category: el.quickCategorySelect.value
      })
    });
    state.quick.round = data;
    state.quick.peekIndex = 0;
    renderQuickPeek();
    showScreen('QUICK_PEEK');
  } catch (err) {
    showToast(err.message, true);
  } finally {
    setLoading(false);
  }
}

function renderQuickPeek() {
  const round = state.quick.round;
  const idx = state.quick.peekIndex;
  const player = round.players[idx];
  el.quickFlipCard.classList.remove('is-flipped');
  el.quickPeekProgressText.textContent = `${idx + 1} / ${round.players.length}`;
  el.quickPeekPlayerName.textContent = player.name;

  if (player.isImposter) {
    el.quickRoleTag.textContent = 'IMPOSTER';
    el.quickWordDisplay.textContent = 'BLUFF!';
    el.quickSubDisplay.textContent = 'You do not know the secret word. Blend in!';
  } else {
    el.quickRoleTag.textContent = 'CREWMATE';
    el.quickWordDisplay.textContent = round.word;
    el.quickSubDisplay.textContent = `Category: ${round.category}`;
  }

  el.quickNextPlayerBtn.textContent = idx + 1 < round.players.length
    ? 'I Peeked — Next Player'
    : 'Everyone Peeked — Start Discussion';
}

el.quickStartBtn.addEventListener('click', startQuickGame);
el.quickNextPlayerBtn.addEventListener('click', () => {
  const round = state.quick.round;
  if (!round) return;
  if (state.quick.peekIndex + 1 < round.players.length) {
    state.quick.peekIndex++;
    renderQuickPeek();
  } else {
    el.quickDiscussCategory.textContent = round.category;
    el.quickRevealBox.hidden = true;
    el.quickRevealBox.classList.remove('visible');
    el.quickRevealAnswerBtn.hidden = false;
    el.quickPlayAgainBtn.hidden = true;
    showScreen('QUICK_DISCUSS');
  }
});

el.quickCancelBtn.addEventListener('click', () => showScreen('HOME'));
el.quickEditPlayersBtn.addEventListener('click', () => showScreen('HOME'));

el.quickRevealAnswerBtn.addEventListener('click', () => {
  const round = state.quick.round;
  if (!round) return;
  const imposter = round.players.find((p) => p.isImposter);
  el.quickResultImposter.textContent = imposter ? imposter.name : '---';
  el.quickResultWord.textContent = round.word;
  el.quickRevealBox.hidden = false;
  requestAnimationFrame(() => el.quickRevealBox.classList.add('visible'));
  el.quickRevealAnswerBtn.hidden = true;
  el.quickPlayAgainBtn.hidden = false;
});

el.quickPlayAgainBtn.addEventListener('click', startQuickGame);

// Tap-and-hold flip for Pass & Play
el.quickFlipCard.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  el.quickFlipCard.classList.add('is-flipped');
});
['pointerup', 'pointercancel', 'pointerleave'].forEach((evt) => {
  el.quickFlipCard.addEventListener(evt, () => el.quickFlipCard.classList.remove('is-flipped'));
});

// --- API & Socket Helpers ---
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

  socket.on('connect', () => setConnectionStatus(true));
  socket.on('disconnect', () => setConnectionStatus(false));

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

el.revealCard.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  el.revealCard.classList.add('is-flipped');
});
['pointerup', 'pointercancel', 'pointerleave'].forEach((evt) => {
  el.revealCard.addEventListener(evt, () => el.revealCard.classList.remove('is-flipped'));
});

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
  const code = el.roomCodeInput.value.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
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
  renderQuickPlayers();

  try {
    const catData = await apiJson('/api/categories');
    for (const c of catData.categories || []) {
      const label = `${c.name} (${c.count})`;
      const opt1 = document.createElement('option');
      opt1.value = c.name;
      opt1.textContent = label;
      el.categorySelect.appendChild(opt1);

      const opt2 = document.createElement('option');
      opt2.value = c.name;
      opt2.textContent = label;
      el.quickCategorySelect.appendChild(opt2);
    }
  } catch {
    // Non-fatal on home screen
  }

  if (state.token) {
    dismissSplash(true);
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
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setTimeout(() => dismissSplash(reduced), reduced ? 0 : 1050);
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
