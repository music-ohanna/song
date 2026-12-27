const { SONGS, build } = Sungga;
const $ = s => document.querySelector(s);
const NAMES = ['입당', '봉헌', '성체', '파견'];
const KEY = 'sungga-v1';
let slots = NAMES.map((_, i) => ({ num: [102, 99, 101, 484][i], tr: 0, speed: 100, verses: 0 }));
try { const s = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(s) && s.length === 4) slots = s; } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(slots)); } catch (e) {} };

const titleOf = n => SONGS[n] ? SONGS[n].title : '';
const has = n => !!SONGS[n];
const bpmOf = s => (SONGS[s.num] || { bpm: 100 }).bpm;
const versesOf = s => s.verses || (SONGS[s.num] ? SONGS[s.num].verses : 1);

/* 오르간 소리: 녹음을 쓰지 않고 그 자리에서 합성 */
let ac, out, room, wave, waveB, play = null;
function audio() {
  if (ac) return;
  if (navigator.audioSession) try { navigator.audioSession.type = 'playback'; } catch (e) {}
  ac = new (window.AudioContext || window.webkitAudioContext)();
  const mk = a => ac.createPeriodicWave(new Float32Array(a.length), new Float32Array(a));
  wave = mk([0, 1, .6, .22, .3, .06, .1, 0, .1]); waveB = mk([0, 1, .75, .15, .2]);
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(ac.destination);
  const n = ac.sampleRate * 1.8, ir = ac.createBuffer(2, n, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const x = ir.getChannelData(c); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); }
  room = ac.createConvolver(); room.buffer = ir; const wet = ac.createGain(); wet.gain.value = .22; room.connect(wet); wet.connect(comp);
  out = comp;
  // 전화가 오거나 다른 앱에 다녀와서 소리가 멈추면 다시 켠다
  ac.onstatechange = () => { if (play && ac.state !== 'running' && !document.hidden) ac.resume().catch(() => {}); };
}
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
function note(e, when, dur, P) {
  const g = ac.createGain(), peak = e.v === 'S' ? .13 : e.v === 'B' ? .12 : .075, end = when + Math.max(.06, dur - .04);
  g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(peak, when + .035);
  g.gain.setValueAtTime(peak, Math.max(when + .036, end)); g.gain.linearRampToValueAtTime(0, Math.max(when + .037, end) + .12);
  g.connect(P.bus);
  const o = ac.createOscillator(); o.setPeriodicWave(e.v === 'B' ? waveB : wave); o.frequency.value = hz(e.m + P.tr); o.connect(g);
  o.start(when); o.stop(end + .2);
  const rec = { o, m: e.m }; const live = P.live; live.add(rec); o.onended = () => { live.delete(rec); g.disconnect(); };
}
function start(slot, from) {
  audio(); ac.resume();
  const song = build(slot.num, versesOf(slot));
  const bus = ac.createGain(); bus.connect(out); bus.connect(room);
  const P = play = { song, bus, live: new Set(), tr: slot.tr, speed: slot.speed / 100, i: 0, pos: 0, time: ac.currentTime + .15, map: [], fading: false };
  P.map.push({ time: P.time, pos: 0, speed: P.speed });
  requestAnimationFrame(() => bounce(P));
  P.cueT = setInterval(() => cue(P), 40);
  if (from) seek(P, from);
  P.timer = setInterval(() => tick(P), 200); tick(P); awake(true);
}
// 앞으로 1.3초 분량을 미리 예약한다. 빠르기를 바꾸면 그다음 예약분부터 적용
function tick(P) {
  const ahead = ac.currentTime + 1.3;
  if (P.time < ac.currentTime) P.time = ac.currentTime + .05;
  if (P.time < ahead) {
    const to = P.pos + (ahead - P.time) * P.speed; P.map.push({ time: P.time, pos: P.pos, speed: P.speed }); if (P.map.length > 60) P.map.shift();
    while (P.i < P.song.events.length && P.song.events[P.i].t < to) { const e = P.song.events[P.i++]; note(e, P.time + (e.t - P.pos) / P.speed, e.d / P.speed, P); }
    P.pos = to; P.time = ahead;
  }
  if (P === play) { progress(P); if (nowPos(P) > P.song.dur + .4) finish(P, true); }
}
// 끌어서 놓은 자리에서 가장 가까운 앞 박부터 다시 연주한다
function seek(P, to) {
  let at = 0; for (const b of P.song.beats) if (b.t <= to + .01) at = b.t;
  const old = P.live, bus = P.bus, t = ac.currentTime; bus.gain.cancelScheduledValues(t); bus.gain.setTargetAtTime(0, t, .02);
  setTimeout(() => { old.forEach(r => { try { r.o.stop(); } catch (e) {} }); bus.disconnect(); }, 200);
  clearTimeout(P.fadeT); P.fading = false; P.live = new Set(); P.bus = ac.createGain(); P.bus.connect(out); P.bus.connect(room);
  P.pos = at; P.time = t + .12; P.map = [{ time: P.time, pos: at, speed: P.speed }];
  const ev = P.song.events; P.i = ev.findIndex(e => e.t >= at - 1e-6); if (P.i < 0) P.i = ev.length;
  for (let i = 0; i < P.i; i++) { const left = ev[i].t + ev[i].d - at; if (left > .1) note(ev[i], P.time, left / P.speed, P); }
}
function nowPos(P) { let m = P.map[0]; for (const x of P.map) if (x.time <= ac.currentTime) m = x; return Math.max(0, m.pos + (ac.currentTime - m.time) * m.speed); }
// 노래가 시작되기 세 박 전부터 1 2 3, 시작하는 박에 '시작!'
function cue(P) {
  const el = $('#count'); let txt = '', name = '';
  if (P === play && !P.fading) { const p = nowPos(P) - (ac.outputLatency || 0) * P.speed, b = P.song.beat; for (const m of P.song.marks) if (m.cue) { const k = (m.t - p) / b; if (k > 0 && k <= 3) { txt = String(4 - Math.ceil(k)); name = m.name; } else if (k <= 0 && k > -1.5) { txt = '시작!'; name = m.name; } } }
  if (el.dataset.k !== name + txt) { el.dataset.k = name + txt; $('#cName').textContent = name; $('#cNum').textContent = txt; el.classList.toggle('show', !!txt); $('#head').classList.toggle('dim', !!txt); }
  let bi = -1; if (P === play) { const p = nowPos(P) - (ac.outputLatency || 0) * P.speed; for (const b of P.song.beats) { if (b.t > p + .01) break; bi = b.i; } }
  if (P.bi !== bi) { P.bi = bi; [...$('#beats').children].filter(x => !x.matches('.ball')).forEach((x, i) => x.classList.toggle('on', i === bi)); }
  if (P !== play) clearInterval(P.cueT);
}
function finish(P, natural) {
  if (play !== P) return; play = null; clearInterval(P.timer); clearTimeout(P.fadeT); awake(false);
  const t = ac.currentTime; P.bus.gain.cancelScheduledValues(t); P.bus.gain.setTargetAtTime(0, t, natural ? .3 : .02);
  setTimeout(() => { P.live.forEach(r => { try { r.o.stop(); } catch (e) {} }); P.bus.disconnect(); }, natural ? 2000 : 200);
  drawPlayer(natural ? '연주가 끝났습니다' : '멈췄습니다');
}
const FADE = 6;
function resume() {
  const P = play; if (!P || !P.fading) return; clearTimeout(P.fadeT); P.fading = false;
  const t = ac.currentTime, v = P.bus.gain.value; P.bus.gain.cancelScheduledValues(t); P.bus.gain.setValueAtTime(Math.max(.001, v), t); P.bus.gain.linearRampToValueAtTime(1, t + 1.5); drawPlayer();
}
function fade() {
  const P = play; if (!P || P.fading) return; P.fading = true; P.fadeAt = Date.now();
  const t = ac.currentTime; P.bus.gain.setValueAtTime(1, t); P.bus.gain.exponentialRampToValueAtTime(.001, t + FADE);
  P.fadeT = setTimeout(() => finish(P, true), FADE * 1000); drawPlayer();
}
function setKey(tr) { if (!play) return; play.tr = tr; play.live.forEach(r => { r.o.frequency.cancelScheduledValues(0); r.o.frequency.setTargetAtTime(hz(r.m + tr), ac.currentTime, .02); }); }

