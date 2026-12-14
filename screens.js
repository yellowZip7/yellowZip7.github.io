import { KINGS } from './sprites-meta.js';

const ITEM_NAME = { warrior: 'Crimson Spear', healer: 'Grimoire', farmer: 'Magic Fertilizer', economist: 'Golden Glove' };
const KING_NAME = { warrior: 'Warrior King', healer: 'Healer King', farmer: 'Farmer King', economist: 'Economist King' };

const css = `
.ov{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;
 background:rgba(14,12,22,.86);color:#f3ead6;font:16px/1.4 Georgia,serif;text-align:center;z-index:5;padding:16px}
.ov h1{font-size:22px;font-weight:normal;margin:0;letter-spacing:.04em}
.ov p{margin:0;max-width:30em;color:#d9cfbb}
.kings{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}
.kings button,.ov .go{background:#2a2433;color:#f3ead6;border:2px solid #5a4a3a;border-radius:6px;padding:8px 10px;font:inherit;cursor:pointer}
.kings button:hover,.ov .go:hover{border-color:#e9b830}
.kings canvas{display:block;image-rendering:pixelated;width:152px;height:136px;margin:0 auto 4px}
.kings small{display:block;color:#c9b88f;font-size:13px}
#rotate{display:none;z-index:10}
@media (orientation: portrait){#rotate{display:flex}}`;

export function installStyles() {
  const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
  const r = document.createElement('div'); r.id = 'rotate'; r.className = 'ov';
  r.innerHTML = '<h1>Turn your phone sideways</h1><p>Hope Kingdom is played in landscape.</p>';
  document.body.appendChild(r);
}

function overlay(html) {
  const d = document.createElement('div'); d.className = 'ov'; d.innerHTML = html;
  document.body.appendChild(d);
  return d;
}

export function kingSelect(atlas, onPick) {
  const d = overlay('<h1>Choose your king</h1><div class="kings"></div>');
  const box = d.querySelector('.kings');
  for (const k of KINGS) {
    const b = document.createElement('button'); b.dataset.king = k;
    const c = document.createElement('canvas'); c.width = 76; c.height = 68;
    const f = atlas.meta[`king_${k}_0`], x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    x.drawImage(atlas.color, f.x, f.y, f.w, f.h, Math.round(38 - f.ax), 66 - f.ay, f.w, f.h);
    b.append(c, KING_NAME[k]);
    const sm = document.createElement('small'); sm.textContent = ITEM_NAME[k]; b.append(sm);
    b.onclick = () => { d.remove(); onPick(k); };
    box.appendChild(b);
  }
}

export function message(title, body, button, onClick) {
  const d = overlay(`<h1></h1><p></p><button class="go"></button>`);
  d.querySelector('h1').textContent = title; d.querySelector('p').textContent = body;
  const b = d.querySelector('button'); b.textContent = button;
  b.onclick = () => { d.remove(); onClick(); };
}
