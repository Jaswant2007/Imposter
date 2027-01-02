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
    peekIndex: 0,
    turnIndex: 0,
    recentWordKeys: [],
    lastImposterNames: [],
    settings: {
      imposterCount: 1,
      imposterGetsHint: true,
      imposterGetsCategory: true,
      imposterSeesTeammates: true
    }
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
  confettiLayer: document.getElementById('confettiLayer'),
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
  quickImposterMaxHint: document.getElementById('quickImposterMaxHint'),
  quickImpMinus: document.getElementById('quickImpMinus'),
  quickImpPlus: document.getElementById('quickImpPlus'),
  quickImpCount: document.getElementById('quickImpCount'),
  quickSettingHint: document.getElementById('quickSettingHint'),
  quickSettingCat: document.getElementById('quickSettingCat'),
  quickSettingTeam: document.getElementById('quickSettingTeam'),

  quickPeekProgressText: document.getElementById('quickPeekProgressText'),
  quickPeekPlayerName: document.getElementById('quickPeekPlayerName'),
  quickFlipCard: document.getElementById('quickFlipCard'),
  quickFlipBack: document.getElementById('quickFlipBack'),
  quickRoleTag: document.getElementById('quickRoleTag'),
  quickWordDisplay: document.getElementById('quickWordDisplay'),
  quickHintLine: document.getElementById('quickHintLine'),
  quickCatLine: document.getElementById('quickCatLine'),
  quickTeammateLine: document.getElementById('quickTeammateLine'),
  quickSubDisplay: document.getElementById('quickSubDisplay'),
  quickNextPlayerBtn: document.getElementById('quickNextPlayerBtn'),
  quickCancelBtn: document.getElementById('quickCancelBtn'),

  quickDiscussCategory: document.getElementById('quickDiscussCategory'),
  quickTurnStatusLabel: document.getElementById('quickTurnStatusLabel'),
  quickTurnActiveName: document.getElementById('quickTurnActiveName'),
  quickTurnCircle: document.getElementById('quickTurnCircle'),
  quickShuffleOrderBtn: document.getElementById('quickShuffleOrderBtn'),
  quickNextSpeakerBtn: document.getElementById('quickNextSpeakerBtn'),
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
  lobbySettingsReadonly: document.getElementById('lobbySettingsReadonly'),
  lobbyImposterMaxHint: document.getElementById('lobbyImposterMaxHint'),
  lobbyImpMinus: document.getElementById('lobbyImpMinus'),
  lobbyImpPlus: document.getElementById('lobbyImpPlus'),
  lobbyImpCount: document.getElementById('lobbyImpCount'),
  lobbySettingHint: document.getElementById('lobbySettingHint'),
  lobbySettingCat: document.getElementById('lobbySettingCat'),
  lobbySettingTeam: document.getElementById('lobbySettingTeam'),

  revealTimer: document.getElementById('revealTimer'),
  revealProgress: document.getElementById('revealProgress'),
  revealCard: document.getElementById('revealCard'),
  revealFlipBack: document.getElementById('revealFlipBack'),
  revealRoleTag: document.getElementById('revealRoleTag'),
  revealWordDisplay: document.getElementById('revealWordDisplay'),
  revealHintLine: document.getElementById('revealHintLine'),
  revealCatLine: document.getElementById('revealCatLine'),
  revealTeammateLine: document.getElementById('revealTeammateLine'),
  revealSubDisplay: document.getElementById('revealSubDisplay'),
  skipRevealBtn: document.getElementById('skipRevealBtn'),

  playTimer: document.getElementById('playTimer'),
  playProgress: document.getElementById('playProgress'),
  turnBanner: document.getElementById('turnBanner'),
  turnLabel: document.getElementById('turnLabel'),
  turnPlayerName: document.getElementById('turnPlayerName'),
  onlineTurnCircle: document.getElementById('onlineTurnCircle'),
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

