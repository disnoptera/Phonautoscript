// phonautoscript.js - plays .cssvec-audio tokens, from a button or on request from code
(function () {
  const B = '0123456789abcdefghijklmnopqrstuvwxyz';
  const d = c => B.indexOf(c);
  const tokens = new WeakMap();      // decoded audio, kept per token
  const playing = new Set();
  let ac = null;                     // one shared AudioContext

  function context() {
    if (!ac || ac.state === 'closed') ac = new AudioContext();
    if (ac.state === 'suspended') ac.resume();
    return ac;
  }

  function decode(el) {              // text -> samples, done once per token
    const rate = +el.dataset.rate, ch = +(el.dataset.ch || 1), bits = +(el.dataset.bits || 8);
    const rle = el.dataset.rle === '1', L = (1 << bits) - 1, t = el.textContent.trim(), q = [];
    for (let i = 0; i + 1 < t.length;) {
      const n = d(t[i]) * 36 + d(t[i + 1]); i += 2;
      let rep = 1;
      if (rle && t[i] === '!') {
        i++; let r = 0;
        while (i < t.length && t[i] !== ';') { r = r * 36 + d(t[i]); i++; }
        i++; rep = r + 1;
      }
      for (let k = 0; k < rep; k++) q.push(n);
    }
    const s = new Float32Array(q.length);
    for (let i = 0; i < q.length; i++) s[i] = q[i] / (L / 2) - 1;
    return { s, rate, ch, buf: null, btn: null };
  }

  function find(t) {
    if (t instanceof Element) return t;
    try { return document.getElementById(t) || document.querySelector(t); } catch (e) { return null; }
  }
  const isPlaying = el => [...playing].some(r => r.el === el);

  function stop() {
    playing.forEach(r => { try { r.src.stop(); } catch (e) {} });
  }

  // play(target, {overlap, loop}) - target is an element, an id, or a selector
  function play(target, opts) {
    opts = opts || {};
    const el = find(target), info = el && tokens.get(el);
    if (!info) return null;
    const ctx = context();
    if (!opts.overlap) stop();       // overlap:true lets sounds stack, like game effects
    if (!info.buf) {                 // built once, so repeat plays are instant
      const n = Math.floor(info.s.length / info.ch);
      info.buf = ctx.createBuffer(info.ch, n, info.rate);
      for (let c = 0; c < info.ch; c++) {
        const a = info.buf.getChannelData(c);
        for (let i = 0; i < n; i++) a[i] = info.s[i * info.ch + c];
      }
    }
    const src = ctx.createBufferSource();
    src.buffer = info.buf;
    src.loop = !!opts.loop;
    src.connect(ctx.destination);
    const rec = { src, el };
    playing.add(rec);
    src.onended = () => {
      playing.delete(rec);
      if (info.btn && !isPlaying(el)) info.btn.textContent = '\u25B6 Play';
    };
    src.start();
    if (info.btn) info.btn.textContent = '\u25A0 Stop';
    return src;
  }

  function setup(el) {
    if (tokens.has(el)) return;
    const info = decode(el);
    tokens.set(el, info);
    el.textContent = '';
    if (el.dataset.ui === 'none') { el.hidden = true; return; }   // no button, play from code only
    const b = document.createElement('button');
    b.textContent = '\u25B6 Play';
    b.onclick = () => isPlaying(el) ? stop() : play(el);
    info.btn = b;
    el.append(b);
  }

  function scan() { document.querySelectorAll('.cssvec-audio').forEach(setup); }
  window.phonautoscript = { scan, play, stop };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', scan);
  else scan();
})();