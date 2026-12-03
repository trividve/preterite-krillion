/* KRILLION · PRETÉRITO EDITION — UI, pixel scene, solo + PeerJS multiplayer */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const { TIERS, TIER, PROMPTS, SECONDS, METERS_PER_POINT, MAX_DEPTH } = KR;
  const N = PROMPTS.length;
  const PREFIX = 'krlpret-';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem('krlpret:' + k); return v == null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('krlpret:' + k, v); } catch (e) { /* ignore */ } }
  };

  /* ===================== sound ===================== */
  let actx = null, muted = store.get('mute', '0') === '1';
  function beep(f, d, type, when, vol) {
    if (muted) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator(), g = actx.createGain(), t0 = actx.currentTime + (when || 0);
      o.type = type || 'square'; o.frequency.value = f;
      g.gain.setValueAtTime(vol || 0.04, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
      o.connect(g); g.connect(actx.destination); o.start(t0); o.stop(t0 + d + 0.02);
    } catch (e) { /* no audio */ }
  }
  function jingle(rank) { // rank -1 = miss
    if (rank < 0) { beep(180, .25, 'sawtooth'); beep(120, .35, 'sawtooth', .18); return; }
    for (let i = 0; i <= rank; i++) beep(330 * Math.pow(1.26, i), .12, 'square', i * .09);
  }
  const muteBtn = $('#muteBtn');
  function paintMute() { muteBtn.classList.toggle('off', muted); }
  muteBtn.onclick = () => { muted = !muted; store.set('mute', muted ? '1' : '0'); paintMute(); beep(440, .08); };
  paintMute();

  /* ===================== pixel scene ===================== */
  const cv = $('#scene'), ctx = cv.getContext('2d');
  let PX = 3, W = 0, H = 0, tick = 0;
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  function lerpC(a, b, t) { t = Math.max(0, Math.min(1, t)); const A = hex(a), B = hex(b); return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',') + ')'; }
  function bands(y0, y1, c0, c1, step) {
    const span = Math.max(1, y1 - y0);
    for (let y = y0; y < y1; y += step) { ctx.fillStyle = lerpC(c0, c1, (y - y0) / span); ctx.fillRect(0, y, W, Math.min(step, y1 - y)); }
  }
  function sprite(rows, pal, x, y, flip) {
    const w = rows[0].length;
    for (let j = 0; j < rows.length; j++) for (let i = 0; i < w; i++) {
      const ch = rows[j][flip ? w - 1 - i : i]; if (ch === '.' || !pal[ch]) continue;
      ctx.fillStyle = pal[ch]; ctx.fillRect(Math.round(x) + i, Math.round(y) + j, 1, 1);
    }
  }
  const KRILL = ['.........rr.....', '..rr....rrrrr...', '.rrrrrrrrrrwkr..', 'rrdrrrrrrrrrrrr.', '.rrrdddddrrr.rr.', '..d.d.d.d.d.....', '...d.d.d.d......'];
  const KP = { r: '#ff4f5e', d: '#b81f3a', w: '#fff', k: '#111' };
  const BOAT = ['......f.........', '......fff.......', '......m.........', '....wwwmww......', '....wwwmww.ww...', '.hhhhhhhhhhhhhh.', '..hhhhhhhhhhhh..', '...hhhhhhhhhh...'];
  const BP = { f: '#ff3b4e', m: '#3b2a1e', w: '#eef6fb', h: '#1c2b3f' };
  const JELLY = ['..pppp..', '.pppppp.', 'pppppppp', '.p.pp.p.', '.p.pp.p.', '..p..p..'];
  const FISH = ['..cccc....c', '.cccccc..cc', 'cwkcccccccc', '.cccccc..cc', '..cccc....c'];
  const rnd = (() => { let s = 1234567; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; })();
  const clouds = Array.from({ length: 7 }, () => ({ x: rnd() * 220, y: 6 + rnd() * 70, w: 16 + Math.floor(rnd() * 20), s: 0.02 + rnd() * 0.05 }));
  const bubbles = Array.from({ length: 36 }, () => ({ x: rnd() * 300, y: rnd() * 400, s: 0.15 + rnd() * 0.4, z: rnd() }));
  const critters = Array.from({ length: 26 }, (_, i) => ({ x: rnd() * 300, wy: 20 + rnd() * 420, v: (rnd() * .3 + .08) * (rnd() < .5 ? -1 : 1), kind: i % 3 === 0 ? 'j' : (i % 3 === 1 ? 'f' : 'g'), ph: rnd() * 6 }));
  const scene = { mode: 'title', depth: 0 };

  function resize() {
    const vw = window.innerWidth, vh = window.innerHeight;
    PX = vw < 600 ? 3 : (vw < 1100 ? 4 : 5);
    W = Math.ceil(vw / PX); H = Math.ceil(vh / PX);
    cv.width = W; cv.height = H; cv.style.width = '100vw'; cv.style.height = '100vh';
    cv.style.height = (vh) + 'px';
  }
  function drawCloud(c) {
    const x = Math.round(c.x), y = Math.round(c.y), w = c.w;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x, y + 3, w, 3); ctx.fillRect(x + 3, y + 1, Math.floor(w * .45), 3); ctx.fillRect(x + Math.floor(w * .35), y, Math.floor(w * .3), 3); ctx.fillRect(x + Math.floor(w * .6), y + 2, Math.floor(w * .3), 3);
    ctx.fillStyle = '#d4ebf8'; ctx.fillRect(x + 1, y + 6, w - 2, 1);
  }
  function drawTitle() {
    const hz = Math.floor(H * 0.55);
    bands(0, hz, '#3f95d6', '#cde9f8', 3);
    // sun with pixel glow
    const sx = Math.floor(W * 0.8), sy = Math.floor(hz * 0.62);
    [[15, .10], [11, .16], [8, .28]].forEach(([r, a]) => { ctx.globalAlpha = a; ctx.fillStyle = '#fff6c0'; circle(sx, sy, r); });
    ctx.globalAlpha = 1; ctx.fillStyle = '#fff3a8'; circle(sx, sy, 6); ctx.fillStyle = '#ffe36a'; circle(sx, sy, 4);
    clouds.forEach(c => { c.x += c.s; if (c.x > W + 10) c.x = -c.w - 4; if (c.y < hz - 12) drawCloud(c); });
    // sea
    bands(hz - 1, H, '#1b5f94', '#030a16', 3);
    const wave = x => Math.round(Math.sin(x * 0.33 + tick * 0.22) * 0.9 + Math.sin(x * 0.11 - tick * 0.1) * 0.9);
    for (let x = 0; x < W; x++) {
      const o = wave(x);
      if (o < 0) { ctx.fillStyle = '#2878b4'; ctx.fillRect(x, hz + o, 1, 1 - o); }
      else if (o > 0) { ctx.fillStyle = '#cde9f8'; ctx.fillRect(x, hz, 1, o); }
      if ((x + tick) % 9 === 0) { ctx.fillStyle = '#7cc4f0'; ctx.fillRect(x, hz + o, 2, 1); }
      if ((x * 7 + tick) % 23 === 0) { ctx.fillStyle = 'rgba(124,196,240,.5)'; ctx.fillRect(x, hz + 5 + (x % 7), 3, 1); }
    }
    // boat
    const bob = Math.round(Math.sin(tick * 0.1));
    sprite(BOAT, BP, W * 0.3, hz - 7 + bob);
    // krill swim
    const kx = W * 0.62 + Math.sin(tick * 0.03) * W * 0.12, ky = hz + H * 0.1 + Math.sin(tick * 0.08) * 2;
    sprite(KRILL, KP, kx, ky, Math.cos(tick * 0.03) < 0);
    drawBubbles(0, 0.35, hz + 4);
  }
  function circle(cx, cy, r) {
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * .6) ctx.fillRect(cx + x, cy + y, 1, 1);
  }
  function drawBubbles(cam, speedMul, minY) {
    ctx.fillStyle = 'rgba(190,230,255,.55)';
    bubbles.forEach(b => {
      b.y -= b.s * speedMul * (0.6 + b.z); if (b.y < (minY || 0) - 4) { b.y = H + 4; b.x = rnd() * W; }
      const y = b.y; if (y < (minY || 0)) return;
      ctx.fillRect(Math.round(b.x % W), Math.round(y), b.z > .7 ? 2 : 1, b.z > .7 ? 2 : 1);
    });
  }
  function drawDive() {
    const d = scene.depth;
    const top = lerpC('#2a76b0', '#02060d', d / 900), bot = lerpC('#0a2e55', '#000104', (d + 400) / 1500);
    // bands interpolated between top/bot colours
    const rows = Math.ceil(H / 3);
    const tc = top.match(/\d+/g).map(Number), bc = bot.match(/\d+/g).map(Number);
    for (let r = 0; r < rows; r++) { const t = r / rows; ctx.fillStyle = 'rgb(' + tc.map((v, i) => Math.round(v + (bc[i] - v) * t)).join(',') + ')'; ctx.fillRect(0, r * 3, W, 3); }
    const cam = d / 5;
    // light shafts near the surface
    if (d < 700) { ctx.fillStyle = 'rgba(180,230,255,' + (0.07 * (1 - d / 700)) + ')'; for (let i = 0; i < 6; i++) { const x = (i * 37 + 10) % W; for (let y = 0; y < H * .8; y += 2) ctx.fillRect(x + Math.floor(y * .3), y, 5 + (i % 3) * 2, 2); } }
    // surface line at very start
    if (d < 120) { const sy = Math.round(-cam + 8); if (sy > -4) { ctx.fillStyle = '#9fd7f5'; ctx.fillRect(0, sy, W, 1); ctx.fillStyle = '#cde9f8'; ctx.fillRect(0, sy - 3, W, 3); } }
    // critters
    critters.forEach(c => {
      c.x += c.v; if (c.x > W + 14) c.x = -14; if (c.x < -14) c.x = W + 14;
      const y = c.wy - cam + (c.kind === 'j' ? Math.sin(tick * .1 + c.ph) * 2 : 0); if (y < -10 || y > H + 10) return;
      const deep = Math.min(1, (c.wy) / 420);
      if (c.kind === 'j') sprite(JELLY, { p: deep > .5 ? '#d96bff' : '#ff9bd0' }, c.x, y);
      else if (c.kind === 'f') sprite(FISH, { c: deep > .55 ? '#2a4a6a' : '#7fb9d9', w: '#fff', k: '#000' }, c.x, y, c.v < 0);
      else { ctx.fillStyle = deep > .4 ? '#7dfcff' : 'rgba(255,255,255,.35)'; ctx.fillRect(Math.round(c.x), Math.round(y), 1, 1); if (deep > .6 && (tick + c.ph * 10 | 0) % 14 < 7) ctx.fillRect(Math.round(c.x) + 1, Math.round(y), 1, 1); }
    });
    drawBubbles(cam, scene.sinking ? 4 : 1, 0);
    // our krill
    const ky = Math.round(62 / PX + Math.sin(tick * .12) * 1.5 + (scene.sinking ? 2 : 0));
    sprite(KRILL, KP, Math.round(W / 2 - 8), ky, false);
    if (scene.sinking) { ctx.fillStyle = 'rgba(190,230,255,.6)'; for (let i = 0; i < 4; i++) ctx.fillRect(Math.round(W / 2 - 6 + i * 3), ky - 3 - ((tick + i * 3) % 8), 1, 1); }
    // vignette darker at edges for depth
    ctx.fillStyle = 'rgba(0,0,0,' + (0.25 * Math.min(1, d / 1200)) + ')'; ctx.fillRect(0, 0, 3, H); ctx.fillRect(W - 3, 0, 3, H);
  }
  let lastFrame = 0;
  function loop(ts) {
    if (ts - lastFrame > 70) { lastFrame = ts; tick++; if (scene.mode === 'title') drawTitle(); else drawDive(); }
    requestAnimationFrame(loop);
  }
  window.addEventListener('resize', () => { resize(); placeMeter(scene.depth); });
  resize(); requestAnimationFrame(loop);

  const meter = $('#meter'), mk = $('#meterKrill');
  function placeMeter(d) { const h = meter.clientHeight - 10; mk.style.top = Math.max(0, Math.min(1, d / MAX_DEPTH)) * h + 'px'; $('#hudDepth').textContent = Math.round(d) + ' m'; }
  let sinkRaf = 0;
  function sinkTo(to, ms, done) {
    cancelAnimationFrame(sinkRaf);
    const from = scene.depth;
    if (to === from) { if (done) done(); return; }
    scene.sinking = true; const t0 = performance.now();
    (function step(now) {
      const t = Math.min(1, (now - t0) / ms), e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      scene.depth = from + (to - from) * e; placeMeter(scene.depth);
      if (t < 1) sinkRaf = requestAnimationFrame(step); else { scene.sinking = false; if (done) done(); }
    })(t0);
  }
  function setDepth(d) { cancelAnimationFrame(sinkRaf); scene.sinking = false; scene.depth = d; placeMeter(d); }

  /* ===================== screens ===================== */
  function show(id) {
    $$('.screen').forEach(s => s.classList.toggle('active', s.id === id));
    const inGame = ['prompt', 'reveal', 'final'].includes(id) || (id === 'lobby');
    const diving = ['prompt', 'reveal', 'final'].includes(id);
    $('#hud').classList.toggle('hidden', !diving);
    $('#meter').classList.toggle('hidden', !diving);
    scene.mode = diving ? 'dive' : 'title';
    if (!diving) setDepth(0);
    if (diving) placeMeter(scene.depth);
    const sc = $('#' + id + ' .scroll'); if (sc) sc.scrollTop = 0;
    return inGame;
  }
  $$('[data-go]').forEach(b => b.addEventListener('click', () => { if (G.mode !== 'solo' || G.phase === 'done') cleanupGame(); show(b.dataset.go); refreshBest(); }));

  /* tier table + answer key */
  $('#tierTable').innerHTML = TIERS.map(t => '<tr><td><i style="background:' + t.color + '"></i>' + t.name + '</td><td>' + t.pts + ' pts · ' + t.pts * METERS_PER_POINT + ' m</td></tr>').join('');
  function keyHTML() {
    return PROMPTS.map((p, i) => '<div class="kp"><div class="kh">' + (i + 1) + '. ' + esc(p.text) + '</div>' +
      TIERS.slice().reverse().map(t => {
        const es = p.entries.filter(e => e.tier === t.k); if (!es.length) return '';
        return '<div class="kt"><b style="color:' + t.color + '">' + t.name + ' ' + t.pts + '</b>' + es.map(e => esc(e.form)).join(', ') + '</div>';
      }).join('') + '</div>').join('');
  }
  const keyHTMLStr = keyHTML();
  $$('.keybody').forEach(el => { el.innerHTML = keyHTMLStr; });
  $('#btnHow').onclick = () => show('howto');
  $('#btnKey').onclick = () => show('keyscreen');
  function refreshBest() { const b = +store.get('best', 0); $('#bestLine').textContent = 'PRETÉRITO DIVE · BEST: ' + (b ? b + ' PTS · ' + b * METERS_PER_POINT + ' M' : '—'); }
  refreshBest();

  /* ===================== game core ===================== */
  const G = { mode: 'solo', phase: 'idle', round: 0, total: 0, res: [], locked: false, deadline: 0, timer: 0 };
  const ans = $('#ans');
  function resetGame(mode) { G.mode = mode; G.phase = 'play'; G.round = 0; G.total = 0; G.res = []; G.locked = false; setDepth(0); }

  function buildSegs() { $('#tSegs').innerHTML = '<i></i>'.repeat(SECONDS); }
  buildSegs();
  function paintTimer() {
    const left = Math.max(0, G.deadline - Date.now()), s = Math.ceil(left / 1000);
    $$('#tSegs i').forEach((el, i) => el.classList.toggle('off', i >= s));
    $('#tSegs').classList.toggle('low', s <= 7); $('#tNum').classList.toggle('low', s <= 7); $('#tNum').textContent = s;
    if (left <= 0) { clearInterval(G.timer); submit(true); }
    else if (s <= 5 && s !== paintTimer.last) { paintTimer.last = s; beep(660, .05, 'square', 0, .025); }
  }
  function beginRound(i, dur) {
    G.round = i; G.locked = false; G.phase = 'play';
    const p = PROMPTS[i];
    $('#pTag').textContent = (i + 1) + '/' + N + ' · ' + p.tag; $('#pText').textContent = p.text; $('#pHint').textContent = p.hint;
    ans.value = ''; ans.disabled = false; $('#btnDive').disabled = false; $('#waitMsg').classList.add('hidden');
    $('#hudRound').textContent = (i + 1) + '/' + N; $('#hudScore').textContent = G.total;
    show('prompt'); placeMeter(scene.depth);
    G.deadline = Date.now() + dur * 1000; paintTimer.last = -1; clearInterval(G.timer); G.timer = setInterval(paintTimer, 100); paintTimer();
    if (!/Mobi|Android|iPhone|iPad/.test(navigator.userAgent)) ans.focus(); else setTimeout(() => ans.focus(), 50);
  }
  $('#ansForm').addEventListener('submit', e => { e.preventDefault(); submit(false); });
  $$('#accents button').forEach(b => b.addEventListener('mousedown', e => e.preventDefault()));
  $$('#accents button').forEach(b => b.addEventListener('click', () => {
    const s = ans.selectionStart == null ? ans.value.length : ans.selectionStart, e = ans.selectionEnd == null ? s : ans.selectionEnd;
    ans.value = ans.value.slice(0, s) + b.textContent + ans.value.slice(e); ans.focus(); const c = s + 1; try { ans.setSelectionRange(c, c); } catch (x) { /* */ }
  }));

  function submit(auto) {
    if (G.locked || G.phase !== 'play') return;
    G.locked = true; clearInterval(G.timer); ans.disabled = true; $('#btnDive').disabled = true; ans.blur();
    const text = ans.value;
    if (G.mode === 'solo') {
      const r = KR.scoreRound(G.round, [{ id: 'me', text }], 1)[0];
      reveal({ text, row: r, solo: true });
    } else if (G.mode === 'host') {
      mp.hostAnswer(G.round, text);
      waitMsg('LOCKED IN — waiting for the room…');
    } else {
      mp.send({ t: 'ans', i: G.round, text });
      waitMsg('LOCKED IN — waiting for the room…');
    }
  }
  function waitMsg(t) { const w = $('#waitMsg'); w.textContent = t; w.classList.remove('hidden'); }

  /* ----- reveal ----- */
  let nextTimer = 0, nextAt = 0;
  function reveal(o) {
    // o: {text, row:{ok,tier,pts,bonus}, board?:rows, nextIn?, solo}
    const i = G.round, row = o.row, lk = KR.lookup(i, o.text);
    G.phase = 'reveal';
    const t = row.ok ? TIER[row.tier] : null, pts = row.ok ? row.pts : 0, gain = pts * METERS_PER_POINT;
    const from = G.total * METERS_PER_POINT; G.total += pts;
    G.res.push({ tier: t ? t.k : null, pts, text: o.text.trim(), bonus: !!row.bonus, form: lk.entry ? lk.entry.form : '' });
    setDepth(from);
    show('reveal');
    const tb = $('#rTier'); tb.textContent = t ? t.name : (lk.status === 'empty' ? 'TOO SLOW' : 'NOT QUITE');
    tb.style.background = t ? t.color : '#5a6b82'; tb.style.color = '#06101c';
    tb.style.animation = 'none'; void tb.offsetWidth; tb.style.animation = '';
    $('#rPts').textContent = '+' + pts; $('#rDepth').textContent = t ? '↓ ' + gain + ' m' + (row.bonus ? '  ·  ★ UNIQUE: +1 TIER' : '') : 'no dive — you float';
    $('#rYou').textContent = o.text.trim() || '(nothing)';
    let note;
    if (lk.status === 'ok') {
      note = lk.entry.note + (lk.entry.form.toLowerCase() !== o.text.trim().toLowerCase().replace(/^(yo|tú|tu|él|el|ella|usted|ellos|ellas|ustedes|nosotros|vosotros) /, '') ? '  ✎ Accented form: ' + lk.entry.form : '');
      if (row.bonus) note += '  ★ Nobody else typed this, so it moved up one tier (' + TIER[lk.entry.tier].name + ' → ' + t.name + ').';
    } else if (lk.status === 'elsewhere') {
      const e = lk.other; note = '“' + e.form + '” is a real preterite form (' + e.inf + ', ' + (KR.PERSON[e.person] || '') + ') — but it doesn’t fit THIS prompt. ' + PROMPTS[i].rule;
    } else if (lk.status === 'empty') note = 'Time ran out with nothing typed. ' + PROMPTS[i].rule;
    else note = 'That’s not in our answer key for this prompt. ' + PROMPTS[i].rule;
    $('#rNote').textContent = note;
    const deeper = PROMPTS[i].entries.filter(e => e.pts > pts).length;
    const ex = PROMPTS[i].entries.find(e => e.tier === 'plank');
    $('#rMore').textContent = !row.ok ? (ex ? 'e.g. ' + ex.form + ' (' + ex.inf + ') would have been Plankton.' : '') : (deeper ? deeper + ' answers in the key sink deeper than this one.' : 'You hit the very bottom tier. One in a Krillion!');
    $('#hudScore').textContent = G.total;
    jingle(t ? t.rank : -1);
    // board
    const bd = $('#rBoard');
    if (o.board) { bd.classList.remove('hidden'); bd.innerHTML = boardHTML(o.board, true); } else bd.classList.add('hidden');
    sinkTo(G.total * METERS_PER_POINT, 1800);
    // next controls
    const last = G.round >= N - 1, nb = $('#btnNext'); clearInterval(nextTimer);
    $('#rWait').textContent = '';
    if (o.solo) { nb.classList.remove('hidden'); nb.disabled = false; nb.textContent = last ? 'SEE RESULTS ▼' : 'NEXT PROMPT ▼'; }
    else if (G.mode === 'host') { nb.classList.remove('hidden'); nb.disabled = false; nb.textContent = (last ? 'FINAL STANDINGS' : 'NEXT PROMPT') + ' ▼'; startCountdown(o.nextIn || 10, last); }
    else { nb.classList.add('hidden'); startCountdown(o.nextIn || 10, last); }
  }
  function startCountdown(sec, last) {
    nextAt = Date.now() + sec * 1000;
    const paint = () => { const s = Math.max(0, Math.ceil((nextAt - Date.now()) / 1000)); $('#rWait').textContent = (last ? 'Final standings' : 'Next dive') + ' in ' + s + 's…'; if (s <= 0) clearInterval(nextTimer); };
    clearInterval(nextTimer); nextTimer = setInterval(paint, 250); paint();
  }
  $('#btnNext').onclick = () => {
    if (G.mode === 'solo') { if (G.round >= N - 1) finish(); else { beginRound(G.round + 1, SECONDS); } }
    else if (G.mode === 'host') mp.hostAdvance();
  };
  function boardHTML(rows, gain) {
    const sorted = rows.slice().sort((a, b) => b.total - a.total);
    return sorted.map((r, k) => {
      const t = r.tier ? TIER[r.tier] : null;
      return '<div class="brow' + (r.me ? ' me' : '') + (r.connected === false ? ' off' : '') + '"><span class="rk">' + (k + 1) + '</span><span class="nm">' + esc(r.name) + (r.connected === false ? ' (left)' : '') +
        (gain ? '<small>' + (r.text ? esc(r.text) : '—') + (t ? ' · ' + t.name : '') + (r.bonus ? ' ★' : '') + '</small>' : '') + '</span>' +
        (gain ? '<span class="gain" style="color:' + (t ? t.color : '#7d9bbd') + '">+' + (r.pts || 0) + '</span>' : '<span></span>') + '<span class="tot">' + r.total + '</span></div>';
    }).join('');
  }

  /* ----- final ----- */
  function finish(finalRows) {
    G.phase = 'done'; clearInterval(nextTimer); clearInterval(G.timer);
    show('final');
    const total = G.total, depth = total * METERS_PER_POINT;
    $('#fPts').textContent = total; $('#fDepth').textContent = '↓ ' + depth + ' m';
    $('#fRows').innerHTML = G.res.map((r, i) => {
      const t = r.tier ? TIER[r.tier] : null;
      return '<div class="frow"><span class="sq" style="background:' + (t ? t.color : '#333') + '"></span><span class="fr">' + (i + 1) + '. ' + (t ? t.name : 'MISS') + ' — ' + esc(r.text || '—') + (r.bonus ? ' ★' : '') + '</span><span class="fp" style="color:' + (t ? t.color : '#7d9bbd') + '">+' + r.pts + '</span></div>';
    }).join('');
    if (G.mode === 'solo') {
      const prev = +store.get('best', 0);
      if (total > prev) { store.set('best', total); $('#fBest').textContent = prev ? '★ NEW PERSONAL BEST! (was ' + prev + ')' : '★ FIRST DIVE — BEST SAVED'; } else $('#fBest').textContent = 'Best: ' + prev + ' pts';
      $('#fBoard').classList.add('hidden');
    } else {
      $('#fBest').textContent = '';
      $('#fBoard').classList.remove('hidden'); $('#fBoard').innerHTML = '<div class="h3">FINAL STANDINGS</div>' + boardHTML(finalRows || [], false);
      const me = (finalRows || []).slice().sort((a, b) => b.total - a.total).findIndex(r => r.me);
      if (me >= 0) $('#fBest').textContent = 'You placed #' + (me + 1) + ' of ' + finalRows.length;
    }
    const sq = G.res.map(r => r.tier ? TIER[r.tier].sq : '⬛').join('');
    const url = location.origin + location.pathname;
    const txt = 'KRILLION · PRETÉRITO EDITION 🦐\n' + sq + '\n' + total + ' pts · ↓' + depth + ' m' + (G.mode !== 'solo' ? ' · multiplayer' : '') + '\n' + url;
    $('#shareText').textContent = txt; $('#copyMsg').textContent = '';
    $('#btnAgain').textContent = G.mode === 'solo' ? 'DIVE AGAIN' : 'SOLO DIVE';
    setDepth(depth);
    jingle(total >= 350 ? 4 : 2);
  }
  $('#btnCopy').onclick = async () => {
    const txt = $('#shareText').textContent;
    try { await navigator.clipboard.writeText(txt); $('#copyMsg').textContent = 'Copied! Paste it anywhere.'; }
    catch (e) { const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); $('#copyMsg').textContent = 'Copied!'; } catch (x) { $('#copyMsg').textContent = 'Select the text above and copy it manually.'; } ta.remove(); }
  };
  $('#btnAgain').onclick = () => { cleanupGame(); startSolo(); };

  function startSolo() { cleanupGame(); resetGame('solo'); beginRound(0, SECONDS); }
  $('#btnBegin').onclick = () => { beep(330, .1); startSolo(); };

  function cleanupGame() { clearInterval(G.timer); clearInterval(nextTimer); mp.leave(true); G.phase = 'idle'; G.mode = 'solo'; }

  /* ===================== multiplayer (PeerJS) ===================== */
  const mpMsg = $('#mpMsg');
  let peerLoad = null;
  function loadPeer() {
    if (window.Peer) return Promise.resolve();
    if (peerLoad) return peerLoad;
    const srcs = ['https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js', 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js'];
    peerLoad = new Promise((res, rej) => {
      let k = 0; (function next() {
        if (k >= srcs.length) { peerLoad = null; return rej(new Error('PeerJS failed to load')); }
        const s = document.createElement('script'); s.src = srcs[k++]; s.onload = () => (window.Peer ? res() : next()); s.onerror = next; document.head.appendChild(s);
      })();
    });
    return peerLoad;
  }
  const mp = {
    role: null, peer: null, conn: null, code: '', players: [], conns: {}, phase: 'idle', round: 0, myId: '', roundTimer: 0, advTimer: 0, left: false,
    send(m) { try { if (this.conn && this.conn.open) this.conn.send(m); } catch (e) { /* */ } },
    bcast(m) { Object.values(this.conns).forEach(c => { try { if (c.open) c.send(m); } catch (e) { /* */ } }); },
    leave(silent) {
      this.left = true;
      clearTimeout(this.roundTimer); clearTimeout(this.advTimer);
      try { if (this.role === 'host') this.bcast({ t: 'bye' }); else if (this.conn) this.send({ t: 'leave' }); } catch (e) { /* */ }
      setTimeout(((p) => () => { try { p && p.destroy(); } catch (e) { /* */ } })(this.peer), 150);
      this.peer = null; this.conn = null; this.conns = {}; this.players = []; this.role = null; this.phase = 'idle'; this.code = '';
    },
    pub() { return this.players.map(p => ({ id: p.id, name: p.name, connected: p.connected, host: !!p.host })); },
    // ---- host ----
    hostAnswer(i, text) { const p = this.players.find(x => x.host); if (p && this.phase === 'q' && i === this.round && !p.answered) { p.answered = true; p.text = String(text || '').slice(0, 40); this.progress(); this.checkAll(); } },
    progress() { const act = this.players.filter(p => p.connected); const n = act.filter(p => p.answered).length; this.bcast({ t: 'prog', i: this.round, n, m: act.length }); if (G.mode === 'host' && G.phase === 'play' && G.locked) waitMsg('LOCKED IN — ' + n + '/' + act.length + ' answered'); },
    checkAll() { if (this.phase === 'q' && this.players.filter(p => p.connected).every(p => p.answered)) this.closeRound(); },
    hostBegin(i) {
      this.round = i; this.phase = 'q'; this.players.forEach(p => { p.answered = false; p.text = ''; });
      this.bcast({ t: 'q', i, dur: SECONDS }); beginRound(i, SECONDS);
      clearTimeout(this.roundTimer); this.roundTimer = setTimeout(() => this.closeRound(), (SECONDS + 2.5) * 1000);
    },
    closeRound() {
      if (this.phase !== 'q') return; this.phase = 'res'; clearTimeout(this.roundTimer);
      const present = this.players.filter(p => p.connected || p.answered);
      const roomSize = this.players.filter(p => p.connected).length;
      const res = KR.scoreRound(this.round, present.map(p => ({ id: p.id, text: p.text })), roomSize);
      res.forEach(r => { const p = this.players.find(x => x.id === r.id); p.score += r.pts; p.last = r; });
      const rows = this.players.map(p => { const r = res.find(x => x.id === p.id) || { ok: false, pts: 0 }; return { id: p.id, name: p.name, connected: p.connected, text: p.text || '', ok: !!r.ok, tier: r.ok ? r.tier : null, pts: r.pts || 0, bonus: !!r.bonus, total: p.score }; });
      const last = this.round >= N - 1, nextIn = 11;
      this.bcast({ t: 'res', i: this.round, rows, nextIn, last });
      const me = rows.find(r => r.id === this.myId);
      reveal({ text: me.text, row: me, board: rows.map(r => Object.assign({ me: r.id === this.myId }, r)), nextIn });
      clearTimeout(this.advTimer); this.advTimer = setTimeout(() => this.hostAdvance(), nextIn * 1000);
    },
    hostAdvance() {
      if (this.phase !== 'res') return; clearTimeout(this.advTimer);
      if (this.round >= N - 1) {
        this.phase = 'done';
        const rows = this.players.map(p => ({ id: p.id, name: p.name, connected: p.connected, total: p.score }));
        this.bcast({ t: 'final', rows }); finish(rows.map(r => Object.assign({ me: r.id === this.myId }, r)));
      } else this.hostBegin(this.round + 1);
    },
    onHostMsg(conn, m) {
      if (!m || typeof m !== 'object') return;
      let p = this.players.find(x => x.id === conn.peer);
      if (m.t === 'join') {
        if (p) return;
        if (this.phase !== 'lobby') { conn.send({ t: 'reject', why: 'That dive has already started. Wait for the next one.' }); setTimeout(() => conn.close(), 400); return; }
        if (this.players.length >= 12) { conn.send({ t: 'reject', why: 'Room is full (12 players).' }); setTimeout(() => conn.close(), 400); return; }
        let name = String(m.name || 'krill').replace(/[<>]/g, '').trim().slice(0, 14) || 'krill', base = name, n = 2;
        while (this.players.some(x => x.name.toLowerCase() === name.toLowerCase())) name = base.slice(0, 12) + n++;
        this.players.push({ id: conn.peer, name, score: 0, connected: true, answered: false, text: '' }); this.conns[conn.peer] = conn;
        conn.send({ t: 'welcome', id: conn.peer, code: this.code }); this.lobbyUpdate();
      } else if (m.t === 'ans' && p) {
        if (this.phase === 'q' && m.i === this.round && !p.answered) { p.answered = true; p.text = String(m.text == null ? '' : m.text).slice(0, 40); this.progress(); this.checkAll(); }
      } else if (m.t === 'leave') this.drop(conn.peer);
    },
    drop(id) {
      const p = this.players.find(x => x.id === id); if (!p || !p.connected) return;
      p.connected = false; delete this.conns[id];
      if (this.phase === 'lobby') this.players = this.players.filter(x => x.id !== id);
      this.lobbyUpdate(); if (this.phase === 'q') { this.progress(); this.checkAll(); }
    },
    lobbyUpdate() { this.bcast({ t: 'lobby', players: this.pub() }); renderLobby(this.pub()); },
    // ---- client ----
    onClientMsg(m) {
      if (!m || typeof m !== 'object') return;
      switch (m.t) {
        case 'welcome': this.myId = m.id; this.code = m.code; $('#roomCode').textContent = m.code; show('lobby'); setLobbyRole(); break;
        case 'lobby': renderLobby(m.players); break;
        case 'reject': clearTimeout(this.joinTO); mpMsg.className = 'msg err'; mpMsg.textContent = m.why; this.left = true; break;
        case 'q': if (this.phase !== 'play') { this.phase = 'play'; resetGame('client'); } this.round = m.i; beginRound(m.i, m.dur || SECONDS); break;
        case 'prog': if (G.locked && G.phase === 'play') waitMsg('LOCKED IN — ' + m.n + '/' + m.m + ' answered'); break;
        case 'res': { G.phase = 'play'; const me = m.rows.find(r => r.id === this.myId) || { ok: false, pts: 0, text: '' };
          if (G.round !== m.i) G.round = m.i; G.locked = true;
          reveal({ text: me.text, row: me, board: m.rows.map(r => Object.assign({ me: r.id === this.myId }, r)), nextIn: m.nextIn }); break; }
        case 'final': finish(m.rows.map(r => Object.assign({ me: r.id === this.myId }, r))); this.phase = 'done'; break;
        case 'bye': if (G.phase !== 'done') overlay('The host left the room.'); break;
      }
    }
  };

  function setLobbyRole() {
    const host = mp.role === 'host';
    $('#btnStart').classList.toggle('hidden', !host);
    $('#lobbyMsg').textContent = host ? 'Share the code or invite link. You need at least 2 players to start.' : 'Waiting for the host to start the dive…';
    $('#lobbyMsg').className = 'msg';
  }
  function renderLobby(players) {
    $('#lobbyPlayers').innerHTML = players.map(p => '<div class="pl' + (p.id === mp.myId ? ' me' : '') + (p.connected ? '' : ' off') + '"><span>' + esc(p.name) + '</span><span class="tag">' + (p.host ? 'HOST' : (p.id === mp.myId ? 'YOU' : '')) + '</span></div>').join('');
    if (mp.role === 'host') { const n = players.filter(p => p.connected).length; $('#btnStart').disabled = n < 2; $('#btnStart').textContent = n < 2 ? 'WAITING FOR PLAYERS…' : 'START DIVE (' + n + ')'; }
  }
  function overlay(msg) { clearInterval(G.timer); clearInterval(nextTimer); $('#ovMsg').textContent = msg; $('#overlay').classList.remove('hidden'); }
  $('#ovBtn').onclick = () => { $('#overlay').classList.add('hidden'); cleanupGame(); show('title'); };

  $('#btnMP').onclick = () => { mpMsg.textContent = ''; mpMsg.className = 'msg'; $('#mpName').value = store.get('name', ''); show('mpmenu'); loadPeer().catch(() => {}); };
  function myName() { const n = $('#mpName').value.trim().replace(/[<>]/g, ''); if (!n) { mpMsg.className = 'msg err'; mpMsg.textContent = 'Pick a nickname first.'; $('#mpName').focus(); return null; } store.set('name', n); return n; }
  const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const newCode = () => Array.from({ length: 4 }, () => ALPHA[Math.floor(Math.random() * ALPHA.length)]).join('');
  function peerErr(err) {
    const t = err && err.type;
    if (t === 'peer-unavailable') return 'Room not found. Check the code (and that the host is still waiting).';
    if (t === 'network' || t === 'server-error' || t === 'socket-error' || t === 'socket-closed') return 'Can’t reach the matchmaking server (PeerJS cloud). Check your connection — school networks sometimes block this.';
    if (t === 'webrtc') return 'WebRTC connection failed. Your network may block peer-to-peer connections.';
    return 'Connection problem' + (t ? ' (' + t + ')' : '') + '.';
  }
  function status(t, err) { mpMsg.className = 'msg' + (err ? ' err' : ''); mpMsg.textContent = t; }

  $('#btnHost').onclick = async () => {
    const name = myName(); if (!name) return;
    status('Opening room…'); $('#btnHost').disabled = true;
    try { await loadPeer(); } catch (e) { status('Multiplayer needs internet (could not load PeerJS).', true); $('#btnHost').disabled = false; return; }
    cleanupGame(); mp.left = false; mp.role = 'host';
    let tries = 0;
    const open = () => {
      const code = newCode(); const peer = new Peer(PREFIX + code); let opened = false;
      peer.on('open', id => {
        opened = true; mp.peer = peer; mp.code = code; mp.myId = id; mp.phase = 'lobby';
        mp.players = [{ id, name, score: 0, connected: true, answered: false, text: '', host: true }]; mp.conns = {};
        $('#roomCode').textContent = code; show('lobby'); setLobbyRole(); renderLobby(mp.pub()); $('#btnHost').disabled = false; status('');
      });
      peer.on('connection', conn => {
        conn.on('data', m => mp.onHostMsg(conn, m));
        conn.on('close', () => mp.drop(conn.peer)); conn.on('error', () => mp.drop(conn.peer));
      });
      peer.on('disconnected', () => { if (!mp.left) { try { peer.reconnect(); } catch (e) { /* */ } } });
      peer.on('error', err => {
        if (!opened && err && err.type === 'unavailable-id' && tries++ < 6) { try { peer.destroy(); } catch (e) { /* */ } return open(); }
        if (!opened) { status(peerErr(err), true); $('#btnHost').disabled = false; try { peer.destroy(); } catch (e) { /* */ } mp.role = null; }
        else if (G.phase !== 'done' && !mp.left && err && err.type !== 'peer-unavailable') { /* keep running; players may still be connected */ }
      });
    };
    open();
  };
  $('#btnStart').onclick = () => {
    if (mp.role !== 'host' || mp.phase !== 'lobby') return;
    if (mp.players.filter(p => p.connected).length < 2) return;
    mp.players = mp.players.filter(p => p.connected); // drop anyone who left
    resetGame('host'); mp.hostBegin(0);
  };
  $('#btnJoin').onclick = async () => {
    const name = myName(); if (!name) return;
    const code = $('#mpCode').value.trim().toUpperCase().replace(/[^A-Z]/g, '');
    if (code.length !== 4) { status('Enter the 4-letter room code.', true); return; }
    status('Connecting…'); $('#btnJoin').disabled = true;
    try { await loadPeer(); } catch (e) { status('Multiplayer needs internet (could not load PeerJS).', true); $('#btnJoin').disabled = false; return; }
    cleanupGame(); mp.left = false; mp.role = 'client'; mp.phase = 'lobby';
    const peer = new Peer(); mp.peer = peer; let joined = false, rejected = false;
    const fail = (t) => { if (joined || rejected) return; clearTimeout(mp.joinTO); status(t, true); $('#btnJoin').disabled = false; try { peer.destroy(); } catch (e) { /* */ } mp.role = null; mp.peer = null; mp.conn = null; };
    mp.joinTO = setTimeout(() => fail('No answer from that room. The host may have left, or WebRTC is blocked on this network.'), 15000);
    peer.on('open', () => {
      const conn = peer.connect(PREFIX + code, { reliable: true }); mp.conn = conn;
      conn.on('open', () => { conn.send({ t: 'join', name }); });
      conn.on('data', m => { if (m && m.t === 'welcome') { joined = true; clearTimeout(mp.joinTO); $('#btnJoin').disabled = false; status(''); } if (m && m.t === 'reject') { rejected = true; clearTimeout(mp.joinTO); status(m.why, true); $('#btnJoin').disabled = false; try { peer.destroy(); } catch (e) { /* */ } mp.role = null; return; } mp.onClientMsg(m); });
      conn.on('close', () => { if (!joined) return fail('Could not join that room.'); if (!mp.left && G.phase !== 'done') overlay(mp.phase === 'lobby' && $('#lobby').classList.contains('active') ? 'The host closed the room.' : 'Lost connection to the host. Your score so far is not saved.'); });
      conn.on('error', () => { if (!joined) fail('Connection to the room failed.'); });
    });
    peer.on('error', err => { if (!joined) fail(peerErr(err)); else if (!mp.left && G.phase !== 'done') overlay('Connection problem: ' + peerErr(err)); });
    peer.on('disconnected', () => { try { peer.reconnect(); } catch (e) { /* */ } });
  };
  $('#btnLeaveLobby').onclick = () => { cleanupGame(); show('mpmenu'); status(''); };
  $('#btnCopyLink').onclick = async () => {
    if (!mp.code) return; const link = location.origin + location.pathname + '?room=' + mp.code;
    try { await navigator.clipboard.writeText(link); $('#lobbyMsg').textContent = 'Invite link copied!'; } catch (e) { $('#lobbyMsg').textContent = link; }
  };
  $('#mpCode').addEventListener('input', e => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, ''); });
  window.addEventListener('beforeunload', () => { try { if (mp.role) mp.leave(true); } catch (e) { /* */ } });

  // invite link
  const q = new URLSearchParams(location.search).get('room');
  if (q) { $('#mpName').value = store.get('name', ''); $('#mpCode').value = q.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4); show('mpmenu'); loadPeer().catch(() => {}); }

  // debug hooks for screenshots/tests (no effect on normal play)
  window.__krillion = { G, mp, scene, show, beginRound, reveal, finish, startSolo };
})();