function maxImpostersFor(count) {
  return Math.max(1, Math.min(3, Math.floor((Math.max(3, count) - 1) / 2)));
}

function launchConfetti() {
  if (!el.confettiLayer) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const colors = ['#6c63ff', '#2ec4b6', '#ff4d6d', '#ffb703', '#f4f6ff'];
  for (let i = 0; i < 28; i++) {
    const piece = document.createElement('div');
    piece.className = 'confetti-piece';
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.background = colors[i % colors.length];
    piece.style.setProperty('--dur', `${1.1 + Math.random() * 0.9}s`);
    piece.style.animationDelay = `${Math.random() * 0.25}s`;
    el.confettiLayer.appendChild(piece);
    setTimeout(() => piece.remove(), 2200);
  }
}

function renderTurnCircle(svgEl, orderedPlayers, activeIndex, onNodeClick = null) {
  if (!svgEl || !orderedPlayers.length) return;
  const cx = 160;
  const cy = 160;
  const radius = 104;
  const n = orderedPlayers.length;

  const ns = 'http://www.w3.org/2000/svg';
  svgEl.innerHTML = '';

  const defs = document.createElementNS(ns, 'defs');
  const marker = document.createElementNS(ns, 'marker');
  marker.setAttribute('id', `${svgEl.id}-arrow`);
  marker.setAttribute('viewBox', '0 0 10 10');
  marker.setAttribute('refX', '7');
  marker.setAttribute('refY', '5');
  marker.setAttribute('markerWidth', '5');
  marker.setAttribute('markerHeight', '5');
  marker.setAttribute('orient', 'auto-start-reverse');
  const arrowPath = document.createElementNS(ns, 'path');
  arrowPath.setAttribute('d', 'M 0 1 L 8 5 L 0 9 z');
  arrowPath.setAttribute('fill', 'rgba(154, 164, 199, 0.7)');
  marker.appendChild(arrowPath);
  defs.appendChild(marker);
  svgEl.appendChild(defs);

  // Outer guide ring
  const ring = document.createElementNS(ns, 'circle');
  ring.setAttribute('cx', cx);
  ring.setAttribute('cy', cy);
  ring.setAttribute('r', radius);
  ring.setAttribute('fill', 'none');
  ring.setAttribute('stroke', 'rgba(255,255,255,0.08)');
  ring.setAttribute('stroke-width', '2');
  ring.setAttribute('stroke-dasharray', '5 5');
  svgEl.appendChild(ring);

  const coords = orderedPlayers.map((p, i) => {
    const angle = (-Math.PI / 2) + (i * 2 * Math.PI) / n;
    return {
      ...p,
      x: cx + radius * Math.cos(angle),
      y: cy + radius * Math.sin(angle)
    };
  });

  // Directional connectors from Start -> Pass -> Finish
  for (let i = 0; i < n - 1; i++) {
    const a = coords[i];
    const b = coords[i + 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dist = Math.hypot(dx, dy) || 1;
    const pad = 26;
    const x1 = a.x + (dx / dist) * pad;
    const y1 = a.y + (dy / dist) * pad;
    const x2 = b.x - (dx / dist) * pad;
    const y2 = b.y - (dy / dist) * pad;

    const line = document.createElementNS(ns, 'line');
    line.setAttribute('x1', x1);
    line.setAttribute('y1', y1);
    line.setAttribute('x2', x2);
    line.setAttribute('y2', y2);
    line.setAttribute('stroke', i < activeIndex ? '#2ec4b6' : 'rgba(154,164,199,0.5)');
    line.setAttribute('stroke-width', '2.5');
    line.setAttribute('marker-end', `url(#${svgEl.id}-arrow)`);
    svgEl.appendChild(line);
  }

  // Center label
  const centerTop = document.createElementNS(ns, 'text');
  centerTop.setAttribute('x', cx);
  centerTop.setAttribute('y', cy - 4);
  centerTop.setAttribute('text-anchor', 'middle');
  centerTop.setAttribute('fill', '#9aa4c7');
  centerTop.setAttribute('font-size', '11');
  centerTop.setAttribute('font-weight', '700');
  centerTop.textContent = activeIndex >= n ? 'ALL DONE' : `TURN ${Math.min(activeIndex + 1, n)} OF ${n}`;
  svgEl.appendChild(centerTop);

  const centerSub = document.createElementNS(ns, 'text');
  centerSub.setAttribute('x', cx);
  centerSub.setAttribute('y', cy + 14);
  centerSub.setAttribute('text-anchor', 'middle');
  centerSub.setAttribute('fill', '#f4f6ff');
  centerSub.setAttribute('font-size', '13');
  centerSub.setAttribute('font-weight', '800');
  centerSub.textContent = activeIndex >= n ? 'Ready to Vote' : orderedPlayers[activeIndex]?.name || '';
  svgEl.appendChild(centerSub);

  // Player nodes
  coords.forEach((p, idx) => {
    const isDone = idx < activeIndex;
    const isActive = idx === activeIndex;
    const g = document.createElementNS(ns, 'g');
    if (onNodeClick) {
      g.setAttribute('class', 'circle-node-clickable');
      g.addEventListener('click', () => onNodeClick(idx));
    }

    if (isActive) {
      const pulse = document.createElementNS(ns, 'circle');
      pulse.setAttribute('cx', p.x);
      pulse.setAttribute('cy', p.y);
      pulse.setAttribute('r', '26');
      pulse.setAttribute('fill', 'none');
      pulse.setAttribute('stroke', '#2ec4b6');
      pulse.setAttribute('class', 'circle-node-active');
      g.appendChild(pulse);
    }

    const circle = document.createElementNS(ns, 'circle');
    circle.setAttribute('cx', p.x);
    circle.setAttribute('cy', p.y);
    circle.setAttribute('r', '21');
    circle.setAttribute('fill', isActive ? '#2ec4b6' : (isDone ? '#1f4e52' : '#1f2648'));
    circle.setAttribute('stroke', isActive ? '#ffffff' : (isDone ? '#2ec4b6' : '#6c63ff'));
    circle.setAttribute('stroke-width', '2');
    g.appendChild(circle);

    const num = document.createElementNS(ns, 'text');
    num.setAttribute('x', p.x);
    num.setAttribute('y', p.y + 4);
    num.setAttribute('text-anchor', 'middle');
    num.setAttribute('fill', isActive ? '#0b0e1d' : '#f4f6ff');
    num.setAttribute('font-size', '12');
    num.setAttribute('font-weight', '800');
    num.textContent = isDone ? '✓' : String(idx + 1);
    g.appendChild(num);

    const label = document.createElementNS(ns, 'text');
    label.setAttribute('x', p.x);
    label.setAttribute('y', p.y + 34);
    label.setAttribute('text-anchor', 'middle');
    label.setAttribute('fill', isActive ? '#2ec4b6' : '#f4f6ff');
    label.setAttribute('font-size', '11');
    label.setAttribute('font-weight', '700');
    const shortName = p.name.length > 9 ? `${p.name.slice(0, 8)}…` : p.name;
    label.textContent = idx === 0 ? `▶ ${shortName}` : (idx === n - 1 ? `${shortName} 🏁` : shortName);
    g.appendChild(label);

    svgEl.appendChild(g);
  });
}

function updateQuickSettingsUI() {
  const maxImp = maxImpostersFor(state.quick.players.length);
  if (state.quick.settings.imposterCount > maxImp) {
    state.quick.settings.imposterCount = maxImp;
  }
  const c = state.quick.settings.imposterCount;
  el.quickImpCount.textContent = String(c);
  el.quickImposterMaxHint.textContent = `${c} imposter${c > 1 ? 's' : ''} (max ${maxImp} for ${Math.max(3, state.quick.players.length)} players)`;
  el.quickImpMinus.disabled = c <= 1;
  el.quickImpPlus.disabled = c >= maxImp;
  el.quickSettingHint.checked = state.quick.settings.imposterGetsHint;
  el.quickSettingCat.checked = state.quick.settings.imposterGetsCategory;
  el.quickSettingTeam.checked = state.quick.settings.imposterSeesTeammates;
}

el.quickImpMinus.addEventListener('click', () => {
  if (state.quick.settings.imposterCount > 1) {
    state.quick.settings.imposterCount--;
    updateQuickSettingsUI();
  }
});
el.quickImpPlus.addEventListener('click', () => {
  const maxImp = maxImpostersFor(state.quick.players.length);
  if (state.quick.settings.imposterCount < maxImp) {
    state.quick.settings.imposterCount++;
    updateQuickSettingsUI();
  }
});
el.quickSettingHint.addEventListener('change', () => {
  state.quick.settings.imposterGetsHint = el.quickSettingHint.checked;
});
el.quickSettingCat.addEventListener('change', () => {
  state.quick.settings.imposterGetsCategory = el.quickSettingCat.checked;
});
el.quickSettingTeam.addEventListener('change', () => {
  state.quick.settings.imposterSeesTeammates = el.quickSettingTeam.checked;
});

// --- Pass & Play (Quick Local Game) ---
function renderQuickPlayers() {
  const list = state.quick.players;
  el.quickCountBadge.textContent = `${list.length} / 12`;
  el.quickEmptyHint.hidden = list.length >= 3;
  el.quickStartBtn.disabled = list.length < 3;
  el.quickStartBtn.textContent = list.length < 3
    ? `Start Game (Need ${3 - list.length} More)`
    : `Start Game (${list.length} Players)`;
  updateQuickSettingsUI();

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
        category: el.quickCategorySelect.value,
        imposterCount: state.quick.settings.imposterCount,
        imposterGetsHint: state.quick.settings.imposterGetsHint,
        imposterGetsCategory: state.quick.settings.imposterGetsCategory,
        imposterSeesTeammates: state.quick.settings.imposterSeesTeammates,
        recentWordKeys: state.quick.recentWordKeys,
        lastImposterNames: state.quick.lastImposterNames
      })
    });
    if (data.wordKey) {
      state.quick.recentWordKeys.push(data.wordKey);
      if (state.quick.recentWordKeys.length > 40) state.quick.recentWordKeys.shift();
    }
    state.quick.lastImposterNames = data.imposterNames || [];
    state.quick.round = data;
    state.quick.peekIndex = 0;
    state.quick.turnIndex = 0;
    renderQuickPeek();
    showScreen('QUICK_PEEK');
  } catch (err) {
    showToast(err.message, true);
  } finally {
    setLoading(false);
  }
}

