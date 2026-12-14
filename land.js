// Hope land is one coloured stretch [l, r]; everything outside is grey despair land.
export function isHopeLand(state, x) {
  return x >= state.land.l && x <= state.land.r;
}

export function expandLandTo(state, x) {
  if (x < state.land.l) state.land.l = x;
  if (x > state.land.r) state.land.r = x;
}
