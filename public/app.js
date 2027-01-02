const TOKEN_KEY = 'imposter_session_token';
const PREFS_KEY = 'bluffr_prefs_v1';

const defaultPrefs = {
  soundEnabled: true,
  volume: 80,
  theme: 'indigo',
  haptics: true
};

function loadPrefs() {
  try {
    return { ...defaultPrefs, ...(JSON.parse(localStorage.getItem(PREFS_KEY)) || {}) };
  } catch {
    return { ...defaultPrefs };
  }
}

const prefs = loadPrefs();
function savePrefs() {
  try { localStorage.setItem(PREFS_KEY, JSON.stringify(prefs)); } catch {}
}

function vibrate(ms = 14) {
  if (prefs.haptics && navigator.vibrate) {
    navigator.vibrate(ms);
  }
}

const GOATED_ROASTS = [
  'Master bluffer.',
  'Smooth operator.',
  'Almost got away.',
  'Zero alibi.',
  'Pure poker face.'
];

// Lightweight Web Audio API sound effects (zero external assets, works offline)
const sfx = (() => {
  let ctx = null;
  function getCtx() {
    if (!ctx && (window.AudioContext || window.webkitAudioContext)) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      ctx = new AudioCtx();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }
  function tone(freq, dur, type = 'sine', gainVal = 0.08, delay = 0) {
    if (!prefs.soundEnabled || prefs.volume <= 0) return;
    const c = getCtx();
    if (!c) return;
    const scaledGain = Math.max(0.0005, gainVal * (prefs.volume / 100));
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.001, now);
    g.gain.exponentialRampToValueAtTime(scaledGain, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }
  return {
    pop: () => tone(520, 0.08, 'triangle', 0.07),
    tick: () => tone(660, 0.06, 'sine', 0.05),
    lock: () => { tone(440, 0.07, 'triangle', 0.07); tone(330, 0.09, 'triangle', 0.06, 0.05); },
    decrypt: () => { tone(360, 0.09, 'sine', 0.06); tone(540, 0.09, 'sine', 0.06, 0.06); tone(760, 0.14, 'triangle', 0.08, 0.12); },
    shuffle: () => { [320, 420, 520, 620].forEach((f, i) => tone(f, 0.05, 'triangle', 0.05, i * 0.04)); },
    reveal: () => { tone(180, 0.25, 'sawtooth', 0.06); tone(260, 0.22, 'triangle', 0.07, 0.15); tone(490, 0.32, 'triangle', 0.09, 0.3); },
    win: (imposterWon) => {
      const notes = imposterWon ? [392, 466, 587, 784] : [523, 659, 784, 1046];
      notes.forEach((f, i) => tone(f, 0.22, 'triangle', 0.09, i * 0.09));
    }
  };
})();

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
  goatedTimers: [],
  quick: {
    players: [],
    round: null,
    activePlayerIdx: 0,
    viewedIndices: new Set(),
    turnIndex: 0,
    recentWordKeys: [],
    lastImposterNames: [],
    crewStreak: 0,
    settings: {
      imposterCount: 1,
      imposterGetsHint: true,
      imposterGetsCategory: true,
      imposterSeesTeammates: true,
      shuffleOrder: true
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

  openPrefsBtn: document.getElementById('openPrefsBtn'),
  prefsModal: document.getElementById('prefsModal'),
  closePrefsBtn: document.getElementById('closePrefsBtn'),
  prefSoundEnabled: document.getElementById('prefSoundEnabled'),
  prefVolumeSlider: document.getElementById('prefVolumeSlider'),
  prefVolumeLabel: document.getElementById('prefVolumeLabel'),
  prefThemeGrid: document.getElementById('prefThemeGrid'),
  prefHaptics: document.getElementById('prefHaptics'),

  screenHome: document.getElementById('screenHome'),
  screenQuickSettings: document.getElementById('screenQuickSettings'),
  screenQuickRoster: document.getElementById('screenQuickRoster'),
  screenQuickPeek: document.getElementById('screenQuickPeek'),
  screenQuickDiscuss: document.getElementById('screenQuickDiscuss'),
  screenQuickRoundChoice: document.getElementById('screenQuickRoundChoice'),
  screenQuickReveal: document.getElementById('screenQuickReveal'),
  screenQuickVerdict: document.getElementById('screenQuickVerdict'),
  screenQuickCelebrate: document.getElementById('screenQuickCelebrate'),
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
  quickToSettingsBtn: document.getElementById('quickToSettingsBtn'),

  quickSettingsSummary: document.getElementById('quickSettingsSummary'),
  quickImpMinus: document.getElementById('quickImpMinus'),
  quickImpPlus: document.getElementById('quickImpPlus'),
  quickImpCount: document.getElementById('quickImpCount'),
  quickSettingHint: document.getElementById('quickSettingHint'),
  quickSettingCat: document.getElementById('quickSettingCat'),
  quickSettingTeam: document.getElementById('quickSettingTeam'),
  quickSettingShuffle: document.getElementById('quickSettingShuffle'),
  quickStartBtn: document.getElementById('quickStartBtn'),
  quickBackToPlayersBtn: document.getElementById('quickBackToPlayersBtn'),

  quickRosterProgress: document.getElementById('quickRosterProgress'),
  quickRosterList: document.getElementById('quickRosterList'),
  quickProceedCircleBtn: document.getElementById('quickProceedCircleBtn'),
  quickRosterBackBtn: document.getElementById('quickRosterBackBtn'),

  quickPeekPlayerBadge: document.getElementById('quickPeekPlayerBadge'),
  quickVaultCard: document.getElementById('quickVaultCard'),
  quickFlipBack: document.getElementById('quickFlipBack'),
  quickDecryptBtn: document.getElementById('quickDecryptBtn'),
  quickRoleTag: document.getElementById('quickRoleTag'),
  quickWordImage: document.getElementById('quickWordImage'),
  quickWordDisplay: document.getElementById('quickWordDisplay'),
  quickHintLine: document.getElementById('quickHintLine'),
  quickCatLine: document.getElementById('quickCatLine'),
  quickTeammateLine: document.getElementById('quickTeammateLine'),
  quickSubDisplay: document.getElementById('quickSubDisplay'),
  quickGotItBtn: document.getElementById('quickGotItBtn'),
  quickBackToRosterBtn: document.getElementById('quickBackToRosterBtn'),

  quickTurnStatusLabel: document.getElementById('quickTurnStatusLabel'),
  quickTurnActiveName: document.getElementById('quickTurnActiveName'),
  quickTurnCircle: document.getElementById('quickTurnCircle'),
  quickShuffleOrderBtn: document.getElementById('quickShuffleOrderBtn'),
  quickEndRoundBtn: document.getElementById('quickEndRoundBtn'),
  quickAnotherRoundBtn: document.getElementById('quickAnotherRoundBtn'),
  quickRevealAnswerBtn: document.getElementById('quickRevealAnswerBtn'),

  goatedScanner: document.getElementById('goatedScanner'),
  goatedKicker: document.getElementById('goatedKicker'),
  goatedHeadline: document.getElementById('goatedHeadline'),
  goatedRoast: document.getElementById('goatedRoast'),
  goatedImposterCard: document.getElementById('goatedImposterCard'),
  quickResultImposter: document.getElementById('quickResultImposter'),
  goatedImposterVerdict: document.getElementById('goatedImposterVerdict'),
  goatedWordCard: document.getElementById('goatedWordCard'),
  quickResultWord: document.getElementById('quickResultWord'),
  quickResultCategory: document.getElementById('quickResultCategory'),
  goatedActions: document.getElementById('goatedActions'),
  quickToVerdictBtn: document.getElementById('quickToVerdictBtn'),
  quickVerdictYesBtn: document.getElementById('quickVerdictYesBtn'),
  quickVerdictNoBtn: document.getElementById('quickVerdictNoBtn'),
  celebrateCard: document.getElementById('celebrateCard'),
  celebrateTrophy: document.getElementById('celebrateTrophy'),
  celebrateBadge: document.getElementById('celebrateBadge'),
  celebrateTitle: document.getElementById('celebrateTitle'),
  celebrateSub: document.getElementById('celebrateSub'),
  celebrateStreakBadge: document.getElementById('celebrateStreakBadge'),
  celebrateStreakText: document.getElementById('celebrateStreakText'),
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
  lobbyImpMinus: document.getElementById('lobbyImpMinus'),
  lobbyImpPlus: document.getElementById('lobbyImpPlus'),
  lobbyImpCount: document.getElementById('lobbyImpCount'),
  lobbySettingHint: document.getElementById('lobbySettingHint'),
  lobbySettingCat: document.getElementById('lobbySettingCat'),
  lobbySettingTeam: document.getElementById('lobbySettingTeam'),

  revealTimer: document.getElementById('revealTimer'),
  revealProgress: document.getElementById('revealProgress'),
  onlineVaultCard: document.getElementById('onlineVaultCard'),
  onlineDecryptBtn: document.getElementById('onlineDecryptBtn'),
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
    QUICK_ROSTER: el.screenQuickRoster,
    QUICK_PEEK: el.screenQuickPeek,
    QUICK_DISCUSS: el.screenQuickDiscuss,
    QUICK_ROUND_CHOICE: el.screenQuickRoundChoice,
    QUICK_REVEAL: el.screenQuickReveal,
    QUICK_VERDICT: el.screenQuickVerdict,
    QUICK_CELEBRATE: el.screenQuickCelebrate,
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
  setTimeout(() => { el.splashOverlay.hidden = true; }, 360);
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

function launchConfetti(count = 34) {
  if (!el.confettiLayer) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const colors = ['#6c63ff', '#2ec4b6', '#ff4d6d', '#ffb703', '#f4f6ff'];
  for (let i = 0; i < count; i++) {
    const piece = document.createElement('div');
    piece.className = 'confetti-piece';
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.background = colors[i % colors.length];
    piece.style.setProperty('--dur', `${1.1 + Math.random() * 1.1}s`);
    piece.style.animationDelay = `${Math.random() * 0.3}s`;
    el.confettiLayer.appendChild(piece);
    setTimeout(() => piece.remove(), 2500);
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
  marker.setAttribute('markerWidth', '5.5');
  marker.setAttribute('markerHeight', '5.5');
  marker.setAttribute('orient', 'auto-start-reverse');
  const arrowPath = document.createElementNS(ns, 'path');
  arrowPath.setAttribute('d', 'M 0 1 L 8 5 L 0 9 z');
  arrowPath.setAttribute('fill', '#2ec4b6');
  marker.appendChild(arrowPath);
  defs.appendChild(marker);
  svgEl.appendChild(defs);

  const ring = document.createElementNS(ns, 'circle');
  ring.setAttribute('cx', cx);
  ring.setAttribute('cy', cy);
  ring.setAttribute('r', radius);
  ring.setAttribute('fill', 'none');
  ring.setAttribute('stroke', 'rgba(255,255,255,0.08)');
  ring.setAttribute('stroke-width', '2');
  svgEl.appendChild(ring);

  const coords = orderedPlayers.map((p, i) => {
    const angle = (-Math.PI / 2) + (i * 2 * Math.PI) / n;
    return {
      ...p,
      x: cx + radius * Math.cos(angle),
      y: cy + radius * Math.sin(angle)
    };
  });

  // Directed graph edges (Start -> ... -> End -> Start cycle)
  for (let i = 0; i < n; i++) {
    const a = coords[i];
    const b = coords[(i + 1) % n];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dist = Math.hypot(dx, dy) || 1;
    const pad = 25;
    const isClosingEdge = i === n - 1;

    const line = document.createElementNS(ns, 'line');
    line.setAttribute('x1', a.x + (dx / dist) * pad);
    line.setAttribute('y1', a.y + (dy / dist) * pad);
    line.setAttribute('x2', b.x - (dx / dist) * pad);
    line.setAttribute('y2', b.y - (dy / dist) * pad);
    line.setAttribute('stroke', isClosingEdge ? 'rgba(255, 77, 109, 0.45)' : (i < activeIndex ? '#2ec4b6' : 'rgba(108, 99, 255, 0.7)'));
    line.setAttribute('stroke-width', isClosingEdge ? '1.8' : '2.5');
    if (!isClosingEdge) line.setAttribute('class', 'directed-flow-line');
    line.setAttribute('marker-end', `url(#${svgEl.id}-arrow)`);
    svgEl.appendChild(line);
  }

  const centerTop = document.createElementNS(ns, 'text');
  centerTop.setAttribute('x', cx);
  centerTop.setAttribute('y', cy - 6);
  centerTop.setAttribute('text-anchor', 'middle');
  centerTop.setAttribute('fill', '#9aa4c7');
  centerTop.setAttribute('font-size', '11');
  centerTop.setAttribute('font-weight', '700');
  centerTop.textContent = `SPEAKER ${Math.min(activeIndex + 1, n)} / ${n}`;
  svgEl.appendChild(centerTop);

  const centerSub = document.createElementNS(ns, 'text');
  centerSub.setAttribute('x', cx);
  centerSub.setAttribute('y', cy + 14);
  centerSub.setAttribute('text-anchor', 'middle');
  centerSub.setAttribute('fill', '#f4f6ff');
  centerSub.setAttribute('font-size', '14');
  centerSub.setAttribute('font-weight', '800');
  centerSub.textContent = orderedPlayers[activeIndex]?.name || '';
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

function populateRoleCard({
  backEl, roleTagEl, imgEl, wordEl, hintEl, catEl, teammateEl, subEl,
  isImposter, word, hint, category, teammates
}) {
  backEl.classList.toggle('is-imposter', isImposter);
  hintEl.hidden = true;
  catEl.hidden = true;
  teammateEl.hidden = true;
  subEl.hidden = true;

  if (isImposter) {
    if (imgEl) {
      imgEl.hidden = true;
      imgEl.removeAttribute('src');
    }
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
      subEl.textContent = 'Blend in and guess the secret word!';
      subEl.hidden = false;
    }
  } else {
    roleTagEl.textContent = 'CREWMATE';
    wordEl.textContent = word || '---';
    if (imgEl && word) {
      imgEl.src = `/api/word-image/${encodeURIComponent(word)}`;
      imgEl.alt = word;
      imgEl.hidden = false;
    } else if (imgEl) {
      imgEl.hidden = true;
    }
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

// --- Home & Pass & Play Flow ---
function renderQuickPlayers() {
  const list = state.quick.players;
  el.quickCountBadge.textContent = `${list.length} Added`;
  el.quickEmptyHint.hidden = list.length >= 3;
  el.quickToSettingsBtn.disabled = list.length < 3;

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
  if (state.quick.players.some((p) => p.toLowerCase() === raw.toLowerCase())) {
    showToast(`"${raw}" is already in the list.`, true);
    return;
  }
  state.quick.players.push(raw);
  el.quickNameInput.value = '';
  el.quickNameInput.focus();
  sfx.pop();
  renderQuickPlayers();
}

el.quickAddBtn.addEventListener('click', addQuickPlayer);
el.quickNameInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault();
    addQuickPlayer();
  }
});

function updateQuickSettingsUI() {
  const total = Math.max(1, state.quick.players.length);
  if (state.quick.settings.imposterCount > total) {
    state.quick.settings.imposterCount = total;
  }
  const c = state.quick.settings.imposterCount;
  el.quickSettingsSummary.textContent = `${state.quick.players.length} Players`;
  el.quickImpCount.textContent = String(c);
  el.quickImpMinus.disabled = c <= 1;
  el.quickImpPlus.disabled = c >= total;
  el.quickSettingHint.checked = state.quick.settings.imposterGetsHint;
  el.quickSettingCat.checked = state.quick.settings.imposterGetsCategory;
  el.quickSettingTeam.checked = state.quick.settings.imposterSeesTeammates;
  el.quickSettingShuffle.checked = state.quick.settings.shuffleOrder;
}

el.quickToSettingsBtn.addEventListener('click', () => {
  updateQuickSettingsUI();
  showScreen('QUICK_SETTINGS');
});
el.quickBackToPlayersBtn.addEventListener('click', () => showScreen('HOME'));

el.quickImpMinus.addEventListener('click', () => {
  if (state.quick.settings.imposterCount > 1) {
    state.quick.settings.imposterCount--;
    updateQuickSettingsUI();
  }
});
el.quickImpPlus.addEventListener('click', () => {
  const total = Math.max(1, state.quick.players.length);
  if (state.quick.settings.imposterCount < total) {
    state.quick.settings.imposterCount++;
    updateQuickSettingsUI();
  }
});
el.quickSettingHint.addEventListener('change', () => { state.quick.settings.imposterGetsHint = el.quickSettingHint.checked; });
el.quickSettingCat.addEventListener('change', () => { state.quick.settings.imposterGetsCategory = el.quickSettingCat.checked; });
el.quickSettingTeam.addEventListener('change', () => { state.quick.settings.imposterSeesTeammates = el.quickSettingTeam.checked; });
el.quickSettingShuffle.addEventListener('change', () => { state.quick.settings.shuffleOrder = el.quickSettingShuffle.checked; });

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
    if (!state.quick.settings.shuffleOrder) {
      data.turnOrder = data.players.map((p) => p.id);
    }
    if (data.wordKey) {
      state.quick.recentWordKeys.push(data.wordKey);
      if (state.quick.recentWordKeys.length > 50) state.quick.recentWordKeys.shift();
    }
    state.quick.lastImposterNames = data.imposterNames || [];
    state.quick.round = data;
    state.quick.viewedIndices = new Set();
    state.quick.turnIndex = 0;
    renderQuickRoster();
    showScreen('QUICK_ROSTER');
  } catch (err) {
    showToast(err.message, true);
  } finally {
    setLoading(false);
  }
}

