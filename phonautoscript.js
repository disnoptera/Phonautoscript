const $ = id => document.getElementById(id);
const video = document.createElement('video');
video.muted = video.loop = video.autoplay = video.playsInline = true;
const canvas = document.createElement('canvas');
const ctx = canvas.getContext('2d', { willReadFrequently: true });
const view = $('screen');
let resolution = 64, cells = [], last = -1;
let field = 0, lastDraw = 0, updates = 0;

function build() {
  if (!video.videoWidth) return;
  const fit = resolution / Math.max(video.videoWidth, video.videoHeight);
  const w = canvas.width = Math.max(1, Math.round(video.videoWidth * fit));
  const h = canvas.height = Math.max(1, Math.round(video.videoHeight * fit));
  view.style.setProperty('--cols', w);
  view.style.setProperty('--size', Math.max(1, 640 / resolution) + 'px');
  view.innerHTML = '<i></i>'.repeat(w * h);
  cells = [...view.children];
  last = -1;
}

function press(group, button) {
  group.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === button));
}

$('resolutions').onclick = e => {
  const res = Number(e.target.dataset.res);
  if (!res) return;
  if (res > 256 && !confirm('This may freeze the tab. Continue?')) return;
  resolution = res;
  press(e.currentTarget, e.target);
  build();
};

$('modes').onclick = e => {
  if (!e.target.dataset.mode) return;
  view.dataset.mode = e.target.dataset.mode;
  press(e.currentTarget, e.target);
};

$('shapes').onclick = e => {
  if (!e.target.dataset.shape) return;
  view.dataset.shape = e.target.dataset.shape;
  press(e.currentTarget, e.target);
};

function stopCamera() {
  video.srcObject?.getTracks().forEach(track => track.stop());
  video.srcObject = null;
}

$('camera').onclick = async () => {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true });
    stopCamera();
    video.srcObject = stream;
    await video.play();
  } catch (err) {
    alert('Could not start the camera: ' + err.message);
  }
};

$('file').onchange = e => {
  if (!e.target.files[0]) return;
  stopCamera();
  video.src = URL.createObjectURL(e.target.files[0]);
};

video.onloadeddata = build;
video.onerror = () => {
  cells = [];
  view.textContent = 'This browser cannot play that video. Try another file.';
};
video.onpause = () => last = -1;
view.onclick = () => video.paused ? video.play() : video.pause();
$('rough').onchange = () => last = -1;

function draw() {
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  const d = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const step = $('rough').checked ? 16 : 8;
  const interlace = $('interlace').checked && !video.paused;

  cells.forEach((cell, n) => {
    if (interlace && cell.last !== undefined &&
        Math.floor(n / canvas.width) % 2 !== field) return;
    const i = n * 4;
    const r = Math.round(d[i] / step) * step;
    const g = Math.round(d[i + 1] / step) * step;
    const b = Math.round(d[i + 2] / step) * step;
    const color = `--r:${r};--g:${g};--b:${b}`;
    if (cell.last !== color) {
      cell.style.cssText = color;
      cell.last = color;
    }
  });
  field = 1 - field;
}

function loop(time) {
  const ready = !$('cap').checked || time - lastDraw >= 1000 / 15;
  if (ready && cells.length && video.readyState >= 2 && video.currentTime !== last) {
    last = video.currentTime;
    lastDraw = time;
    draw();
    updates++;
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

setInterval(() => {
  document.title = `${updates} fps - CSSVec`;
  updates = 0;
}, 1000);

['brightness','contrast','saturation','hue','scale','rotate','blur','threshold'].forEach(name => {
  const input = $(name);
  const apply = () => view.style.setProperty('--' + name, input.value);
  input.oninput = apply;
  apply();
});

['mirror','flip','trail'].forEach(name => {
  const box = $(name);
  const apply = () => view.dataset[name] = box.checked ? '1' : '0';
  box.onchange = apply;
  apply();
});