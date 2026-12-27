// 앱에 들어 있는 곡. 저작권이 끝난 옛 선율만 넣고, 화음은 새로 붙였다. 가사는 넣지 않는다.
// mel: "음이름옥타브:박" (r = 쉼), chords: "화음/베이스:박". 박은 4분음표 = 1
// meter: 한 마디의 박 수, pickup: 못갖춘마디 박 수
// prelude: 전주로 쓸 부분이 시작되는 박(끝까지 연주), gap: 절 사이 숨 쉬는 박
(function (root) {
  const REF102 = 'D5:2 C5:1 B4:1 C5:2 B4:1 r:1 A4:1 B4:1 G4:1 A4:1 G4:1 F#4:.5 E4:.5 D4:1 G4:1 ' +
    'G4:1 F#4:1 G4:1 A4:1 G4:2 D4:1 B4:1 B4:1 A4:1 B4:1 C5:1 B4:2 A4:1 B4:1 ' +
    'C5:1 B4:1 A4:1 G4:1 F#4:2 G4:1 C5:1 B4:2 A4:1.5 G4:.5 G4:3 ';
  const REF102C = 'G:2 D7:1 G:1 D7/F#:2 G:1 r:1 D:1 G:1 Em:1 D/F#:1 G:1 D:2 G:1 ' +
    'G:1 D:1 G:1 D:1 G:4 G:1 D:1 G:1 C:1 G:2 D:1 G:1 C:1 G:1 D:1 Em:1 D:2 G:1 C:1 G/D:2 D7:2 G:3 ';
  const REF101 = 'C5:2 D5:.5 C5:.5 Bb4:.5 A4:.5 Bb4:2 C5:.5 Bb4:.5 A4:.5 G4:.5 A4:2 Bb4:.5 A4:.5 G4:.5 F4:.5 ' +
    'G4:1.5 G4:.5 C4:1 r:1 F4:1 G4:1 A4:1 Bb4:1 ';
  const REF101C = 'F:2 Dm:2 Gm:2 C7:2 F:2 Bb:2 C:3 r:1 F:1 C/E:1 F:1 Bb:1 ';
  const V101 = 'A4:1 A4:1 A4:1 A4:.75 C5:.25 C5:1.5 Bb4:.5 A4:1 F4:1 A4:1 A4:.75 G4:.25 A4:1 A4:.75 C5:.25 ';

  const SONGS = {
    99: {
      title: '고요한 밤 거룩한 밤', origin: '프란츠 그루버(1787–1863)', verses: 4, bpm: 80, meter: 3, pickup: 0, prelude: 48, gap: 0,
      mel: 'F4:1.5 G4:.5 F4:1 D4:3 F4:1.5 G4:.5 F4:1 D4:3 C5:2 C5:1 A4:3 Bb4:2 Bb4:1 F4:3 ' +
        'G4:2 G4:1 Bb4:1.5 A4:.5 G4:1 F4:1.5 G4:.5 F4:1 D4:3 G4:2 G4:1 Bb4:1.5 A4:.5 G4:1 F4:1.5 G4:.5 F4:1 D4:3 ' +
        'C5:1 C5:1 C5:1 Eb5:1.5 C5:.5 A4:1 Bb4:3 D5:2 r:1 Bb4:1 F4:1 D4:1 F4:1.5 Eb4:.5 C4:1 Bb3:5 r:1',
      chords: 'Bb:12 F7:6 Bb:6 Eb:6 Bb:6 Eb:6 Bb:6 F7:6 Bb:5 r:1 Bb:3 F7:3 Bb:5 r:1'
    },
    101: {
      title: '글로리아 높으신 이의 탄생', origin: '프랑스 옛 성탄 노래', verses: 4, bpm: 104, meter: 4, pickup: 0, prelude: 56, gap: 0,
      mel: V101 + 'C5:1.5 Bb4:.5 A4:1 r:1 ' + V101 + 'C5:1.5 Bb4:.5 A4:2 ' +
        REF101 + 'A4:2 G4:1 r:1 ' + REF101 + 'A4:2 G4:2 F4:3 r:1',
      chords: 'F:5.5 C7:.5 F:7.5 C7:.5 F:1 r:1 F:5.5 C7:.5 F:7.5 C7:.5 F:2 ' +
        REF101C + 'F/C:2 C:1 r:1 ' + REF101C + 'F/C:2 C7:2 F:3 r:1'
    },
    102: {
      title: '어서 가 경배하세', origin: '존 프랜시스 웨이드(1711–1786)', verses: 3, bpm: 100, meter: 4, pickup: 1, prelude: 112, gap: 1,
      mel: 'G4:1 G4:2 D4:1 G4:1 A4:2 D4:1 r:1 B4:1 A4:1 B4:1 C5:1 B4:2 A4:1 G4:1 G4:2 F#4:1 E4:1 ' +
        'F#4:1 G4:1 A4:1 B4:.5 G4:.5 F#4:2 E4:1.5 D4:.5 D4:3 r:1 ' + REF102 + 'r:1 ' + REF102,
      chords: 'G:5 D:3 r:1 G:1 D:1 G:1 C:1 G:2 D:1 G:1 Em:2 D:1 A7:1 D:1 Em:1 D/F#:1 G:1 D:2 A7:2 D:3 r:1 ' +
        REF102C + 'r:1 ' + REF102C
    },
    484: {
      title: '기쁘다 구주 오셨네', origin: '헨델 선율로 전해짐 · 로웰 메이슨 편(1839)', verses: 4, bpm: 76, meter: 2, pickup: 0, prelude: 30, gap: 1,
      mel: 'D5:1 C#5:.75 B4:.25 A4:1.5 G4:.5 F#4:1 E4:1 D4:1.5 A4:.5 B4:1.5 B4:.5 C#5:1.5 C#5:.5 D5:1.5 D5:.5 ' +
        'D5:.5 C#5:.5 B4:.5 A4:.5 A4:.75 G4:.25 F#4:.5 D5:.5 D5:.5 C#5:.5 B4:.5 A4:.5 A4:.75 G4:.25 F#4:.5 F#4:.5 ' +
        'F#4:.5 F#4:.5 F#4:.5 F#4:.25 G4:.25 A4:1.5 G4:.25 F#4:.25 E4:.5 E4:.5 E4:.5 E4:.25 F#4:.25 G4:1.5 F#4:.25 E4:.25 ' +
        'D4:.5 D5:1 B4:.5 A4:.75 G4:.25 F#4:.5 G4:.5 F#4:1 E4:1 D4:2',
      chords: 'D:1 A:1 D:1.5 Em:.5 D:1 A7:1 D:2 G:2 A:2 D:14 A7:4 D:1.5 G:.5 D:1.5 Em:.5 D/A:1 A7:1 D:2'
    }
  };

  const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const pc = s => (PC[s[0]] + (s[1] === '#' ? 1 : s[1] === 'b' ? 11 : 0)) % 12;
  const parse = s => { let t = 0; return s.trim().split(/\s+/).map(x => { const [n, d] = x.split(':'); const o = { n, t, d: +d }; t += +d; return o; }); };
  const len = a => a[a.length - 1].t + a[a.length - 1].d;
  function chordInfo(name) {
    const [c, bass] = name.split('/');
    const m = c.match(/^([A-G][#b]?)(m?)(7?)$/), r = pc(m[1]);
    const tones = [r, (r + (m[2] ? 3 : 4)) % 12, (r + 7) % 12]; if (m[3]) tones.push((r + 10) % 12);
    return { tones, bass: bass ? pc(bass) : r };
  }
  // 선율 아래로 화음 음 두 개(알토·테너)와 베이스를 놓는다
  function verse(song) {
    const mel = parse(song.mel).filter(x => x.n !== 'r').map(x => ({ t: x.t, d: x.d, m: pc(x.n) + 12 * (+x.n.slice(-1) + 1), v: 'S' }));
    const out = mel.slice();
    for (const c of parse(song.chords)) {
      if (c.n === 'r') continue;
      const ci = chordInfo(c.n), over = mel.filter(x => x.t < c.t + c.d - 1e-6 && x.t + x.d > c.t + 1e-6);
      let p = Math.min(...over.map(x => x.m)); const inner = [];
      while (inner.length < 2) { p--; if (ci.tones.includes(p % 12)) inner.push(p); }
      let b = 39 + ((ci.bass - 39 % 12) + 12) % 12;
      while (b >= inner[1]) b -= 12;
      out.push({ t: c.t, d: c.d, m: inner[0], v: 'A' }, { t: c.t, d: c.d, m: inner[1], v: 'T' }, { t: c.t, d: c.d, m: b, v: 'B' });
    }
    return { notes: out, len: len(parse(song.mel)) };
  }
  // 전주 + 절 반복. 마지막 네 박은 느려지고 끝 화음은 길게. 시간은 초
  function build(num, verses) {
    const s = SONGS[num], v = verse(s), beat = 60 / s.bpm, ev = [], marks = [], beats = [];
    let at = 0;
    const put = (from, off) => {
      for (let b = from; b < v.len; b++) beats.push({ t: off + b - from, i: (b - s.pickup + s.meter) % s.meter });
      if (s.gap) beats.push({ t: off + v.len - from, i: -1 }); // 숨 쉬는 박
      v.notes.forEach(n => {
      const a = Math.max(n.t, from); if (n.t + n.d <= from + 1e-6) return;
      ev.push({ t: off + a - from, d: n.t + n.d - a, m: n.m, v: n.v });
      });
    };
    marks.push({ t: 0, name: '전주', v: 1 }); put(s.prelude, 0); at = v.len - s.prelude + s.gap;
    for (let i = 1; i <= verses; i++) { marks.push({ t: at, name: i + '절', v: i, cue: true }); put(0, at); at += v.len + (i < verses ? s.gap : 0); }
    const end = Math.max(...ev.map(e => e.t + e.d)), rit = end - 4;
    const last = ev.filter(e => e.t + e.d > end - 1e-6);
    const sec = b => (b <= rit ? b : rit + (b - rit) * 1.3) * beat;
    const events = ev.map(e => ({ t: sec(e.t), d: sec(e.t + e.d) - sec(e.t) + (last.includes(e) ? 1.5 * beat : 0), m: e.m, v: e.v })).sort((a, b) => a.t - b.t);
    return { events, marks: marks.map(m => ({ t: sec(m.t), name: m.name, v: m.v, cue: m.cue })), beats: beats.map(b => ({ t: sec(b.t), i: b.i })), beat, dur: Math.max(...events.map(e => e.t + e.d)) };
  }

  // 표준 미디 파일 읽기(형식 0·1). 타악기 채널은 뺀다
  function parseMidi(buf) {
    const d = new DataView(buf); let p = 0;
    const str = n => { let s = ''; for (let i = 0; i < n; i++) s += String.fromCharCode(d.getUint8(p++)); return s; };
    const vlq = () => { let v = 0, b; do { b = d.getUint8(p++); v = v * 128 + (b & 127); } while (b & 128); return v; };
    if (d.byteLength < 14 || str(4) !== 'MThd') throw new Error('미디 파일이 아닙니다');
    const hl = d.getUint32(p); p += 4; const start = p; p += 2; const nt = d.getUint16(p); p += 2; const div = d.getUint16(p); p = start + hl;
    if (div & 0x8000) throw new Error('지원하지 않는 미디 형식입니다');
    const tempos = [{ k: 0, us: 500000 }], notes = [];
    for (let i = 0; i < nt && p + 8 <= d.byteLength; i++) {
      const id = str(4), l = d.getUint32(p); p += 4; const end = Math.min(p + l, d.byteLength);
      if (id !== 'MTrk') { p = end; i--; continue; }
      let k = 0, st = 0; const on = {};
      while (p < end) {
        k += vlq(); let b = d.getUint8(p);
        if (b & 128) { p++; if (b < 0xf0) st = b; } else b = st;
        if (b === 0xff) { const ty = d.getUint8(p++), n = vlq(); if (ty === 0x51) tempos.push({ k, us: (d.getUint8(p) << 16) | (d.getUint8(p + 1) << 8) | d.getUint8(p + 2) }); p += n; }
        else if (b === 0xf0 || b === 0xf7) { const n = vlq(); p += n; }
        else {
          const h = b >> 4, ch = b & 15, x = d.getUint8(p++), y = h === 12 || h === 13 ? 0 : d.getUint8(p++);
          if ((h === 9 || h === 8) && ch !== 9) {
            const key = ch * 128 + x, q = on[key] || (on[key] = []);
            if (h === 9 && y) q.push(k); else if (q.length) { const s = q.shift(); if (k > s) notes.push({ a: s, b: k, m: x }); }
          }
        }
      }
      p = end;
    }
    if (!notes.length) throw new Error('소리 낼 음표가 없습니다');
    tempos.sort((a, b) => a.k - b.k);
    const sec = k => { let s = 0; for (let i = 0; i < tempos.length && tempos[i].k < k; i++) { const e = i + 1 < tempos.length ? Math.min(k, tempos[i + 1].k) : k; s += (e - tempos[i].k) / div * tempos[i].us / 1e6; } return s; };
    const ev = notes.map(n => ({ t: sec(n.a), d: sec(n.b) - sec(n.a), m: n.m, v: 'S' }));
    const t0 = Math.min(...ev.map(e => e.t)); ev.forEach(e => e.t -= t0);
    ev.sort((a, b) => a.t - b.t);
    const k0 = Math.min(...notes.map(n => n.a)); ev.bpm = Math.round(6e7 / tempos.filter(x => x.k <= k0).pop().us);
    return ev;
  }
  function buildMidi(ev, verses) {
    const one = Math.max(...ev.map(e => e.t + e.d)) + .8, events = [], marks = [];
    for (let i = 0; i < verses; i++) { marks.push({ t: i * one, name: (i + 1) + '번째', v: i + 1, cue: i > 0 }); ev.forEach(e => events.push({ ...e, t: e.t + i * one })); }
    return { events, marks, beat: Math.min(1, Math.max(.5, 60 / (ev.bpm || 100))), dur: one * verses - .8 };
  }
  const api = { SONGS, build, buildMidi, parseMidi, verse, parse, len, chordInfo };
  if (typeof module !== 'undefined') module.exports = api; else root.Sungga = api;
})(this);