el.quickStartBtn.addEventListener('click', startQuickGame);
el.quickRosterBackBtn.addEventListener('click', () => showScreen('QUICK_SETTINGS'));

function renderQuickRoster() {
  const round = state.quick.round;
  if (!round) return;
  const total = round.players.length;
  const viewed = state.quick.viewedIndices.size;
  el.quickRosterProgress.textContent = `${viewed} / ${total} Viewed`;
  el.quickProceedCircleBtn.hidden = viewed < total;

  el.quickRosterList.innerHTML = '';
  round.players.forEach((p, idx) => {
    const isViewed = state.quick.viewedIndices.has(idx);
    const li = document.createElement('li');
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `roster-btn${isViewed ? ' is-viewed is-locked' : ''}`;
    btn.disabled = isViewed;

    const nameSpan = document.createElement('span');
    nameSpan.textContent = p.name;

    const badge = document.createElement('span');
    badge.className = `badge ${isViewed ? 'badge-ready' : 'badge-wait'}`;
    badge.textContent = isViewed ? 'Locked 🔒' : 'Tap to View';

    btn.append(nameSpan, badge);
    if (!isViewed) {
      btn.addEventListener('click', () => openQuickPlayerCard(idx));
    }
    li.appendChild(btn);
    el.quickRosterList.appendChild(li);
  });
}

