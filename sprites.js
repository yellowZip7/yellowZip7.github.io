// Loads the sprite atlas (colour and grey) and draws frames by name, anchored at their feet.
function loadImage(src) {
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
}

export async function loadAtlas(base = './') {
  const [meta, color, grey] = await Promise.all([
    fetch(base + 'atlas.json').then(r => r.json()), loadImage(base + 'atlas.png'), loadImage(base + 'atlas_grey.png'),
  ]);
  return { meta, color, grey };
}

export function drawSprite(ctx, atlas, name, x, y, { grey = false, flip = false, alpha = 1 } = {}) {
  const f = atlas.meta[name];
  if (!f) return;
  const img = grey ? atlas.grey : atlas.color;
  const dx = Math.round(flip ? x - (f.w - f.ax) : x - f.ax);
  const dy = Math.round(y - f.ay);
  if (alpha !== 1) ctx.globalAlpha = alpha;
  if (flip) {
    ctx.save(); ctx.translate(dx + f.w, dy); ctx.scale(-1, 1);
    ctx.drawImage(img, f.x, f.y, f.w, f.h, 0, 0, f.w, f.h);
    ctx.restore();
  } else {
    ctx.drawImage(img, f.x, f.y, f.w, f.h, dx, dy, f.w, f.h);
  }
  if (alpha !== 1) ctx.globalAlpha = 1;
}
