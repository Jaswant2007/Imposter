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
    category: 'All',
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
  screenQuickSettings: document.getElementById('screenQuickSettings'),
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
  quickToSettingsBtn: document.getElementById('quickToSettingsBtn'),

  quickSettingsPlayerSummary: document.getElementById('quickSettingsPlayerSummary'),
  quickCategoryPills: document.getElementById('quickCategoryPills'),
  quickImposterMaxHint: document.getElementById('quickImposterMaxHint'),
  quickImpMinus: document.getElementById('quickImpMinus'),
  quickImpPlus: document.getElementById('quickImpPlus'),
  quickImpCount: document.getElementById('quickImpCount'),
  quickHintGroup: document.getElementById('quickHintGroup'),
  quickCatGroup: document.getElementById('quickCatGroup'),
  quickTeamGroup: document.getElementById('quickTeamGroup'),
  quickStartBtn: document.getElementById('quickStartBtn'),
  quickBackToPlayersBtn: document.getElementById('quickBackToPlayersBtn'),

  quickPeekProgressText: document.getElementById('quickPeekProgressText'),
  quickHandoverBanner: document.getElementById('quickHandoverBanner'),
  quickPeekPlayerName: document.getElementById('quickPeekPlayerName'),
  quickSealCard: document.getElementById('quickSealCard'),
  quickSealContent: document.getElementById('quickSealContent'),
  quickSealCover: document.getElementById('quickSealCover'),
  quickHideCoverBtn: document.getElementById('quickHideCoverBtn'),
  quickRoleTag: document.getElementById('quickRoleTag'),
  quickWordImage: document.getElementById('quickWordImage'),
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
  lobbyHintGroup: document.getElementById('lobbyHintGroup'),
  lobbyCatGroup: document.getElementById('lobbyCatGroup'),
  lobbyTeamGroup: document.getElementById('lobbyTeamGroup'),

  revealTimer: document.getElementById('revealTimer'),
  revealProgress: document.getElementById('revealProgress'),
  onlineSealCard: document.getElementById('onlineSealCard'),
  onlineSealCover: document.getElementById('onlineSealCover'),
  onlineHideCoverBtn: document.getElementById('onlineHideCoverBtn'),
  revealFlipBack: document.getElementById('revealFlipBack'),
  revealRoleTag: document.getElementById('revealRoleTag'),
  revealWordImage: document.getElementById('revealWordImage'),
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
    QUICK_SETTINGS: el.screenQuickSettings,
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
  setTimeout(() => { el.splashOverlay.hidden = true; }, 320);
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