function openQuickPlayerCard(idx) {
  if (state.quick.viewedIndices.has(idx)) {
    showToast('Card already viewed and locked.', true);
    return;
  }
  const round = state.quick.round;
  const player = round.players[idx];
  state.quick.activePlayerIdx = idx;

  el.quickVaultCard.classList.remove('is-unlocked');
  el.quickGotItBtn.disabled = true;
  el.quickBackToRosterBtn.hidden = false;
  el.quickPeekPlayerBadge.textContent = player.name;

  const mates = player.isImposter && round.imposterSeesTeammates
    ? round.players.filter((p) => p.isImposter && p.id !== player.id).map((p) => p.name)
    : [];

  populateRoleCard({
    backEl: el.quickFlipBack,
    roleTagEl: el.quickRoleTag,
    imgEl: el.quickWordImage,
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

  showScreen('QUICK_PEEK');
}

el.quickDecryptBtn.addEventListener('click', () => {
  state.quick.viewedIndices.add(state.quick.activePlayerIdx);
  el.quickVaultCard.classList.add('is-unlocked');
  el.quickGotItBtn.disabled = false;
  el.quickBackToRosterBtn.hidden = true;
  sfx.decrypt();
  vibrate(18);
});

el.quickGotItBtn.addEventListener('click', () => {
  sfx.lock();
  el.quickVaultCard.classList.remove('is-unlocked');
  state.quick.viewedIndices.add(state.quick.activePlayerIdx);
  const total = state.quick.round?.players?.length || 0;
  if (state.quick.viewedIndices.size >= total) {
    state.quick.turnIndex = 0;
    renderQuickDiscussCircle();
    showScreen('QUICK_DISCUSS');
  } else {
    renderQuickRoster();
    showScreen('QUICK_ROSTER');
  }
});

el.quickBackToRosterBtn.addEventListener('click', () => {
  el.quickVaultCard.classList.remove('is-unlocked');
  renderQuickRoster();
  showScreen('QUICK_ROSTER');
});

el.quickProceedCircleBtn.addEventListener('click', () => {
  state.quick.turnIndex = 0;
  renderQuickDiscussCircle();
  showScreen('QUICK_DISCUSS');
});

function renderQuickDiscussCircle() {
  const round = state.quick.round;
  if (!round) return;
  const ordered = round.turnOrder.map((id) => round.players.find((p) => p.id === id)).filter(Boolean);
  const idx = state.quick.turnIndex;
  el.quickTurnStatusLabel.textContent = idx === 0 ? 'START WITH' : 'CURRENT SPEAKER';
  el.quickTurnActiveName.textContent = ordered[idx]?.name || '---';
  renderTurnCircle(el.quickTurnCircle, ordered, idx, (clickedIdx) => {
    sfx.tick();
    state.quick.turnIndex = clickedIdx;
    renderQuickDiscussCircle();
  });
}

function shuffleQuickTurnOrder() {
  const round = state.quick.round;
  if (!round) return;
  const arr = [...round.turnOrder];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  round.turnOrder = arr;
  state.quick.turnIndex = 0;
  sfx.shuffle();
  renderQuickDiscussCircle();
}

el.quickShuffleOrderBtn.addEventListener('click', shuffleQuickTurnOrder);
el.quickEndRoundBtn.addEventListener('click', () => {
  sfx.pop();
  showScreen('QUICK_ROUND_CHOICE');
});
el.quickAnotherRoundBtn.addEventListener('click', () => {
  shuffleQuickTurnOrder();
  showScreen('QUICK_DISCUSS');
});

// Dramatic Reveal
el.quickRevealAnswerBtn.addEventListener('click', () => {
  const round = state.quick.round;
  if (!round) return;

  for (const t of state.goatedTimers) clearTimeout(t);
  state.goatedTimers = [];

  el.goatedScanner.hidden = false;
  el.goatedImposterCard.hidden = true;
  el.goatedWordCard.hidden = true;
  el.goatedActions.hidden = true;

  el.goatedKicker.textContent = 'ANALYZING...';
  el.goatedHeadline.textContent = 'Checking Alibis';
  el.goatedRoast.textContent = 'Stand by...';

  const imposters = round.players.filter((p) => p.isImposter).map((p) => p.name);
  el.quickResultImposter.textContent = imposters.join(', ') || '---';
  el.goatedImposterVerdict.textContent = GOATED_ROASTS[Math.floor(Math.random() * GOATED_ROASTS.length)];
  el.quickResultWord.textContent = round.word;
  el.quickResultCategory.textContent = `Category: ${round.category}`;

  sfx.reveal();
  showScreen('QUICK_REVEAL');

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) {
    el.goatedKicker.textContent = 'RESULT';
    el.goatedHeadline.textContent = 'Imposter Revealed';
    el.goatedRoast.textContent = 'Case closed.';
    el.goatedImposterCard.hidden = false;
    el.goatedWordCard.hidden = false;
    el.goatedActions.hidden = false;
    return;
  }

  state.goatedTimers.push(setTimeout(() => {
    el.goatedKicker.textContent = 'MATCH FOUND';
    el.goatedHeadline.textContent = 'Locking target...';
    el.goatedRoast.textContent = 'Signal confirmed.';
  }, 600));

  state.goatedTimers.push(setTimeout(() => {
    el.goatedKicker.textContent = 'RESULT';
    el.goatedHeadline.textContent = 'Imposter Revealed';
    el.goatedRoast.textContent = 'Case closed.';
    el.goatedImposterCard.hidden = false;
    launchConfetti(40);
  }, 1300));

  state.goatedTimers.push(setTimeout(() => {
    el.goatedWordCard.hidden = false;
    el.goatedActions.hidden = false;
  }, 2000));
});

function showQuickCelebration(imposterWon) {
  el.celebrateCard.classList.remove('win-imposter', 'win-crew');
  if (imposterWon) {
    state.quick.crewStreak = 0;
    el.celebrateCard.classList.add('win-imposter');
    el.celebrateTrophy.textContent = '🎭';
    el.celebrateBadge.textContent = 'IMPOSTER VICTORY';
    el.celebrateTitle.textContent = 'Imposters Win!';
    el.celebrateSub.textContent = 'Outsmarted the room.';
    el.celebrateStreakBadge.hidden = true;
  } else {
    state.quick.crewStreak += 1;
    const streak = state.quick.crewStreak;
    el.celebrateCard.classList.add('win-crew');
    el.celebrateTrophy.textContent = streak >= 3 ? '👑' : '🏆';
    el.celebrateBadge.textContent = 'CREW VICTORY';
    el.celebrateTitle.textContent = 'Crewmates Win!';
    el.celebrateSub.textContent = streak >= 3
      ? 'Unstoppable crew!'
      : (streak === 2 ? 'Back-to-back dubs!' : 'Bluffers shut down.');
    el.celebrateStreakText.textContent = `${streak} Win Streak`;
    el.celebrateStreakBadge.hidden = false;
  }
  sfx.win(imposterWon);
  vibrate([20, 40, 30]);
  showScreen('QUICK_CELEBRATE');
  launchConfetti(imposterWon ? 40 : 64);
  if (!imposterWon) {
    setTimeout(() => launchConfetti(36), 320);
  }
}

el.quickToVerdictBtn.addEventListener('click', () => showScreen('QUICK_VERDICT'));
el.quickVerdictYesBtn.addEventListener('click', () => showQuickCelebration(true));
el.quickVerdictNoBtn.addEventListener('click', () => showQuickCelebration(false));

el.quickPlayAgainBtn.addEventListener('click', startQuickGame);
el.quickEditPlayersBtn.addEventListener('click', () => showScreen('HOME'));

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
    el.onlineVaultCard.classList.remove('is-unlocked');
    if (room.phase === 'RESULT') {
      triggerStagedResultReveal();
      launchConfetti(32);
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
  el.playerCountBadge.textContent = `${room.players.length}`;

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
    el.lobbyHelperText.textContent = 'Waiting for host...';
  }

  const s = room.settings || { imposterCount: 1, imposterGetsHint: true, imposterGetsCategory: true, imposterSeesTeammates: true };
  const total = Math.max(1, room.players.length);
  const shownImp = Math.min(s.imposterCount, total);
  el.lobbySettingsReadonly.hidden = isHost;
  el.lobbyImpCount.textContent = String(shownImp);
  el.lobbyImpMinus.disabled = !isHost || shownImp <= 1;
  el.lobbyImpPlus.disabled = !isHost || shownImp >= total;
  el.lobbySettingHint.checked = Boolean(s.imposterGetsHint);
  el.lobbySettingCat.checked = Boolean(s.imposterGetsCategory);
  el.lobbySettingTeam.checked = Boolean(s.imposterSeesTeammates);
  el.lobbySettingHint.disabled = !isHost;
  el.lobbySettingCat.disabled = !isHost;
  el.lobbySettingTeam.disabled = !isHost;
}

