// 升目の決まり：量のある水が低い所へ流れ、冷やすと凍って雪が積もり、離すと溶けて水になる。絵とは無関係に動く
export function createField({ w, h, n = 4, height, spring = [], grass }) {
  const nx = w * n, ny = h * n, N = nx * ny, d = 1 / n, a = () => new Float32Array(N), F = { nx, ny, H: a(), S: a(), W: a(), I: a(), G: a(), VX: a(), VY: a() }, qx = a(), qy = a(), src = a();
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = (i + .5) * d, y = (j + .5) * d, k = j * nx + i; F.H[k] = height(x, y); F.G[k] = grass ? grass(x, y) : 1; for (const s of spring) if (Math.hypot(x - s.x, y - s.y) < s.r) src[k] = s.q; }
  const { H, S, W, I, VX, VY } = F, g = 9;
  F.ring = null; F.freeze = 1.1; F.snow = .55; F.melt = .35; F.talus = .95;
  F.step = (dt) => {
    const R = F.ring;
    for (let j = 0, k = 0; j < ny; j++) for (let i = 0; i < nx; i++, k++) {
      if (src[k]) W[k] += src[k] * dt; const x = (i + .5) * d, y = (j + .5) * d, cold = R && Math.hypot(x - R.x, y - R.y) < R.r;
      if (cold) { const m = Math.min(W[k], F.freeze * dt); W[k] -= m; I[k] += m; if (I[k] < .02 && W[k] < .02) S[k] = Math.min(1.6, S[k] + F.snow * dt * (R.k ?? 1) * (1 - .75 * Math.pow(Math.hypot(x - R.x, y - R.y) / R.r, 3))); } // 冬：水は凍り、地面には雪が積もる
      else { const m = Math.min(S[k], F.melt * dt * (.4 + S[k])), e = Math.min(I[k], F.melt * .8 * dt); S[k] -= m; W[k] += m * .8; I[k] -= e; W[k] += e; } // 春：溶けた分だけ水になる
      if (W[k] > 0) W[k] = Math.max(0, W[k] - .004 * dt);
    }
    // 積もった雪は、急な縁がくずれて坂になる（踏み台・坂として歩ける）
    const lim = F.talus * d; for (let j = 1, k; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { k = j * nx + i; if (S[k] < .02) continue; const z = H[k] + S[k] + I[k]; for (const o of [1, -1, nx, -nx]) { const e = z - H[k + o] - S[k + o] - I[k + o] - lim; if (e > 0 && S[k] > .02) { const m = Math.min(S[k] * .2, e * .22, dt * 3); S[k] -= m; S[k + o] += m; } } }
    // 隣との水面の差で流れる
    const B = (k) => H[k] + S[k] + I[k], fr = (q, hf) => q / (1 + g * dt * .0016 * Math.abs(q) / Math.pow(hf, 2.33));
    for (let j = 0, k = 0; j < ny; j++) for (let i = 0; i < nx; i++, k++) {
      if (i < nx - 1) { const b0 = B(k), b1 = B(k + 1), s0 = b0 + W[k], s1 = b1 + W[k + 1], hf = Math.max(s0, s1) - Math.max(b0, b1); qx[k] = hf > .004 ? fr(qx[k] - g * hf * dt * (s1 - s0) / d, hf) : 0; const c = hf * .32 * d / dt; qx[k] = Math.max(-c, Math.min(c, qx[k])); }
      if (j < ny - 1) { const b0 = B(k), b1 = B(k + nx), s0 = b0 + W[k], s1 = b1 + W[k + nx], hf = Math.max(s0, s1) - Math.max(b0, b1); qy[k] = hf > .004 ? fr(qy[k] - g * hf * dt * (s1 - s0) / d, hf) : 0; const c = hf * .32 * d / dt; qy[k] = Math.max(-c, Math.min(c, qy[k])); }
    }
    for (let j = 0, k = 0; j < ny; j++) for (let i = 0; i < nx; i++, k++) { const out = Math.max(0, i < nx - 1 ? qx[k] : 0) + Math.max(0, i ? -qx[k - 1] : 0) + Math.max(0, j < ny - 1 ? qy[k] : 0) + Math.max(0, j ? -qy[k - nx] : 0), m = W[k] * d / dt; if (out > m && out > 0) { const s = m / out; if (qx[k] > 0) qx[k] *= s; if (i && qx[k - 1] < 0) qx[k - 1] *= s; if (qy[k] > 0) qy[k] *= s; if (j && qy[k - nx] < 0) qy[k - nx] *= s; } }
    for (let j = 0, k = 0; j < ny; j++) for (let i = 0; i < nx; i++, k++) { const l = i ? qx[k - 1] : 0, u = j ? qy[k - nx] : 0; W[k] = Math.max(0, W[k] + dt / d * (l - qx[k] + u - qy[k])); if (i === 0 || j === 0 || i === nx - 1 || j === ny - 1) W[k] *= .90; const h = Math.max(.05, W[k]); VX[k] += ((l + qx[k]) * .5 / h - VX[k]) * .2; VY[k] += ((u + qy[k]) * .5 / h - VY[k]) * .2; }
  };
  F.at = (a, x, y) => a[Math.max(0, Math.min(ny - 1, Math.floor(y * n))) * nx + Math.max(0, Math.min(nx - 1, Math.floor(x * n)))];
  return F;
}
