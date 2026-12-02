// phonautoscript.js - plays every .cssvec-audio token on the page
(function () {
  const B = '0123456789abcdefghijklmnopqrstuvwxyz';
  const d = c => B.indexOf(c);

  function setup(el) {
    if (el.dataset.ready) return;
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

    el.dataset.ready = '1';
    el.textContent = '';
    const b = document.createElement('button');
    b.textContent = '\u25B6 Play';
    let cur = null;
    b.onclick = () => {
      if (cur) { cur.stop(); return; }
      const ac = new AudioContext(), n = Math.floor(s.length / ch), buf = ac.createBuffer(ch, n, rate);
      for (let c = 0; c < ch; c++) { const a = buf.getChannelData(c); for (let i = 0; i < n; i++) a[i] = s[i * ch + c]; }
      const src = ac.createBufferSource();
      src.buffer = buf; src.connect(ac.destination);
      src.onended = () => { cur = null; b.textContent = '\u25B6 Play'; ac.close(); };
      src.start(); cur = src; b.textContent = '\u25A0 Stop';
    };
    el.append(b);
  }

  function scan() { document.querySelectorAll('.cssvec-audio').forEach(setup); }
  window.phonautoscript = { scan };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', scan);
  else scan();
})();