function populateRoleCard({
  backEl, roleTagEl, wordEl, hintEl, catEl, teammateEl, subEl,
  isImposter, word, hint, category, teammates
}) {
  backEl.classList.toggle('is-imposter', isImposter);
  hintEl.hidden = true;
  catEl.hidden = true;
  teammateEl.hidden = true;
  subEl.hidden = true;

  if (isImposter) {
    roleTagEl.textContent = 'IMPOSTER';
    wordEl.textContent = 'You are Imposter!';
    if (hint) {
      hintEl.innerHTML = '';
      const b = document.createElement('strong');
      b.textContent = 'Hint: ';
      hintEl.append(b, document.createTextNode(hint));
      hintEl.hidden = false;
    }
    if (category) {
      catEl.innerHTML = '';
      const b = document.createElement('strong');
      b.textContent = 'Category: ';
      catEl.append(b, document.createTextNode(category));
      catEl.hidden = false;
    }
    if (teammates && teammates.length) {
      teammateEl.textContent = `Teammate(s): ${teammates.join(', ')}`;
      teammateEl.hidden = false;
    }
    if (!hint && !category && (!teammates || !teammates.length)) {
      subEl.textContent = 'Blend in and guess the word!';
      subEl.hidden = false;
    }
  } else {
    roleTagEl.textContent = 'CREWMATE';
    wordEl.textContent = word || '---';
    if (category) {
      catEl.innerHTML = '';
      const b = document.createElement('strong');
      b.textContent = 'Category: ';
      catEl.append(b, document.createTextNode(category));
      catEl.hidden = false;
    } else {
      subEl.textContent = 'Give a subtle clue!';
      subEl.hidden = false;
    }
  }
}