function launchConfetti() {
  if (!el.confettiLayer) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const colors = ['#246a52', '#d94b38', '#e09f3e', '#3b7a9e', '#6e6357'];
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

function syncYesNoGroup(groupEl, value, disabled = false) {
  groupEl.querySelectorAll('.yesno-btn').forEach((btn) => {
    const btnVal = btn.dataset.val === 'true';
    btn.classList.toggle('active', btnVal === Boolean(value));
    btn.disabled = disabled;
  });
}

function wireYesNoGroup(groupEl, onChange) {
  groupEl.querySelectorAll('.yesno-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.disabled) return;
      const val = btn.dataset.val === 'true';
      syncYesNoGroup(groupEl, val, false);
      onChange(val);
    });
  });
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
  arrowPath.setAttribute('fill', '#6e6357');
  marker.appendChild(arrowPath);
  defs.appendChild(marker);
  svgEl.appendChild(defs);

  const ring = document.createElementNS(ns, 'circle');
  ring.setAttribute('cx', cx);
  ring.setAttribute('cy', cy);
  ring.setAttribute('r', radius);
  ring.setAttribute('fill', 'none');
  ring.setAttribute('stroke', '#ddd2be');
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

  for (let i = 0; i < n - 1; i++) {
    const a = coords[i];
    const b = coords[i + 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dist = Math.hypot(dx, dy) || 1;
    const pad = 26;
    const line = document.createElementNS(ns, 'line');
    line.setAttribute('x1', a.x + (dx / dist) * pad);
    line.setAttribute('y1', a.y + (dy / dist) * pad);
    line.setAttribute('x2', b.x - (dx / dist) * pad);
    line.setAttribute('y2', b.y - (dy / dist) * pad);
    line.setAttribute('stroke', i < activeIndex ? '#246a52' : '#b7ab98');
    line.setAttribute('stroke-width', '2.5');
    line.setAttribute('marker-end', `url(#${svgEl.id}-arrow)`);
    svgEl.appendChild(line);
  }

  const centerTop = document.createElementNS(ns, 'text');
  centerTop.setAttribute('x', cx);
  centerTop.setAttribute('y', cy - 4);
  centerTop.setAttribute('text-anchor', 'middle');
  centerTop.setAttribute('fill', '#6e6357');
  centerTop.setAttribute('font-size', '11');
  centerTop.setAttribute('font-weight', '800');
  centerTop.textContent = activeIndex >= n ? 'ALL DONE' : `TURN ${Math.min(activeIndex + 1, n)} OF ${n}`;
  svgEl.appendChild(centerTop);

  const centerSub = document.createElementNS(ns, 'text');
  centerSub.setAttribute('x', cx);
  centerSub.setAttribute('y', cy + 14);
  centerSub.setAttribute('text-anchor', 'middle');
  centerSub.setAttribute('fill', '#231f1b');
  centerSub.setAttribute('font-size', '13');
  centerSub.setAttribute('font-weight', '800');
  centerSub.textContent = activeIndex >= n ? 'Ready to Vote' : orderedPlayers[activeIndex]?.name || '';
  svgEl.appendChild(centerSub);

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
      pulse.setAttribute('stroke', '#246a52');
      pulse.setAttribute('class', 'circle-node-active');
      g.appendChild(pulse);
    }

    const circle = document.createElementNS(ns, 'circle');
    circle.setAttribute('cx', p.x);
    circle.setAttribute('cy', p.y);
    circle.setAttribute('r', '21');
    circle.setAttribute('fill', isActive ? '#246a52' : (isDone ? '#d8ebe3' : '#fffdf8'));
    circle.setAttribute('stroke', isActive ? '#194d3b' : (isDone ? '#246a52' : '#cfc2ac'));
    circle.setAttribute('stroke-width', '2.5');
    g.appendChild(circle);

    const num = document.createElementNS(ns, 'text');
    num.setAttribute('x', p.x);
    num.setAttribute('y', p.y + 4);
    num.setAttribute('text-anchor', 'middle');
    num.setAttribute('fill', isActive ? '#ffffff' : (isDone ? '#194d3b' : '#231f1b'));
    num.setAttribute('font-size', '12');
    num.setAttribute('font-weight', '800');
    num.textContent = isDone ? '✓' : String(idx + 1);
    g.appendChild(num);

    const label = document.createElementNS(ns, 'text');
    label.setAttribute('x', p.x);
    label.setAttribute('y', p.y + 34);
    label.setAttribute('text-anchor', 'middle');
    label.setAttribute('fill', isActive ? '#246a52' : '#231f1b');
    label.setAttribute('font-size', '11');
    label.setAttribute('font-weight', '800');
    const shortName = p.name.length > 9 ? `${p.name.slice(0, 8)}…` : p.name;
    label.textContent = idx === 0 ? `▶ ${shortName}` : (idx === n - 1 ? `${shortName} 🏁` : shortName);
    g.appendChild(label);

    svgEl.appendChild(g);
  });
}