/* 연주 중에는 화면이 꺼지지 않게 */
let lock = null;
async function awake(on) { try { if (on && 'wakeLock' in navigator) lock = await navigator.wakeLock.request('screen'); else if (lock) { await lock.release(); lock = null; } } catch (e) {} }
document.addEventListener('visibilitychange', () => { if (!document.hidden && play) { ac.resume(); awake(true); } });

/* 화면 */
let cur = 0;
let page = 'home';
function show(id) {
  page = id; document.querySelectorAll('main').forEach(m => m.hidden = m.id !== id); scrollTo(0, 0);
  $('#navBack').disabled = id === 'home'; document.querySelectorAll('#nav [data-p]').forEach((b, i) => { const on = id !== 'home' && i === cur; b.classList.toggle('sel', on); b.setAttribute('aria-current', on ? 'page' : 'false'); });
  if (id !== 'home' && !(history.state && history.state.in)) history.pushState({ in: 1 }, '');
}
// 연주 중에 잘못 눌러 반주가 끊기지 않도록, 다른 곳으로 갈 때는 두 번 눌러야 한다
let ask = '', askT;
function toast(t) { $('#toast').textContent = t; $('#toast').hidden = !t; clearTimeout(askT); if (t) askT = setTimeout(() => { ask = ''; toast(''); }, 4000); }
function leave(name, go) {
  if (!play) { toast(''); return go(); }
  if (ask === name) { ask = ''; toast(''); finish(play, false); return go(); }
  ask = name; toast('연주 중입니다. 한 번 더 누르면 연주를 끝내고 ' + name + ' 화면으로 갑니다');
}
function back() { page === 'lyrics' ? openPlayer() : leave('첫', home); }
$('#navBack').onclick = back;
$('#nav').onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; const i = +b.dataset.p; if (play && i === cur) return scrollTo(0, 0); leave(NAMES[i], () => { cur = i; if (has(slots[i].num)) return openPlayer(); home(); $('#no' + i).focus(); }); };
addEventListener('popstate', () => { if (page === 'home') return; if (play || page === 'lyrics') history.pushState({ in: 1 }, ''); back(); });
function home() {
  $('#cards').innerHTML = slots.map((s, i) => `<li class="c${i}"><label class="part" for="no${i}">${NAMES[i]}</label><input class="no" id="no${i}" data-i="${i}" inputmode="numeric" autocomplete="off" maxlength="3" placeholder="번호" aria-label="${NAMES[i]} 성가 번호" value="${s.num || ''}"><button class="go" data-i="${i}">▶\uFE0E 연주</button><p class="name" aria-live="polite"></p></li>`).join('');
  slots.forEach((s, i) => check(i)); show('home');
}
// 번호를 치는 대로 제목을 보여 주고, 반주가 없으면 알려 준다
function check(i) {
  const li = $('#cards').children[i], n = slots[i].num;
  li.querySelector('.name').textContent = has(n) ? titleOf(n) : n ? '아직 반주가 없습니다' : '번호를 적어 주세요';
  li.classList.toggle('none', !has(n)); li.querySelector('.go').disabled = !has(n);
}
$('#cards').oninput = e => { const i = +e.target.dataset.i, v = e.target.value = e.target.value.replace(/\D/g, ''); slots[i] = { num: +v, tr: 0, speed: 100, verses: 0 }; save(); check(i); };
$('#cards').addEventListener('focusin', e => { if (e.target.matches('.no')) { e.target.select(); document.body.classList.add('typing'); } });
$('#cards').addEventListener('focusout', () => document.body.classList.remove('typing'));
$('#cards').onkeydown = e => { if (e.key === 'Enter' && e.target.matches('.no')) e.target.blur(); };
$('#cards').onclick = e => { const b = e.target.closest('.go'); if (b) { cur = +b.dataset.i; openPlayer(); } };
$('#list').innerHTML = Object.keys(SONGS).map(n => `<li><b>${n}</b> ${SONGS[n].title}</li>`).join('');
function openPlayer() { $('#player').className = 'c' + cur; drawPlayer(''); show('player'); }
function drawPlayer(msg) {
  const s = slots[cur], on = !!play;
  $('#pPart').textContent = NAMES[cur]; $('#pNum').textContent = s.num; $('#pName').textContent = titleOf(s.num);
  $('#trV').textContent = s.tr === 0 ? '그대로' : Math.abs(s.tr) + (s.tr > 0 ? '칸 위' : '칸 아래');
  const b0 = bpmOf(s), r = $('#tempo'); r.min = Math.round(b0 * .6); r.max = Math.round(b0 * 1.4); r.value = Math.round(b0 * s.speed / 100);
  drawTempo(+r.value, b0);
  $('#veV').textContent = versesOf(s) + '절';
  $('#player').classList.toggle('on', on); $('#verses').hidden = on; $('#edit').hidden = on;
  $('#start').hidden = on; $('#stop').hidden = !on; $('#go').hidden = !(on && play.fading);
  $('#stop').innerHTML = on && play.fading ? '<i class="sq"></i>지금 멈춤' : '<i class="sq"></i>정지';
  if (!on) { from = 0; drawLyric(1); drawBeats(s.num); $('#seek').value = 0; $('#now').textContent = msg || '준비되었습니다'; }
}
let from = 0, drag = false;
function progress(P) { if (drag) return; const p = nowPos(P); $('#seek').value = Math.min(1000, p / P.song.dur * 1000); let m = P.song.marks[0]; for (const x of P.song.marks) if (x.t <= p + .02) m = x; $('#now').textContent = P.fading ? '소리가 서서히 줄어듭니다' : m.name; let v = 1; for (const x of P.song.marks) if (x.t <= p + 1.2) v = x.v; drawLyric(v); }
function drawTempo(v, b0) { $('#spV').textContent = '♩ = ' + v; $('#spO').textContent = v === b0 ? '빠르기' : '빠르기 (원래 ' + b0 + ')'; }