function renderQuickPeek() {
  const round = state.quick.round;
  const idx = state.quick.peekIndex;
  const player = round.players[idx];
  el.quickFlipCard.classList.remove('is-flipped');
  el.quickPeekProgressText.textContent = `${idx + 1} / ${round.players.length}`;
  el.quickPeekPlayerName.textContent = player.name;

  const mates = player.isImposter && round.imposterSeesTeammates
    ? round.players.filter((p) => p.isImposter && p.id !== player.id).map((p) => p.name)
    : [];

  populateRoleCard({
    backEl: el.quickFlipBack,
    roleTagEl: el.quickRoleTag,
    wordEl: el.quickWordDisplay,
    hintEl: el.quickHintLine,
    catEl: el.quickCatLine,
    teammateEl: el.quickTeammateLine,
    subEl: el.quickSubDisplay,
    isImposter: player.isImposter,
    word: round.word,
    hint: round.hint,
    category: player.isImposter ? (round.imposterGetsCategory ? round.category : null) : round.category,
    teammates: mates
  });

  el.quickNextPlayerBtn.textContent = idx + 1 < round.players.length
    ? 'I Peeked — Next Player'
    : 'Everyone Peeked — Show Turn Circle';
}

function renderQuickDiscussCircle() {
  const round = state.quick.round;
  if (!round) return;
  const ordered = round.turnOrder.map((id) => round.players.find((p) => p.id === id)).filter(Boolean);
  const idx = state.quick.turnIndex;
  const done = idx >= ordered.length;
  el.quickTurnStatusLabel.textContent = done
    ? 'CIRCLE COMPLETE'
    : (idx === 0 ? 'START WITH' : (idx === ordered.length - 1 ? 'FINAL SPEAKER' : 'PASS TO'));
  el.quickTurnActiveName.textContent = done ? 'Vote & Reveal!' : ordered[idx].name;
  el.quickNextSpeakerBtn.disabled = done;
  el.quickNextSpeakerBtn.textContent = done
    ? 'All Players Spoke ✓'
    : (idx === ordered.length - 1 ? 'Finish Circle ✓' : 'Next Speaker →');
  renderTurnCircle(el.quickTurnCircle, ordered, idx, (clickedIdx) => {
    state.quick.turnIndex = clickedIdx;
    renderQuickDiscussCircle();
  });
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
    state.quick.turnIndex = 0;
    renderQuickDiscussCircle();
    showScreen('QUICK_DISCUSS');
  }
});