function populateRoleCard({
  backEl, roleTagEl, wordEl, imgEl, hintEl, catEl, teammateEl, subEl,
  isImposter, word, hint, category, teammates
}) {
  backEl.classList.toggle('is-imposter', isImposter);
  hintEl.hidden = true;
  catEl.hidden = true;
  teammateEl.hidden = true;
  subEl.hidden = true;

  if (isImposter) {
    imgEl.hidden = true;
    imgEl.removeAttribute('src');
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
    if (word) {
      imgEl.src = `/api/word-image/${encodeURIComponent(word)}`;
      imgEl.alt = word;
      imgEl.hidden = false;
    } else {
      imgEl.hidden = true;
    }
    if (category) {
      catEl.innerHTML = '';
      const b = document.createElement('strong');
      b.textContent = 'Category: ';
      catEl.append(b, document.createTextNode(category));
      catEl.hidden = false;
    }
  }
}

// --- Pass & Play Settings & Flow ---
function updateQuickSettingsUI() {
  const playerTotal = Math.max(3, state.quick.players.length);
  if (state.quick.settings.imposterCount > playerTotal) {
    state.quick.settings.imposterCount = playerTotal;
  }
  const c = state.quick.settings.imposterCount;
  el.quickSettingsPlayerSummary.textContent = `${state.quick.players.length} Players`;
  el.quickImpCount.textContent = String(c);
  el.quickImposterMaxHint.textContent = `${c} imposter${c > 1 ? 's' : ''} (any 1–${playerTotal})`;
  el.quickImpMinus.disabled = c <= 1;
  el.quickImpPlus.disabled = c >= playerTotal;
  syncYesNoGroup(el.quickHintGroup, state.quick.settings.imposterGetsHint);
  syncYesNoGroup(el.quickCatGroup, state.quick.settings.imposterGetsCategory);
  syncYesNoGroup(el.quickTeamGroup, state.quick.settings.imposterSeesTeammates);
}

el.quickImpMinus.addEventListener('click', () => {
  if (state.quick.settings.imposterCount > 1) {
    state.quick.settings.imposterCount--;
    updateQuickSettingsUI();
  }
});
el.quickImpPlus.addEventListener('click', () => {
  const maxImp = Math.max(1, state.quick.players.length);
  if (state.quick.settings.imposterCount < maxImp) {
    state.quick.settings.imposterCount++;
    updateQuickSettingsUI();
  }
});

wireYesNoGroup(el.quickHintGroup, (v) => { state.quick.settings.imposterGetsHint = v; });
wireYesNoGroup(el.quickCatGroup, (v) => { state.quick.settings.imposterGetsCategory = v; });
wireYesNoGroup(el.quickTeamGroup, (v) => { state.quick.settings.imposterSeesTeammates = v; });