/* 가사: 사용자가 적은 것은 이 기기에만 저장. 허락받은 가사는 songs.js의 lyrics에 넣으면 나온다 */
const LKEY = 'sungga-lyrics';
let words = {}; try { words = JSON.parse(localStorage.getItem(LKEY)) || {}; } catch (e) {}
const wordsOf = n => words[n] || (SONGS[n] && SONGS[n].lyrics) || '';
const split = t => { t = t.replace(/\r/g, '').trim(); if (!t) return []; let a = t.split(/\n[ \t]*\n+/); if (a.length === 1) a = t.split(/\n(?=\s*\d+\s*[.절)])/); return a.map(x => x.trim().replace(/^\d+\s*[.절)]\s*/, '')); };
function drawLyric(v) {
  const a = split(wordsOf(slots[cur].num)), x = a.length ? a[Math.min(v, a.length) - 1] : '', key = slots[cur].num + '|' + v + '|' + x + !!play; if ($('#lyric').dataset.k === key) return; $('#lyric').dataset.k = key;
  $('#lyric').hidden = !x; $('#lyric').textContent = ''; if (!x) return;
  const h = document.createElement('b'); h.textContent = Math.min(v, a.length) + '절'; $('#lyric').append(h, x);
}
$('#edit').onclick = () => { const n = slots[cur].num; $('#wTitle').textContent = n + ' 가사'; $('#words').value = wordsOf(n); show('lyrics'); };
$('#wSave').onclick = () => { const n = slots[cur].num, t = $('#words').value.trim(); if (t) words[n] = t; else delete words[n]; try { localStorage.setItem(LKEY, JSON.stringify(words)); } catch (e) { alert('저장하지 못했습니다'); return; } openPlayer(); };
$('#wBack').onclick = () => openPlayer();
$('#start').onclick = () => { try { start(slots[cur], from); drawPlayer(); } catch (e) { drawPlayer('연주할 수 없습니다: ' + e.message); } };
$('#go').onclick = resume;
// 한 번 누르면 서서히 끝나고, 줄어드는 동안 다시 누르면 바로 멈춘다(손 떨림으로 두 번 눌린 것은 무시)
$('#stop').onclick = () => { if (!play) return; if (!play.fading) fade(); else if (Date.now() - play.fadeAt > 1000) finish(play, false); };
$('#seek').oninput = e => { // 끄는 동안에는 자리 이름만 보여 주고, 놓으면 옮긴다
  drag = true; const S = play ? play.song : build(slots[cur].num, versesOf(slots[cur])), p = e.target.value / 1000 * S.dur; let m = S.marks[0]; for (const x of S.marks) if (x.t <= p + .02) m = x;
  $('#now').textContent = m.name + '부터'; drawLyric(m.v);
};
$('#seek').onchange = e => { drag = false; const S = play ? play.song : build(slots[cur].num, versesOf(slots[cur])), p = Math.min(e.target.value / 1000 * S.dur, S.dur - 2); if (play) { seek(play, p); drawPlayer(); progress(play); } else from = p; };
/* 박자: 공이 튀어 박마다 발판에 닿는다. 첫 박 발판은 크고, 4박자의 셋째 박은 중간 크기 */
function drawBeats(n) { const m = SONGS[n] ? SONGS[n].meter : 0; $('#beats').innerHTML = Array.from({ length: m }, (_, i) => `<li class="${i === 0 ? 's' : m === 4 && i === 2 ? 'm' : 'w'}"></li>`).join('') + (m ? '<li class="ball"></li>' : ''); ball(0, 0, 0); }
function ball(i, j, f) { // i번 발판에서 j번 발판으로 f만큼(0~1) 가는 중
  const el = $('#beats .ball'), p = $('#beats').children; if (!el || !p[i] || !p[j]) return;
  const x = k => p[k].offsetLeft + p[k].offsetWidth / 2, h = still.matches ? 0 : 4 * f * (1 - f) * 34;
  el.style.transform = `translate(${x(i) + (x(j) - x(i)) * (still.matches ? 0 : f) - 11}px, ${-h}px)`;
}
const still = matchMedia('(prefers-reduced-motion: reduce)');
function bounce(P) {
  if (P !== play) return; const p = nowPos(P) - (ac.outputLatency || 0) * P.speed, B = P.song.beats; let k = -1; while (k + 1 < B.length && B[k + 1].t <= p) k++;
  if (k >= 0 && B[k].i >= 0) { let n = k + 1; while (n < B.length && B[n].i < 0) n++; const q = B[n]; if (q) ball(B[k].i, q.i, Math.min(1, (p - B[k].t) / (q.t - B[k].t))); }
  requestAnimationFrame(() => bounce(P));
}
function setTempo(v) { const s = slots[cur], b0 = bpmOf(s); if (Math.abs(v - b0) < 2) v = b0; s.speed = v / b0 * 100; if (play) play.speed = s.speed / 100; save(); drawTempo(v, b0); }
$('#tempo').oninput = e => setTempo(+e.target.value);
$('#tempo').onchange = () => drawPlayer();
const lim = (v, a, b) => Math.min(b, Math.max(a, v));
$('#sets').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; const s = slots[cur];
  if (b.dataset.t) { s.tr = lim(s.tr + +b.dataset.t, -6, 6); setKey(s.tr); }
  if (b.dataset.s) { const r = $('#tempo'), b0 = bpmOf(s), v = lim(+r.value + +b.dataset.s, +r.min, +r.max); s.speed = v / b0 * 100; if (play) play.speed = s.speed / 100; }
  if (b.dataset.v && !play) from = 0, s.verses = lim(versesOf(s) + +b.dataset.v, 1, 9);
  save(); drawPlayer();
};

