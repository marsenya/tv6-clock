'use strict';
const stage = document.getElementById('stage'), btn = document.getElementById('snd');
const pad = n => String(n).padStart(2, '0');

// x — центр кубика в координатах оригинала 960×720; pitch — вращение по вертикали
const cubes = [
  { x: -157, get: d => d.getHours(),   dir: -1 },
  { x: 2,    get: d => d.getMinutes(), dir: -1, pitch: true },
  { x: 161,  get: d => d.getSeconds(), dir: 1 }
].map(c => {
  const depth = c.pitch ? 110 : 128, axis = c.pitch ? 'X' : 'Y';
  const el = stage.appendChild(document.createElement('div'));
  el.className = 'box';
  const add = (cls, i, z) => {
    const f = el.appendChild(document.createElement('div'));
    f.className = cls;
    f.style.transform = `rotate${axis}(${-c.dir * i * 90}deg) translateZ(${z}px)`;
    return f;
  };
  for (let i = 0; i < 4; i++) add('c', i, depth / 2 - 5);
  c.faces = [0, 1, 2, 3].map(i => add('f', i, depth / 2));
  return Object.assign(c, { el, depth, axis });
});

function frame() {
  const t = Date.now() / 1000 - 0.5;       // грань смотрит прямо в середине секунды
  const k = Math.floor(t), turn = (t - k) * 90;
  for (const c of cubes) {
    const angle = c.dir * (((k % 4) + 4) % 4 * 90 + turn);
    c.el.style.transform = `translate3d(${c.x}px,0,${-c.depth / 2}px) rotate${c.axis}(${angle}deg)`;
    for (let s = k - 1; s <= k + 2; s++) {
      const i = ((s % 4) + 4) % 4, f = c.faces[i];
      const a = (t - s) * 90 * c.dir;      // угол грани к зрителю
      const text = pad(c.get(new Date((s + 0.5) * 1000)));
      if (f.textContent !== text) f.textContent = text;
      const cos = Math.max(0, Math.cos(a * Math.PI / 180));
      const side = c.pitch ? (a > 0 ? 0.62 : 0.5) : 0.72;
      const light = Math.round(230 * (side + (1 - side) * cos * cos));
      f.style.background = `rgb(${light},${light},${light})`;
      // «вспышка» рельефных цифр во время поворота, как в эфире
      const flash = Math.max(0, 1 - Math.abs(Math.abs(a) - 40) / 16);
      const ink = Math.round(30 + 190 * flash);
      f.style.color = `rgb(${ink},${ink},${ink})`;
      f.style.textShadow = flash ? `-2px -2px 1px rgba(40,40,40,${flash}),2px 2px 0 rgba(255,255,255,${flash})` : 'none';
    }
  }
  requestAnimationFrame(frame);
}

function fit() {
  const w = innerWidth, h = innerHeight, r = document.documentElement.style;
  r.setProperty('--s', Math.min(w / (w < h ? 540 : 960), h / (w < h ? 720 : 560)));
}
addEventListener('resize', fit); fit(); frame();

// Звук: ровно 60 секунд по кругу, привязан к системным часам
let ctx, buffer, source, loading;
function sync() {
  if (!buffer || ctx.state !== 'running') return;
  if (source) source.stop();
  source = ctx.createBufferSource();
  source.buffer = buffer; source.loop = true; source.loopStart = 0; source.loopEnd = 60;
  source.connect(ctx.destination);
  source.start(0, ((Date.now() / 1000) + (ctx.outputLatency || 0)) % 60);
}
async function sound() {
  ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
  const resumed = ctx.resume();
  loading = loading || ctx.decodeAudioData(Uint8Array.from(atob(window.SOUND), ch => ch.charCodeAt(0)).buffer);
  buffer = await loading; await resumed;
  sync(); btn.classList.add('on');
}
addEventListener('click', () => { if (!source || ctx.state !== 'running') sound(); });
addEventListener('dblclick', () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.());
document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
setInterval(sync, 60000 * 5);              // коррекция расхождения часов и аудио
