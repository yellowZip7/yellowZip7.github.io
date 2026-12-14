import { CONFIG } from './config.js';
import { drawSprite } from './sprites.js';
import { BUTTONS } from './input.js';
import { townsfolk } from './spirit.js';

const DIGITS = ['111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001',
  '111100111001111', '111100111101111', '111001010010010', '111101111101111', '111101111001111'];

function number(ctx, n, x, y, color = '#fff6d8') {
  const s = String(Math.max(0, Math.floor(n)));
  for (let i = 0; i < s.length; i++) {
    const d = DIGITS[+s[i]];
    for (let p = 0; p < 15; p++) {
      if (d[p] !== '1') continue;
      ctx.fillStyle = '#1a1420'; ctx.fillRect(x + i * 4 + (p % 3) + 1, y + Math.floor(p / 3) + 1, 1, 1);
      ctx.fillStyle = color; ctx.fillRect(x + i * 4 + (p % 3), y + Math.floor(p / 3), 1, 1);
    }
  }
}

function button(ctx, b, draw) {
  ctx.globalAlpha = 0.7;
  ctx.fillStyle = '#1a1420'; ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.fillStyle = '#3a3448'; ctx.fillRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2);
  ctx.globalAlpha = 1;
  draw(b.x + b.w / 2, b.y + b.h / 2);
}

function arrow(ctx, cx, cy, dir) {
  ctx.fillStyle = '#efe4cf';
  for (let i = 0; i < 8; i++) ctx.fillRect(Math.round(cx - dir * 4 + dir * i), Math.round(cy - (8 - i)), 1, 2 * (8 - i));
}

export function drawHud(ctx, atlas, state) {
  drawSprite(ctx, atlas, 'coin', 10, 13);
  number(ctx, state.king.coins, 16, 7);

  const folk = townsfolk(state);
  if (folk.length) {
    const hope = folk.filter(p => !p.despaired).length / folk.length;
    const x = Math.round(CONFIG.VIEW_W / 2 - 40);
    ctx.fillStyle = '#1a1420'; ctx.fillRect(x - 1, 5, 82, 8);
    ctx.fillStyle = '#6a6672'; ctx.fillRect(x, 6, 80, 6);
    ctx.fillStyle = '#e9b830'; ctx.fillRect(x, 6, Math.round(80 * hope), 6);
    ctx.fillStyle = '#fff0a0'; ctx.fillRect(x, 6, Math.round(80 * hope), 1);
  }

  const c = state.clock;
  ctx.fillStyle = c.phase === 'night' ? '#9fb0e0' : '#ffe9a0';
  ctx.fillRect(CONFIG.VIEW_W - 12, 7, 5, 5);
  number(ctx, c.day, CONFIG.VIEW_W - 24, 7);

  button(ctx, BUTTONS.left, (x, y) => arrow(ctx, x, y, -1));
  button(ctx, BUTTONS.right, (x, y) => arrow(ctx, x, y, 1));
  button(ctx, BUTTONS.coin, (x, y) => drawSprite(ctx, atlas, 'coin', x, y + 4));
  button(ctx, BUTTONS.item, (x, y) => {
    const it = state.king.item, f = atlas.meta[`icon_${it.id}`];
    if (f) {
      const s = 28 / Math.max(f.w, f.h);
      ctx.drawImage(atlas.color, f.x, f.y, f.w, f.h, Math.round(x - f.w * s / 2), Math.round(y - f.h * s / 2), Math.round(f.w * s), Math.round(f.h * s));
    }
    if (it.cd > 0) {
      const full = CONFIG.ITEMS[it.id].cd, h = Math.ceil(36 * it.cd / full);
      ctx.fillStyle = 'rgba(10,8,16,0.65)'; ctx.fillRect(BUTTONS.item.x + 2, BUTTONS.item.y + 2 + 36 - h, 36, h);
    }
  });
}