/* 사용 방법 안내 */
const GKEY = 'sungga-guide-off';
const STEPS = [
  { t: '반주자가 없는 미사를 돕습니다', d: '『가톨릭 성가』 번호로 오르간 반주를 들려줍니다. 가사는 저작권 때문에 싣지 않았으니 성가책을 함께 보아 주세요. 비영리 앱입니다.' },
  { t: '번호 적기', d: '빈칸을 누르고 성가 번호를 적습니다.', el: '#no0' },
  { t: '연주 화면 열기', d: '연주를 누르면 그 곡 화면이 열립니다.', el: '#cards .go' },
  { t: '연주 시작', d: '전주가 끝날 때 1, 2, 3, 시작! 글자가 나오면 노래하세요. 연주 중에는 이 자리가 정지 단추로 바뀝니다.', el: '#start', p: 1 },
  { t: '원하는 곳부터', d: '동그라미를 끌어 놓으면 그 자리부터 연주합니다.', el: '#seekBox', p: 1 },
  { t: '높이와 빠르기', d: '부르기 편하게 바꿉니다. 연주 중에도 됩니다.', el: '#key', p: 1 },
  { t: '다른 곡으로', d: '아래 단추로 언제든 곡을 옮깁니다.', el: '#nav' }
];
let gi = -1;
function guide(i) {
  gi = i; const s = STEPS[i]; if (s.p) { cur = Math.max(0, slots.findIndex(x => has(x.num))); openPlayer(); } else home();
  document.querySelectorAll('main,#nav').forEach(m => m.inert = true);
  document.body.style.paddingBottom = '70vh'; $('#guide').hidden = false; $('#gNo').textContent = (i + 1) + ' / ' + STEPS.length; $('#gT').textContent = s.t; $('#gD').textContent = s.d;
  $('#gPrev').disabled = i === 0; $('#gNext').textContent = i === STEPS.length - 1 ? '끝' : '다음'; place(); $('#gNext').focus({ preventScroll: true });
}
function place() {
  if (gi < 0) return; const el = STEPS[gi].el && $(STEPS[gi].el), sp = $('#spot'), c = $('#gCard');
  c.style.top = c.style.bottom = ''; sp.classList.toggle('none', !el);
  if (!el) { c.style.top = Math.max(8, (innerHeight - c.offsetHeight) / 2) + 'px'; return; }
  // 설명 상자와 겹치지 않게, 가리키는 곳을 화면 위쪽에 두고 상자는 아래에 둔다
  const y = el.getBoundingClientRect().top + scrollY; scrollTo(0, Math.max(0, y - 24));
  const r = el.getBoundingClientRect(); Object.assign(sp.style, { left: r.left - 6 + 'px', top: r.top - 6 + 'px', width: r.width + 12 + 'px', height: r.height + 12 + 'px' });
  if (r.bottom + 20 + c.offsetHeight < innerHeight || r.top < c.offsetHeight + 20) c.style.bottom = '12px'; else c.style.top = '12px';
}
function endGuide() { gi = -1; document.body.style.paddingBottom = ''; $('#guide').hidden = true; document.querySelectorAll('main,#nav').forEach(m => m.inert = false); try { $('#gOff').checked ? localStorage.setItem(GKEY, '1') : localStorage.removeItem(GKEY); } catch (e) {} home(); }
$('#gSkip').onclick = endGuide;
$('#gPrev').onclick = () => guide(gi - 1);
$('#gNext').onclick = () => gi === STEPS.length - 1 ? endGuide() : guide(gi + 1);
$('#toGuide').onclick = () => guide(0);
addEventListener('resize', place);
addEventListener('keydown', e => { if (e.key === 'Escape' && gi >= 0) endGuide(); });

home(); { let off = null; try { off = localStorage.getItem(GKEY); } catch (e) {} if (!off) guide(0); }
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
