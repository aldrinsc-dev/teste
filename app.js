/* ===== NBL Scoreboard — lógica =====
   Regras NBL: 6 quartos x 2 min, cronômetro regressivo, sem relógio de posse. */
(() => {
  'use strict';

  const QUARTERS = 6;
  const STORAGE_KEY = 'nbl.scoreboard.v1';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const teamById = id => NBL_TEAMS.find(t => t.id === id) || null;

  /* ---------- Estado ---------- */
  // S = configurações salvas (times, duração, som) | G = partida em andamento
  let S = { home: null, away: null, qMin: 2, sound: true };
  let G = null;
  let activeSlot = 'home';
  let endAt = 0;            // performance.now() em que o quarto acaba (só enquanto roda)
  let lastSave = 0;
  let wakeLock = null;
  let audioCtx = null;

  const qLenMs = () => S.qMin * 60000;

  function newGame() {
    G = { q: 1, remaining: qLenMs(), phase: 'ready', hs: 0, as: 0, history: [] };
  }

  /* ---------- Persistência ---------- */
  function save(force) {
    const now = Date.now();
    if (!force && now - lastSave < 1000) return;
    lastSave = now;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ S, G })); } catch (e) { /* ignora */ }
  }
  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (!raw) return;
      if (raw.S) {
        S.home = teamById(raw.S.home) ? raw.S.home : null;
        S.away = teamById(raw.S.away) && raw.S.away !== S.home ? raw.S.away : null;
        S.qMin = [1, 2, 3, 5, 10, 12].includes(raw.S.qMin) ? raw.S.qMin : 2;
        S.sound = raw.S.sound !== false;
      }
      const g = raw.G;
      if (g && S.home && S.away && typeof g.q === 'number' && typeof g.remaining === 'number') {
        G = { q: g.q, remaining: Math.max(0, g.remaining), phase: g.phase, hs: g.hs | 0, as: g.as | 0,
              history: Array.isArray(g.history) ? g.history.slice(-200) : [] };
        if (G.phase === 'running') G.phase = 'paused'; // ao recarregar, volta pausado
      }
    } catch (e) { /* ignora */ }
  }

  /* ---------- Utilidades ---------- */
  function fmtTime(ms) {
    if (ms <= 0) return '0:00';
    if (ms < 10000) return (Math.floor(ms / 100) / 10).toFixed(1);   // décimos nos últimos 10s
    const s = Math.ceil(ms / 1000);
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }
  const isOT = () => G.q > QUARTERS;

  /* ---------- Seleção de equipes ---------- */
  function renderSetup() {
    const grid = $('#teamGrid');
    if (!grid.children.length) {
      NBL_TEAMS.forEach(t => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'tcard'; b.dataset.id = t.id;
        b.style.setProperty('--tc', t.c1);
        b.innerHTML = `<span class="lg"><img src="${t.logo}" alt=""></span>
          <span class="nm"><small>${t.day}</small><b>${t.nick}</b></span>
          <span class="sw"><i style="background:${t.c1}"></i><i style="background:${t.c2}"></i></span>`;
        b.addEventListener('click', () => pickTeam(t.id));
        grid.appendChild(b);
      });
    }
    const other = activeSlot === 'home' ? S.away : S.home;
    $$('.tcard', grid).forEach(b => {
      const id = b.dataset.id;
      const sel = id === S.home || id === S.away;
      const taken = id === other;
      b.classList.toggle('sel', id === S[activeSlot]);
      b.classList.toggle('taken', taken);
      b.disabled = taken;
      b.setAttribute('aria-pressed', String(id === S[activeSlot]));
      let tag = b.querySelector('.tag');
      if (sel && !tag) { tag = document.createElement('span'); tag.className = 'tag'; b.appendChild(tag); }
      if (tag) { if (sel) tag.textContent = id === S.home ? 'Mandante' : 'Visitante'; else tag.remove(); }
    });
    ['home', 'away'].forEach(side => {
      const el = $(side === 'home' ? '#slotHome' : '#slotAway');
      const t = teamById(S[side]);
      el.classList.toggle('active', activeSlot === side);
      el.classList.toggle('filled', !!t);
      $('img', el).src = t ? t.logo : '';
      $('.slot-name', el).textContent = t ? `${t.day} ${t.nick}` : 'Toque e escolha';
      $('.slot-clear', el).hidden = !t;
    });
    $('#pickHint').textContent = !S.home || !S.away
      ? `Escolhendo o ${activeSlot === 'home' ? 'mandante' : 'visitante'}. Um time não pode jogar contra si mesmo.`
      : 'Tudo pronto. Toque em um lado para trocar a equipe.';
    $('#btnStart').disabled = !(S.home && S.away && S.home !== S.away);
    $('#qMinSel').value = String(S.qMin);

    const rb = $('#resumeBanner');
    if (G && S.home && S.away) {
      const h = teamById(S.home), a = teamById(S.away);
      rb.hidden = false;
      rb.innerHTML = `<b>Continuar partida salva</b><br>${h.nick} ${G.hs} × ${G.as} ${a.nick} · ${phaseLabel()}`;
    } else rb.hidden = true;
  }
  function phaseLabel() {
    switch (G.phase) {
      case 'final': return 'encerrada';
      case 'tied': return 'empatada, aguardando prorrogação';
      case 'break': return `intervalo após Q${G.q}`;
      case 'ready': return 'ainda não iniciada';
      default: return isOT() ? 'prorrogação' : `quarto ${G.q}/${QUARTERS}`;
    }
  }
  function pickTeam(id) {
    const other = activeSlot === 'home' ? S.away : S.home;
    if (id === other) return;
    S[activeSlot] = S[activeSlot] === id ? null : id;
    if (S[activeSlot] && !other) activeSlot = activeSlot === 'home' ? 'away' : 'home';
    renderSetup(); save(true);
  }
  function bindSetup() {
    $$('.slot').forEach(el => {
      const side = el.dataset.slot;
      el.addEventListener('click', e => {
        if (e.target.closest('.slot-clear')) { S[side] = null; activeSlot = side; }
        else activeSlot = side;
        renderSetup(); save(true);
      });
      el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); el.click(); } });
    });
    $('#qMinSel').addEventListener('change', e => { S.qMin = +e.target.value; save(true); });
    $('#btnStart').addEventListener('click', async () => {
      if (!(S.home && S.away) || S.home === S.away) return;
      const hasProgress = G && (G.hs || G.as || G.phase !== 'ready');
      if (hasProgress && !(await confirmDlg('Começar nova partida?', 'A partida salva será substituída.', 'Nova partida'))) return;
      newGame(); showGame(); save(true);
    });
    $('#resumeBanner').addEventListener('click', showGame);
  }

  /* ---------- Placar: renderização ---------- */
  function applyTeam(sel, t) {
    const el = $(sel);
    el.style.setProperty('--tc', t.c1); el.style.setProperty('--tc2', t.c2);
    $('.tile img', el).src = t.logo; $('.tile img', el).alt = `${t.day} ${t.nick}`;
    $('.tday', el).textContent = t.day; $('.tnick', el).textContent = t.nick;
    $('.tnick', el).dataset.len = t.nick.length >= 11 ? 'l' : t.nick.length >= 7 ? 'm' : 's'; $('.tcode', el).textContent = t.code;
    el.setAttribute('aria-label', `Somar 1 ponto para ${t.day} ${t.nick}`);
  }
  function buildPips() {
    const p = $('#pips'); p.innerHTML = '';
    for (let i = 1; i <= QUARTERS; i++) p.appendChild(document.createElement('i'));
  }
  function renderPips() {
    $$('#pips i').forEach((el, idx) => {
      const n = idx + 1;
      el.className = '';
      if (isOT()) el.className = 'ot';
      else if (n < G.q || (n === G.q && ['break', 'tied', 'final'].includes(G.phase))) el.className = 'done';
      else if (n === G.q && G.phase !== 'ready') el.className = 'now';
    });
  }
  function renderScores(bump) {
    const h = teamById(S.home), a = teamById(S.away);
    $('#teamHome .tscore').textContent = G.hs; $('#teamAway .tscore').textContent = G.as;
    $('.teamctl[data-side=home] .pts').textContent = G.hs; $('.teamctl[data-side=away] .pts').textContent = G.as;
    if (bump) {
      const el = $(bump === 'home' ? '#teamHome .tscore' : '#teamAway .tscore');
      el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
    }
    const fin = G.phase === 'final';
    $('#teamHome').classList.toggle('win', fin && G.hs > G.as);
    $('#teamAway').classList.toggle('win', fin && G.as > G.hs);
    $('#teamHome').classList.toggle('lose', fin && G.hs < G.as);
    $('#teamAway').classList.toggle('lose', fin && G.as < G.hs);
    const rb = $('#resultBanner');
    if (fin) {
      const w = G.hs > G.as ? h : a;
      rb.hidden = false; rb.className = 'result';
      rb.textContent = `Vencedor: ${w.day} ${w.nick} · ${G.hs} × ${G.as}`;
    } else if (G.phase === 'tied') {
      rb.hidden = false; rb.className = 'result tie';
      rb.textContent = `Empate em ${G.hs} × ${G.as}. Inicie a prorrogação para decidir.`;
    } else rb.hidden = true;
    $('#btnUndo').disabled = !G.history.length;
  }
  function renderClock() {
    $('#timeText').textContent = fmtTime(G.remaining);
    $('#timeText').classList.toggle('low', G.remaining > 0 && G.remaining <= 10000 && G.phase !== 'ready');
  }
  function renderStatus() {
    const chip = $('#statusChip'), ph = G.phase;
    const map = { ready: ['Pronto', ''], running: ['Ao vivo', 'live'], paused: ['Pausado', 'pause'],
                  break: ['Intervalo', 'break'], tied: ['Empate', 'pause'], final: ['Encerrado', 'end'] };
    chip.textContent = map[ph][0]; chip.className = 'chip ' + map[ph][1];
    const q = $('#qLine');
    if (ph === 'final') q.innerHTML = 'Fim de jogo';
    else if (isOT()) q.innerHTML = `Prorrogação <b>${G.q - QUARTERS}</b>`;
    else if (ph === 'break') q.innerHTML = `Fim do Q${G.q} · <b>${G.q}/${QUARTERS}</b>`;
    else q.innerHTML = `Quarto <b>${G.q}/${QUARTERS}</b>`;

    const main = $('#btnMain');
    main.classList.remove('live');
    const labels = { ready: 'Iniciar partida', running: 'Pausar', paused: 'Retomar', break: `Iniciar Q${G.q + 1}`,
                     tied: 'Iniciar prorrogação', final: 'Jogar novamente' };
    main.textContent = labels[ph];
    main.classList.toggle('live', ph === 'running');
    const adj = ['ready', 'running', 'paused'].includes(ph);
    $('#btnMinus').disabled = !adj; $('#btnPlus').disabled = !adj;
    renderPips();
  }
  function renderAll() {
    const h = teamById(S.home), a = teamById(S.away);
    applyTeam('#teamHome', h); applyTeam('#teamAway', a);
    [['home', h], ['away', a]].forEach(([side, t]) => {
      const c = $(`.teamctl[data-side=${side}]`);
      $('.nm', c).textContent = `${t.day} ${t.nick}`; $('.mini img', c).src = t.logo;
    });
    $('#btnSound').textContent = 'Som: ' + (S.sound ? 'on' : 'off');
    renderScores(); renderClock(); renderStatus();
  }

  /* ---------- Cronômetro ---------- */
  function startRun() {
    unlockAudio();
    endAt = performance.now() + G.remaining;
    G.phase = 'running';
    requestWake();
    renderStatus(); save(true);
  }
  function pauseRun() {
    G.remaining = Math.max(0, endAt - performance.now());
    G.phase = 'paused';
    releaseWake();
    renderClock(); renderStatus(); save(true);
  }
  function endQuarter() {
    G.remaining = 0;
    if (G.q < QUARTERS) G.phase = 'break';
    else G.phase = G.hs === G.as ? 'tied' : 'final';
    releaseWake(); buzzer();
    renderClock(); renderScores(); renderStatus(); save(true);
  }
  function tick() {
    if (!G || G.phase !== 'running') return;
    const rem = Math.max(0, endAt - performance.now());
    G.remaining = rem;
    renderClock();
    if (rem <= 0) endQuarter(); else save(false);
  }
  async function mainAction() {
    switch (G.phase) {
      case 'ready': case 'paused': startRun(); break;
      case 'running': pauseRun(); break;
      case 'break': case 'tied':
        G.q += 1; G.remaining = qLenMs(); startRun(); renderClock(); break;
      case 'final': newGame(); renderAll(); save(true); break;
    }
  }
  function adjustTime(delta) {
    if (!['ready', 'running', 'paused'].includes(G.phase)) return;
    if (G.phase === 'running') {
      const rem = Math.min(qLenMs(), Math.max(0, endAt - performance.now() + delta));
      endAt = performance.now() + rem; G.remaining = rem;
    } else G.remaining = Math.min(qLenMs(), Math.max(0, G.remaining + delta));
    renderClock(); save(true);
    if (G.phase !== 'running' && G.remaining === 0 && G.phase === 'paused') endQuarter();
  }

  /* ---------- Pontuação ---------- */
  function addPoints(side, n) {
    if (!G) return;
    const key = side === 'home' ? 'hs' : 'as';
    const next = Math.max(0, G[key] + n);
    const applied = next - G[key];
    if (!applied) return;
    G[key] = next;
    G.history.push({ side, d: applied }); if (G.history.length > 200) G.history.shift();
    afterScoreChange(applied > 0 ? side : null);
  }
  function undo() {
    const last = G.history.pop();
    if (!last) return;
    G[last.side === 'home' ? 'hs' : 'as'] -= last.d;
    afterScoreChange(null);
  }
  function afterScoreChange(bump) {
    if (G.phase === 'final' || G.phase === 'tied') G.phase = G.hs === G.as ? 'tied' : 'final'; // corrige o resultado
    renderScores(bump); renderStatus(); save(true);
  }

  /* ---------- Som, tela ativa, tela cheia ---------- */
  function unlockAudio() {
    try { audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)(); if (audioCtx.state === 'suspended') audioCtx.resume(); } catch (e) {}
  }
  function buzzer() {
    if (!S.sound || !audioCtx) return;
    try {
      const o = audioCtx.createOscillator(), g = audioCtx.createGain(), t = audioCtx.currentTime;
      o.type = 'square'; o.frequency.value = 440; o.connect(g); g.connect(audioCtx.destination);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
      g.gain.setValueAtTime(0.25, t + 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
      o.start(t); o.stop(t + 0.92);
    } catch (e) {}
  }
  async function requestWake() { try { if ('wakeLock' in navigator && !wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); } } catch (e) {} }
  function releaseWake() { try { if (wakeLock) wakeLock.release(); } catch (e) {} wakeLock = null; }
  function toggleFullscreen() {
    const d = document, el = d.documentElement;
    const inFs = d.fullscreenElement || d.webkitFullscreenElement;
    if (!inFs) {
      const req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (req) Promise.resolve(req.call(el)).then(() => {
        try { screen.orientation.lock('landscape').catch(() => {}); } catch (e) {}
      }).catch(() => {});
      else document.body.classList.add('fs');           // iOS: modo transmissão sem API de tela cheia
    } else {
      (d.exitFullscreen || d.webkitExitFullscreen).call(d);
      try { screen.orientation.unlock(); } catch (e) {}
    }
    if (!(el.requestFullscreen || el.webkitRequestFullscreen)) document.body.classList.toggle('fs');
  }
  function syncFs() {
    const inFs = !!(document.fullscreenElement || document.webkitFullscreenElement);
    document.body.classList.toggle('fs', inFs);
    if (!inFs) document.body.classList.remove('show-panel');
    $('#btnFull').textContent = inFs ? 'Sair da tela cheia' : 'Tela cheia';
  }

  /* ---------- Diálogo de confirmação ---------- */
  function confirmDlg(title, text, okLabel) {
    return new Promise(res => {
      const d = $('#confirmDlg');
      $('#cdTitle').textContent = title; $('#cdText').textContent = text; $('#cdOk').textContent = okLabel || 'Confirmar';
      d.returnValue = 'cancel';
      d.addEventListener('close', () => res(d.returnValue === 'ok'), { once: true });
      d.showModal();
    });
  }

  /* ---------- Navegação ---------- */
  function showGame() {
    $('#screenSetup').hidden = true; $('#screenGame').hidden = false;
    renderAll(); window.scrollTo(0, 0);
  }
  function showSetup() {
    if (G && G.phase === 'running') pauseRun();
    $('#screenGame').hidden = true; $('#screenSetup').hidden = false;
    renderSetup(); window.scrollTo(0, 0);
  }

  function bindGame() {
    $('#teamHome').addEventListener('click', () => addPoints('home', 1));
    $('#teamAway').addEventListener('click', () => addPoints('away', 1));
    $$('.teamctl').forEach(c => $$('button[data-pts]', c).forEach(b =>
      b.addEventListener('click', () => addPoints(c.dataset.side, +b.dataset.pts))));
    $('#btnMain').addEventListener('click', mainAction);
    $('#btnUndo').addEventListener('click', undo);
    $('#btnMinus').addEventListener('click', () => adjustTime(-10000));
    $('#btnPlus').addEventListener('click', () => adjustTime(10000));
    $('#btnFull').addEventListener('click', toggleFullscreen);
    $('#btnSound').addEventListener('click', () => { S.sound = !S.sound; $('#btnSound').textContent = 'Som: ' + (S.sound ? 'on' : 'off'); if (S.sound) unlockAudio(); save(true); });
    $('#btnTeams').addEventListener('click', showSetup);
    $('#btnReset').addEventListener('click', async () => {
      if (await confirmDlg('Reiniciar partida?', 'Placar e cronômetro voltam ao início do 1º quarto. Os times continuam os mesmos.', 'Reiniciar')) {
        releaseWake(); newGame(); renderAll(); save(true);
      }
    });
    $('#btnPanelToggle').addEventListener('click', () => document.body.classList.toggle('show-panel'));
    document.addEventListener('fullscreenchange', syncFs);
    document.addEventListener('webkitfullscreenchange', syncFs);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') { tick(); if (G && G.phase === 'running') requestWake(); }
    });
    document.addEventListener('keydown', e => {
      if ($('#screenGame').hidden || e.target.closest('button,select,input,dialog')) return;
      if (e.code === 'Space') { e.preventDefault(); mainAction(); }
      else if (e.key === 'f' || e.key === 'F') toggleFullscreen();
      else if (e.key === 'z' || e.key === 'Z') undo();
    });
    window.addEventListener('beforeunload', () => save(true));
  }

  /* ---------- Início ---------- */
  function init() {
    load(); buildPips(); bindSetup(); bindGame();
    setInterval(tick, 50);
    if (S.home && S.away && G) showGame(); else renderSetup();
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  init();

  // exposto para testes
  window.__NBL = { get S() { return S; }, get G() { return G; } };
})();