function renderReveal(room, me) {
  el.skipRevealBtn.hidden = room.hostId !== me.playerId;
  populateRoleCard({
    backEl: el.revealFlipBack,
    roleTagEl: el.revealRoleTag,
    imgEl: el.revealWordImage,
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

el.onlineDecryptBtn.addEventListener('click', () => {
  el.onlineVaultCard.classList.add('is-unlocked');
  sfx.decrypt();
});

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
    el.votingInstruction.textContent = `Vote locked for ${target ? target.name : 'player'}.`;
    el.confirmVoteBtn.disabled = true;
    el.confirmVoteBtn.textContent = 'Vote Submitted';
  } else {
    el.votingInstruction.textContent = 'Pick a suspect, then confirm.';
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
el.lobbySettingHint.addEventListener('change', () => emitAction('lobby:settings', { imposterGetsHint: el.lobbySettingHint.checked }));
el.lobbySettingCat.addEventListener('change', () => emitAction('lobby:settings', { imposterGetsCategory: el.lobbySettingCat.checked }));
el.lobbySettingTeam.addEventListener('change', () => emitAction('lobby:settings', { imposterSeesTeammates: el.lobbySettingTeam.checked }));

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

async function bootstrap() {
  renderQuickPlayers();

  try {
    const catData = await apiJson('/api/categories');
    for (const c of catData.categories || []) {
      const opt1 = document.createElement('option');
      opt1.value = c.name;
      opt1.textContent = c.name;
      el.categorySelect.appendChild(opt1);

      const opt2 = document.createElement('option');
      opt2.value = c.name;
      opt2.textContent = c.name;
      el.quickCategorySelect.appendChild(opt2);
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
    setTimeout(() => dismissSplash(reduced), reduced ? 0 : 1000);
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

function applyPrefsUI() {
  if (prefs.theme === 'indigo') {
    document.documentElement.removeAttribute('data-theme');
  } else {
    document.documentElement.setAttribute('data-theme', prefs.theme);
  }
  el.prefSoundEnabled.checked = Boolean(prefs.soundEnabled);
  el.prefVolumeSlider.value = String(prefs.volume);
  el.prefVolumeSlider.disabled = !prefs.soundEnabled;
  el.prefVolumeLabel.textContent = prefs.soundEnabled ? `${prefs.volume}%` : 'Muted';
  el.prefHaptics.checked = Boolean(prefs.haptics);
  el.prefThemeGrid.querySelectorAll('.theme-chip').forEach((chip) => {
    chip.classList.toggle('active', chip.dataset.theme === prefs.theme);
  });
}

el.openPrefsBtn.addEventListener('click', () => {
  sfx.pop();
  applyPrefsUI();
  el.prefsModal.hidden = false;
});
el.closePrefsBtn.addEventListener('click', () => {
  sfx.pop();
  el.prefsModal.hidden = true;
});
el.prefsModal.addEventListener('click', (e) => {
  if (e.target === el.prefsModal) el.prefsModal.hidden = true;
});

el.prefSoundEnabled.addEventListener('change', () => {
  prefs.soundEnabled = el.prefSoundEnabled.checked;
  savePrefs();
  applyPrefsUI();
  if (prefs.soundEnabled) sfx.pop();
});

el.prefVolumeSlider.addEventListener('input', () => {
  prefs.volume = Number(el.prefVolumeSlider.value);
  savePrefs();
  applyPrefsUI();
});
el.prefVolumeSlider.addEventListener('change', () => sfx.pop());

el.prefHaptics.addEventListener('change', () => {
  prefs.haptics = el.prefHaptics.checked;
  savePrefs();
  if (prefs.haptics) vibrate(20);
});

el.prefThemeGrid.querySelectorAll('.theme-chip').forEach((chip) => {
  chip.addEventListener('click', () => {
    prefs.theme = chip.dataset.theme || 'indigo';
    savePrefs();
    applyPrefsUI();
    sfx.pop();
    vibrate(12);
  });
});

applyPrefsUI();
registerServiceWorker();
bootstrap();