el.quickShuffleOrderBtn.addEventListener('click', () => {
  const round = state.quick.round;
  if (!round) return;
  const arr = [...round.turnOrder];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  round.turnOrder = arr;
  state.quick.turnIndex = 0;
  renderQuickDiscussCircle();
});

el.quickNextSpeakerBtn.addEventListener('click', () => {
  const round = state.quick.round;
  if (!round) return;
  if (state.quick.turnIndex < round.turnOrder.length) {
    state.quick.turnIndex++;
    renderQuickDiscussCircle();
  }
});

el.quickCancelBtn.addEventListener('click', () => showScreen('HOME'));
el.quickEditPlayersBtn.addEventListener('click', () => showScreen('HOME'));

el.quickRevealAnswerBtn.addEventListener('click', () => {
  const round = state.quick.round;
  if (!round) return;
  const imposters = round.players.filter((p) => p.isImposter).map((p) => p.name);
  el.quickResultImposter.textContent = imposters.join(', ') || '---';
  el.quickResultWord.textContent = round.word;
  el.quickRevealBox.hidden = false;
  requestAnimationFrame(() => el.quickRevealBox.classList.add('visible'));
  el.quickRevealAnswerBtn.hidden = true;
  el.quickPlayAgainBtn.hidden = false;
  launchConfetti();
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
      launchConfetti();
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

  // Sync lobby settings UI
  const s = room.settings || {
    imposterCount: 1,
    imposterGetsHint: false,
    imposterGetsCategory: false,
    imposterSeesTeammates: true
  };
  const maxImp = maxImpostersFor(room.players.length);
  const shownImp = Math.min(s.imposterCount, maxImp);
  el.lobbySettingsReadonly.hidden = isHost;
  el.lobbyImpCount.textContent = String(shownImp);
  el.lobbyImposterMaxHint.textContent = `${shownImp} imposter${shownImp > 1 ? 's' : ''} (max ${maxImp})`;
  el.lobbyImpMinus.disabled = !isHost || shownImp <= 1;
  el.lobbyImpPlus.disabled = !isHost || shownImp >= maxImp;
  el.lobbySettingHint.checked = Boolean(s.imposterGetsHint);
  el.lobbySettingCat.checked = Boolean(s.imposterGetsCategory);
  el.lobbySettingTeam.checked = Boolean(s.imposterSeesTeammates);
  el.lobbySettingHint.disabled = !isHost;
  el.lobbySettingCat.disabled = !isHost;
  el.lobbySettingTeam.disabled = !isHost;
}

function renderReveal(room, me) {
  const isHost = room.hostId === me.playerId;
  el.skipRevealBtn.hidden = !isHost;

  populateRoleCard({
    backEl: el.revealFlipBack,
    roleTagEl: el.revealRoleTag,
    wordEl: el.revealWordDisplay,
    hintEl: el.revealHintLine,
    catEl: el.revealCatLine,
    teammateEl: el.revealTeammateLine,
    subEl: el.revealSubDisplay,
    isImposter: me.role === 'IMPOSTER',
    word: me.word,
    hint: me.wordHint,
    category: me.wordCategory,
    teammates: me.teammates
  });
}

function renderPlay(room, me) {
  const play = room.play || { clues: [], turnOrder: [], currentTurnIndex: 0 };
  const currentPlayer = room.players.find((p) => p.id === play.currentTurnPlayerId);
  const isMyTurn = play.currentTurnPlayerId === me.playerId;

  el.turnBanner.classList.toggle('is-mine', isMyTurn);
  el.turnLabel.textContent = isMyTurn ? 'YOUR TURN!' : 'CURRENT TURN';
  el.turnPlayerName.textContent = currentPlayer ? currentPlayer.name : '---';
  el.clueInputCard.hidden = !isMyTurn;

  const ordered = (play.turnOrder || [])
    .map((id) => room.players.find((p) => p.id === id))
    .filter(Boolean);
  renderTurnCircle(el.onlineTurnCircle, ordered, play.currentTurnIndex || 0);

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

el.lobbyImpMinus.addEventListener('click', () => {
  const cur = state.room?.settings?.imposterCount || 1;
  if (cur > 1) emitAction('lobby:settings', { imposterCount: cur - 1 });
});
el.lobbyImpPlus.addEventListener('click', () => {
  const cur = state.room?.settings?.imposterCount || 1;
  const maxImp = maxImpostersFor(state.room?.players?.length || 3);
  if (cur < maxImp) emitAction('lobby:settings', { imposterCount: cur + 1 });
});
el.lobbySettingHint.addEventListener('change', () => {
  emitAction('lobby:settings', { imposterGetsHint: el.lobbySettingHint.checked });
});
el.lobbySettingCat.addEventListener('change', () => {
  emitAction('lobby:settings', { imposterGetsCategory: el.lobbySettingCat.checked });
});
el.lobbySettingTeam.addEventListener('change', () => {
  emitAction('lobby:settings', { imposterSeesTeammates: el.lobbySettingTeam.checked });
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
