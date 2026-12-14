import { CONFIG } from './config.js';
import { drawSprite } from './sprites.js';
import { pipsFor } from './pips.js';

const { VIEW_W: VW, VIEW_H: VH, GROUND_Y: GY } = CONFIG;
const WATER_Y = GY + 6;
const SKY = ['#6fa2cf', '#80b0d6', '#94bddb', '#a9cadf', '#c4d6db', '#dcdcc8', '#ece0bc'];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const BORDER = 40;

const greyOf = hex => {
  const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  const l = Math.round((0.299 * r + 0.587 * g + 0.114 * b) * 0.8 + 20);
  return `rgb(${l},${l},${Math.min(255, l + 4)})`;
};

function mkCanvas(w, h) {
  const c = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h });
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  return [c, x];
}

// Deterministic per-position noise for scenery placement.
const hash = n => { let x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

export function createRenderer() {
  const [colC, colX] = mkCanvas(VW, VH);
  const [greyC, greyX] = mkCanvas(VW, VH);
  const [maskC, maskX] = mkCanvas(VW, VH);
  const [nightC, nightX] = mkCanvas(VW, VH);
  const maskData = maskX.createImageData(VW, VH);
  const effects = [];
  const anim = new Map();
  let shakeT = 0;

  function addEvents(events, state) {
    for (const e of events) {
      if (e.type === 'arrow' || e.type === 'strike') effects.push({ kind: e.type, from: e.from, to: e.to, t: 0, dur: 0.25 });
      else if (e.type === 'jumpscare') { shakeT = 0.3; anim.set('c' + e.id, { frame: 'fear_scare', t: 0.5 }); }
      else if (e.type === 'slam') anim.set('c' + e.id, { frame: 'sludge_slam', t: 0.4 });
      else if (e.type === 'item') {
        anim.set('king', { frame: 'cast', t: 0.6 });
        effects.push({ kind: e.id, x: e.x, t: 0, dur: e.id === 'spear' ? 0.9 : e.id === 'fertilizer' ? 1.2 : 0.7, seed: state.t });
      } else if (e.type === 'refused') effects.push({ kind: 'refused', x: e.x, t: 0, dur: 0.6 });
    }
  }

  function drawScenery(ctx, camX, grey, t) {
    SKY.forEach((c, i) => { ctx.fillStyle = grey ? greyOf(c) : c; ctx.fillRect(0, Math.floor(i * 80 / SKY.length), VW, Math.ceil(80 / SKY.length) + 1); });
    ctx.fillStyle = grey ? greyOf('#ece0bc') : '#ece0bc'; ctx.fillRect(0, 80, VW, GY - 80);
    for (const [base, amp, col, par, step] of [[70, 6, '#9fb6b0', 0.3, 40], [84, 5, '#86a49a', 0.45, 28]]) {
      ctx.fillStyle = grey ? greyOf(col) : col;
      const off = camX * par;
      for (let x = 0; x < VW; x++) {
        const wx = x + off, i = Math.floor(wx / step), f = (wx / step) - i;
        const y0 = base + (hash(i + base) * 2 - 1) * amp, y1 = base + (hash(i + 1 + base) * 2 - 1) * amp;
        const y = Math.round(y0 + (y1 - y0) * (3 * f * f - 2 * f * f * f));
        ctx.fillRect(x, y, 1, GY - y);
      }
    }
    const far = camX * 0.55;
    for (let i = Math.floor(far / 13) - 2; i < (far + VW) / 13 + 2; i++) {
      const x = i * 13 - far, pick = Math.floor(hash(i) * 4);
      const name = grey ? `tree_dead_${pick}` : (hash(i + 7) < 0.35 ? `tree_pine_${pick % 2}` : `tree_leafy_${pick}`);
      drawSprite(ctx, null || ctx.__atlas, name, x, GY - 14, { grey, alpha: 0.45 });
    }
    for (let i = Math.floor(camX / 23) - 2; i < (camX + VW) / 23 + 2; i++) {
      if (hash(i * 3.1) < 0.3) continue;
      const x = i * 23 - camX + Math.floor(hash(i) * 8), pick = Math.floor(hash(i + 2) * 4);
      const name = grey ? `tree_dead_${pick}` : (hash(i + 5) < 0.35 ? `tree_pine_${pick % 2}` : `tree_leafy_${pick}`);
      drawSprite(ctx, ctx.__atlas, name, x, GY, { grey });
    }
    ctx.fillStyle = grey ? greyOf('#5c9a3c') : '#5c9a3c'; ctx.fillRect(0, GY - 1, VW, 4);
    ctx.fillStyle = grey ? greyOf('#6b4a2e') : '#6b4a2e'; ctx.fillRect(0, GY + 3, VW, WATER_Y - GY - 3);
  }

  function buildingSprite(b) {
    if (!b.built) return 'site';
    if (b.type === 'hearth' || b.type === 'wall') return `${b.type}_${b.stage}`;
    if (b.type === 'farm') return b.growT < CONFIG.FARM_COIN_EVERY / 2 ? 'farm_young' : 'farm';
    return b.type;
  }

  function drawEntities(ctx, state, camX, grey, t) {
    const A = ctx.__atlas;
    for (const v of state.villages) if (!v.destroyed) drawSprite(ctx, A, `village_${v.kind}`, v.x - camX, GY, { grey });
    for (const b of state.buildings) drawSprite(ctx, A, buildingSprite(b), b.x - camX, GY, { grey });
    if (!grey) for (const b of state.buildings) drawPips(ctx, b, state, camX);
    for (const c of state.groundCoins) drawSprite(ctx, A, 'coin', c.x - camX, GY - 1, { grey });
    for (const p of state.people) {
      const a = anim.get('p' + p.id) || { lastX: p.x, walk: 0 };
      if (Math.abs(p.x - a.lastX) > 0.01) a.walk += 1;
      a.lastX = p.x; anim.set('p' + p.id, a);
      const job = p.job;
      const name = p.despaired ? `person_${job}_despair` : `person_${job}_${Math.floor(t * 4) % 2 && a.walk ? 1 : 0}`;
      drawSprite(ctx, A, name, p.x - camX, GY, { grey, flip: (p.dir || 1) < 0 });
      if (!p.despaired && (job === 'archer' || job === 'knight')) {
        if (state.buffs.spearT > 0) { ctx.fillStyle = '#c4262e'; ctx.fillRect(Math.round(p.x - camX), GY - 26, 1, 2); }
        if (state.buffs.gloveT > 0) { ctx.fillStyle = '#f0c23a'; ctx.fillRect(Math.round(p.x - camX) + 1, GY - 26, 1, 2); }
      }
      if (p.sludgedT > 0) { ctx.fillStyle = '#77757c'; ctx.fillRect(Math.round(p.x - camX) - 3, GY - 22, 6, 3); }
    }
    for (const c of state.creatures) {
      const a = anim.get('c' + c.id);
      const name = a && a.t > 0 ? a.frame : (c.kind === 'fear' ? `fear_crawl_${Math.floor(t * 5) % 2}` : `sludge_${Math.floor(t * 2) % 2}`);
      drawSprite(ctx, A, name, c.x - camX, GY, { grey, flip: c.dir < 0 });
    }
  }

  // The king is hope itself: he is always drawn in colour, even on grey land.
  function drawKing(ctx, state, camX, t) {
    const k = state.king, ka = anim.get('king');
    const moving = Math.abs(k.x - (anim.get('kx') ?? k.x)) > 0.01; anim.set('kx', k.x);
    const kname = ka && ka.t > 0 ? `king_${k.type}_cast` : `king_${k.type}_${moving ? Math.floor(t * 8) % 4 : 0}`;
    drawSprite(ctx, ctx.__atlas, kname, k.x - camX, GY, { flip: k.dir < 0 });
  }

  // Coin slots above anything that takes coins; a hammer mark when paid and waiting for builders.
  function drawPips(ctx, b, state, camX) {
    const p = pipsFor(b, state);
    if (!p || (p.filled === 0 && !p.queued && !p.waiting && Math.abs(state.king.x - b.x) > 30)) return;
    const x0 = Math.round(b.x - camX - (p.total * 4 - 1) / 2), y = GY - (b.built ? 8 : 26);
    const top = b.built ? GY - (ctx.__atlas.meta[buildingSprite(b)]?.ay ?? 20) - 6 : y;
    for (let i = 0; i < p.total; i++) {
      ctx.fillStyle = '#1a1420'; ctx.fillRect(x0 + i * 4 - 1, top - 1, 5, 5);
      ctx.fillStyle = i < p.filled ? '#e9b830' : '#4a4452'; ctx.fillRect(x0 + i * 4, top, 3, 3);
    }
    if (p.queued) {
      const hx = Math.round(b.x - camX) - 2, hy = top - 8;
      ctx.fillStyle = '#80603e'; ctx.fillRect(hx + 2, hy + 2, 1, 5);
      ctx.fillStyle = '#c4ccd8'; ctx.fillRect(hx, hy, 5, 2);
    }
    for (let i = 0; i < (p.waiting || 0); i++) { ctx.fillStyle = '#efe4cf'; ctx.fillRect(x0 + i * 3, top - 5, 2, 2); }
  }

  function drawFog(ctx, t) {
    for (let y = 40; y < GY + 2; y += 2) {
      const a = 0.18 + 0.14 * Math.sin(y * 0.35 + t * 0.6) * Math.sin(y * 0.09 - t * 0.3);
      ctx.fillStyle = `rgba(201,202,205,${Math.max(0, a * (y > 70 ? 1 : (y - 40) / 30)).toFixed(3)})`;
      ctx.fillRect(0, y, VW, 2);
    }
  }

  function buildMask(state, camX) {
    const d = maskData.data;
    for (let x = 0; x < VW; x++) {
      const wx = x + camX;
      const out = wx < state.land.l ? state.land.l - wx : wx > state.land.r ? wx - state.land.r : 0;
      const f = Math.min(1, out / BORDER);
      for (let y = 0; y < VH; y++) {
        const i = (y * VW + x) * 4;
        d[i + 3] = f >= 1 || (f > 0 && f * 16 > BAYER[(y & 3) * 4 + (x & 3)]) ? 255 : 0;
      }
    }
    maskX.putImageData(maskData, 0, 0);
  }

  function drawEffects(ctx, state, camX, dt) {
    for (const e of effects) {
      e.t += dt;
      const p = Math.min(1, e.t / e.dur);
      if (e.kind === 'arrow' || e.kind === 'strike') {
        const x = e.from + (e.to - e.from) * p - camX, y = GY - 14 - Math.sin(p * Math.PI) * (e.kind === 'arrow' ? 12 : 2);
        ctx.fillStyle = e.kind === 'arrow' ? '#3a2a1a' : '#e8e4da'; ctx.fillRect(Math.round(x), Math.round(y), 3, 1);
      } else if (e.kind === 'spear') {
        for (let i = 0; i < 12; i++) {
          const sx = e.x - 90 + hash(i + e.seed) * 180 - camX + p * 30, sy = -20 + p * (GY + 10) - hash(i * 2 + e.seed) * 60;
          if (sy > GY) continue;
          ctx.fillStyle = '#14101a'; ctx.fillRect(Math.round(sx), Math.round(sy), 2, 6);
          ctx.fillStyle = '#c4ccd8'; ctx.fillRect(Math.round(sx), Math.round(sy) + 6, 2, 2);
        }
      } else if (e.kind === 'fertilizer') {
        for (let i = 0; i < 30; i++) {
          const sx = e.x + 8 + hash(i + e.seed) * 40 - camX, sy = GY - 40 + p * 40 * hash(i * 3 + e.seed) + p * 10;
          ctx.fillStyle = ['#fff3a0', '#e6d55a', '#b8e06a', '#7cc45a'][i % 4]; ctx.fillRect(Math.round(sx), Math.round(sy), 1, 1);
        }
      } else if (e.kind === 'glove') {
        ctx.fillStyle = '#ffe896';
        for (let i = 0; i < 12; i++) {
          const a = i / 12 * Math.PI * 2, r = 6 + p * 14;
          ctx.fillRect(Math.round(state.king.x - camX + Math.cos(a) * r), Math.round(GY - 62 + Math.sin(a) * r), 1, 1);
        }
      } else if (e.kind === 'refused') {
        ctx.fillStyle = '#c4262e'; ctx.fillRect(Math.round(e.x - camX) - 2, GY - 30 - p * 6, 5, 1);
      }
    }
    for (let i = effects.length - 1; i >= 0; i--) if (effects[i].t >= effects[i].dur) effects.splice(i, 1);
    const it = state.king.item;
    if (it.id === 'grimoire' && it.activeT > 0) {
      const cx = it.x - camX, r = CONFIG.ITEMS.grimoire.r;
      for (let x = Math.floor(cx - r); x <= cx + r; x++) {
        for (let y = GY - 3; y <= GY + 2; y++) if ((x + y) % 2 === 0) { ctx.fillStyle = 'rgba(95,212,122,0.6)'; ctx.fillRect(x, y, 1, 1); }
        if ((x * 7) % 11 === 0) { ctx.fillStyle = 'rgba(166,240,178,0.35)'; ctx.fillRect(x, GY - 40, 1, 38); }
      }
      for (let i = 0; i < 16; i++) {
        const mx = cx - r + hash(i) * 2 * r, my = GY - ((state.t * 12 + hash(i + 3) * 40) % 40);
        ctx.fillStyle = '#a6f0b2'; ctx.fillRect(Math.round(mx), Math.round(my), 2, 2);
      }
    }
  }

  function drawNight(ctx, state, camX) {
    const c = state.clock;
    let dark = 0;
    if (c.phase === 'night') dark = Math.min(1, c.phaseT / 4) * (c.phaseT > CONFIG.NIGHT_S - 4 ? (CONFIG.NIGHT_S - c.phaseT) / 4 : 1);
    else if (c.phaseT > CONFIG.DAY_S - 6) dark = (c.phaseT - (CONFIG.DAY_S - 6)) / 6 * 0.6;
    if (dark <= 0) return;
    nightX.globalCompositeOperation = 'source-over';
    nightX.clearRect(0, 0, VW, VH);
    nightX.fillStyle = `rgba(12,16,44,${(0.55 * dark).toFixed(3)})`;
    nightX.fillRect(0, 0, VW, VH);
    nightX.globalCompositeOperation = 'destination-out';
    const hearth = state.buildings.find(b => b.type === 'hearth');
    for (const [x, r] of [[hearth.x, 40 + hearth.stage * 20], [state.king.x, 30]]) {
      const g = nightX.createRadialGradient(x - camX, GY - 20, 4, x - camX, GY - 20, r);
      g.addColorStop(0, 'rgba(0,0,0,0.9)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      nightX.fillStyle = g; nightX.fillRect(0, 0, VW, VH);
    }
    ctx.drawImage(nightC, 0, 0);
  }

  function drawWater(ctx) {
    for (let y = WATER_Y; y < VH; y++) {
      const src = 2 * WATER_Y - y - 1;
      if (src < 0) continue;
      const shift = Math.round(Math.sin(y * 0.9) * 1.2);
      ctx.drawImage(ctx.canvas, 0, src, VW, 1, shift, y, VW, 1);
    }
    ctx.fillStyle = 'rgba(44,74,102,0.5)';
    ctx.fillRect(0, WATER_Y, VW, VH - WATER_Y);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    for (let y = WATER_Y + 2; y < VH; y += 3) for (let x = (y * 5) % 7; x < VW; x += 7) ctx.fillRect(x, y, 2, 1);
  }

  return {
    addEvents,
    camera(state) {
      return Math.round(Math.max(0, Math.min(CONFIG.WORLD_W - VW, state.king.x - VW / 2)));
    },
    render(ctx, atlas, state, camX, dt) {
      const t = state.t;
      for (const a of anim.values()) if (a.t > 0) a.t -= dt;
      colX.__atlas = greyX.__atlas = atlas;
      colX.clearRect(0, 0, VW, VH); greyX.clearRect(0, 0, VW, VH);
      drawScenery(colX, camX, false, t); drawEntities(colX, state, camX, false, t);
      drawScenery(greyX, camX, true, t); drawEntities(greyX, state, camX, true, t); drawFog(greyX, t);
      buildMask(state, camX);
      greyX.globalCompositeOperation = 'destination-in'; greyX.drawImage(maskC, 0, 0); greyX.globalCompositeOperation = 'source-over';
      colX.drawImage(greyC, 0, 0);
      drawKing(colX, state, camX, t);
      drawEffects(colX, state, camX, dt);
      drawNight(colX, state, camX);
      let sx = 0;
      if (shakeT > 0) { shakeT -= dt; sx = Math.round(Math.sin(t * 90) * 2); }
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, VW, VH);
      ctx.drawImage(colC, 0, 0, VW, WATER_Y, sx, 0, VW, WATER_Y);
      drawWater(ctx);
    },
  };
}