function renderQuickPlayers() {
  const list = state.quick.players;
  el.quickCountBadge.textContent = `${list.length} / 24`;
  el.quickEmptyHint.hidden = list.length >= 3;
  el.quickToSettingsBtn.disabled = list.length < 3;
  el.quickToSettingsBtn.textContent = list.length < 3
    ? `Add ${3 - list.length} More Player${3 - list.length === 1 ? '' : 's'}`
    : `Continue to Game Settings (${list.length} Players) →`;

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
  if (state.quick.players.length >= 24) {
    showToast('Maximum 24 players.', true);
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

el.quickToSettingsBtn.addEventListener('click', () => {
  updateQuickSettingsUI();
  showScreen('QUICK_SETTINGS');
});
el.quickBackToPlayersBtn.addEventListener('click', () => showScreen('HOME'));

async function startQuickGame() {
  setLoading(true, 'Dealing cards from C BST...');
  try {
    const data = await apiJson('/api/quick-game', {
      method: 'POST',
      body: JSON.stringify({
        playerNames: state.quick.players,
        category: state.quick.category,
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

function renderQuickPeek(animateDeal = false) {
  const round = state.quick.round;
  const idx = state.quick.peekIndex;
  const player = round.players[idx];

  el.quickSealCard.classList.remove('is-unsealed', 'card-exit', 'card-enter');
  if (animateDeal) {
    void el.quickSealCard.offsetWidth;
    el.quickSealCard.classList.add('card-enter');
    el.quickHandoverBanner.classList.remove('handover-bounce');
    void el.quickHandoverBanner.offsetWidth;
    el.quickHandoverBanner.classList.add('handover-bounce');
  }

  el.quickNextPlayerBtn.disabled = true;
  el.quickPeekProgressText.textContent = `${idx + 1} / ${round.players.length}`;
  el.quickPeekPlayerName.textContent = player.name;

  const mates = player.isImposter && round.imposterSeesTeammates
    ? round.players.filter((p) => p.isImposter && p.id !== player.id).map((p) => p.name)
    : [];

  populateRoleCard({
    backEl: el.quickSealContent,
    roleTagEl: el.quickRoleTag,
    wordEl: el.quickWordDisplay,
    imgEl: el.quickWordImage,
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
    ? 'Hide & Pass to Next Player →'
    : 'Hide & Show Turn Circle →';
}

el.quickSealCover.addEventListener('click', () => {
  el.quickSealCard.classList.add('is-unsealed');
  el.quickNextPlayerBtn.disabled = false;
});

el.quickHideCoverBtn.addEventListener('click', () => {
  el.quickSealCard.classList.remove('is-unsealed');
});

el.quickStartBtn.addEventListener('click', startQuickGame);
el.quickNextPlayerBtn.addEventListener('click', () => {
  const round = state.quick.round;
  if (!round) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.quickSealCard.classList.remove('is-unsealed');

  const advance = () => {
    if (state.quick.peekIndex + 1 < round.players.length) {
      state.quick.peekIndex++;
      renderQuickPeek(true);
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
  };

  if (reduced) {
    advance();
  } else {
    el.quickSealCard.classList.add('card-exit');
    setTimeout(advance, 260);
  }
});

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

el.quickCancelBtn.addEventListener('click', () => showScreen('QUICK_SETTINGS'));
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

// --- Online API & Socket ---
async function apiJson(url, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (state.token) headers.Authorization = `Bearer ${state.token}`;
  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

function emitAction(event, payload = {}) {
  if (!state.socket) return;
  state.socket.emit(event, payload, (ack) => {
    if (ack && !ack.ok && ack.error) showToast(ack.error, true);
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
  if (state.socket) state.socket.disconnect();
  const socket = io({ auth: { token: state.token } });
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

  if (room.serverTime) state.serverOffsetMs = room.serverTime - Date.now();
  if (room.phaseEndsAt && room.phaseEndsAt !== state.lastPhaseEndsAt) {
    const nowServer = Date.now() + state.serverOffsetMs;
    state.phaseDurationMs = Math.max(1000, room.phaseEndsAt - nowServer);
    state.lastPhaseEndsAt = room.phaseEndsAt;
  }

  if (prevPhase !== room.phase) {
    state.lastPhase = room.phase;
    state.selectedVoteId = null;
    el.onlineSealCard.classList.remove('is-unsealed');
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
    const b = document.createElement('span');
    if (p.isHost) {
      b.className = 'badge badge-host';
      b.textContent = 'HOST';
    } else {
      b.className = `badge ${p.ready ? 'badge-ready' : 'badge-wait'}`;
      b.textContent = p.ready ? 'READY' : 'WAITING';
    }
    right.appendChild(b);
    li.append(left, right);
    el.lobbyPlayerList.appendChild(li);
  });

  const selfPlayer = room.players.find((p) => p.id === me.playerId);
  if (isHost) {
    el.readyToggleBtn.hidden = true;
    el.startGameBtn.hidden = false;
    const connected = room.players.filter((p) => p.connected);
    const unready = connected.filter((p) => !p.isHost && !p.ready);
    el.startGameBtn.disabled = connected.length < room.minPlayers || unready.length > 0;
    el.lobbyHelperText.textContent = connected.length < room.minPlayers
      ? `Need ${room.minPlayers - connected.length} more player(s) to start.`
      : (unready.length > 0 ? `Waiting for ${unready.length} player(s) to ready up.` : 'Everyone is ready!');
  } else {
    el.readyToggleBtn.hidden = false;
    el.startGameBtn.hidden = true;
    const isReady = Boolean(selfPlayer?.ready);
    el.readyToggleBtn.textContent = isReady ? 'Cancel Ready' : "I'm Ready";
    el.readyToggleBtn.className = `btn btn-block ${isReady ? 'btn-secondary' : 'btn-primary'}`;
    el.lobbyHelperText.textContent = 'Waiting for host to start the round.';
  }

  const s = room.settings || { imposterCount: 1, imposterGetsHint: true, imposterGetsCategory: true, imposterSeesTeammates: true };
  const maxImp = Math.max(1, room.players.length);
  const shownImp = Math.min(s.imposterCount, maxImp);
  el.lobbySettingsReadonly.hidden = isHost;
  el.lobbyImpCount.textContent = String(shownImp);
  el.lobbyImposterMaxHint.textContent = `${shownImp} imposter${shownImp > 1 ? 's' : ''} (1–${maxImp})`;
  el.lobbyImpMinus.disabled = !isHost || shownImp <= 1;
  el.lobbyImpPlus.disabled = !isHost || shownImp >= maxImp;
  syncYesNoGroup(el.lobbyHintGroup, s.imposterGetsHint, !isHost);
  syncYesNoGroup(el.lobbyCatGroup, s.imposterGetsCategory, !isHost);
  syncYesNoGroup(el.lobbyTeamGroup, s.imposterSeesTeammates, !isHost);
}

function renderReveal(room, me) {
  el.skipRevealBtn.hidden = room.hostId !== me.playerId;
  populateRoleCard({
    backEl: el.revealFlipBack,
    roleTagEl: el.revealRoleTag,
    wordEl: el.revealWordDisplay,
    imgEl: el.revealWordImage,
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

el.onlineSealCover.addEventListener('click', () => el.onlineSealCard.classList.add('is-unsealed'));
el.onlineHideCoverBtn.addEventListener('click', () => el.onlineSealCard.classList.remove('is-unsealed'));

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
  stages.forEach((s, idx) => state.resultTimers.push(setTimeout(() => s.classList.add('visible'), delays[idx])));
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
    nameSpan.textContent = v.playerName + (res.imposterIds?.includes(v.playerId) ? ' (Imposter)' : '');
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
  if (room.phase === 'REVEAL') { el.revealTimer.textContent = `${secs}s`; el.revealProgress.style.width = `${pct}%`; }
  else if (room.phase === 'PLAY') { el.playTimer.textContent = `${secs}s`; el.playProgress.style.width = `${pct}%`; }
  else if (room.phase === 'VOTING') { el.votingTimer.textContent = `${secs}s`; el.votingProgress.style.width = `${pct}%`; }
}, 150);

el.createRoomBtn.addEventListener('click', async () => {
  setLoading(true, 'Creating room...');
  try {
    const data = await apiJson('/api/rooms', { method: 'POST', body: JSON.stringify({ playerName: el.playerNameInput.value }) });
    state.token = data.token;
    sessionStorage.setItem(TOKEN_KEY, data.token);
    applyState(data.room, data.me);
    connectSocket();
  } catch (err) { showToast(err.message, true); } finally { setLoading(false); }
});

el.joinRoomBtn.addEventListener('click', async () => {
  const code = el.roomCodeInput.value.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  setLoading(true, 'Joining room...');
  try {
    const data = await apiJson(`/api/rooms/${encodeURIComponent(code)}/join`, { method: 'POST', body: JSON.stringify({ playerName: el.playerNameInput.value }) });
    state.token = data.token;
    sessionStorage.setItem(TOKEN_KEY, data.token);
    applyState(data.room, data.me);
    connectSocket();
  } catch (err) { showToast(err.message, true); } finally { setLoading(false); }
});

el.copyCodeBtn.addEventListener('click', async () => {
  if (!state.room) return;
  try {
    await navigator.clipboard.writeText(state.room.code);
    el.copyCodeBtn.textContent = 'Copied!';
    setTimeout(() => { el.copyCodeBtn.textContent = 'Copy Code'; }, 1500);
  } catch { showToast(`Room code: ${state.room.code}`, false); }
});

el.categorySelect.addEventListener('change', () => emitAction('lobby:category', { category: el.categorySelect.value }));
el.lobbyImpMinus.addEventListener('click', () => {
  const cur = state.room?.settings?.imposterCount || 1;
  if (cur > 1) emitAction('lobby:settings', { imposterCount: cur - 1 });
});
el.lobbyImpPlus.addEventListener('click', () => {
  const cur = state.room?.settings?.imposterCount || 1;
  const maxImp = Math.max(1, state.room?.players?.length || 3);
  if (cur < maxImp) emitAction('lobby:settings', { imposterCount: cur + 1 });
});
wireYesNoGroup(el.lobbyHintGroup, (v) => emitAction('lobby:settings', { imposterGetsHint: v }));
wireYesNoGroup(el.lobbyCatGroup, (v) => emitAction('lobby:settings', { imposterGetsCategory: v }));
wireYesNoGroup(el.lobbyTeamGroup, (v) => emitAction('lobby:settings', { imposterSeesTeammates: v }));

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
el.confirmVoteBtn.addEventListener('click', () => { if (state.selectedVoteId) emitAction('voting:cast', { targetId: state.selectedVoteId }); });
el.playAgainBtn.addEventListener('click', () => emitAction('result:playAgain'));
el.leaveBtn.addEventListener('click', () => { emitAction('room:leave'); clearSession(); });

function renderQuickCategoryPills(categories) {
  const allCats = [{ name: 'All', count: null }, ...categories];
  el.quickCategoryPills.innerHTML = '';
  for (const c of allCats) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `cat-pill${state.quick.category === c.name ? ' active' : ''}`;
    btn.textContent = c.count !== null ? `${c.name} (${c.count})` : 'All Categories';
    btn.addEventListener('click', () => {
      state.quick.category = c.name;
      el.quickCategoryPills.querySelectorAll('.cat-pill').forEach((p) => p.classList.remove('active'));
      btn.classList.add('active');
    });
    el.quickCategoryPills.appendChild(btn);
  }
}

async function bootstrap() {
  renderQuickPlayers();
  renderQuickCategoryPills([]);

  try {
    const catData = await apiJson('/api/categories');
    const cats = catData.categories || [];
    renderQuickCategoryPills(cats);
    for (const c of cats) {
      const opt = document.createElement('option');
      opt.value = c.name;
      opt.textContent = `${c.name} (${c.count})`;
      el.categorySelect.appendChild(opt);
    }
  } catch {
    // Non-fatal
  }

  if (state.token) {
    dismissSplash(true);
    setLoading(true, 'Reconnecting to room...');
    try {
      const data = await apiJson('/api/rooms/me');
      applyState(data.room, data.me);
      connectSocket();
    } catch { clearSession(); } finally { setLoading(false); }
  } else {
    showScreen('HOME');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setTimeout(() => dismissSplash(reduced), reduced ? 0 : 950);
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
    if (reg.waiting) promptUpdate(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const newWorker = reg.installing;
      if (!newWorker) return;
      newWorker.addEventListener('statechange', () => {
        if (newWorker.state === 'installed' && navigator.serviceWorker.controller) promptUpdate(newWorker);
      });
    });
  }).catch(() => {});
}

registerServiceWorker();
bootstrap();
