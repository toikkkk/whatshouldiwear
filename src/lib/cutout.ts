// Pembersihan foto baju berlatar transparan (dipakai saat upload & saat menyusun outfit).

/** Hapus bercak yang terpisah dari baju; bagian ≥ `min` × bagian terbesar tetap (mis. sepasang sepatu). */
export function removeIslands(px: Uint8ClampedArray, w: number, h: number, min = 0.08) {
  const k = 4; // grid kasar supaya pencarian komponen cepat
  const gw = Math.ceil(w / k), gh = Math.ceil(h / k);
  const on = new Uint8Array(gw * gh);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (px[(y * w + x) * 4 + 3] > 0) on[((y / k) | 0) * gw + ((x / k) | 0)] = 1;
  const lab = new Int32Array(gw * gh);
  const sizes = [0];
  const stack: number[] = [];
  for (let i = 0; i < on.length; i++) {
    if (!on[i] || lab[i]) continue;
    const id = sizes.length;
    let n = 0;
    lab[i] = id;
    stack.push(i);
    while (stack.length) {
      const c = stack.pop()!;
      n++;
      const cx = c % gw, cy = (c / gw) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cx + dx, ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= gw || ny >= gh) continue;
        const j = ny * gw + nx;
        if (on[j] && !lab[j]) {
          lab[j] = id;
          stack.push(j);
        }
      }
    }
    sizes.push(n);
  }
  const big = Math.max(0, ...sizes);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const l = lab[((y / k) | 0) * gw + ((x / k) | 0)];
      if (l && sizes[l] < min * big) px[(y * w + x) * 4 + 3] = 0;
    }
}

/** Hasil pemotong latar: alpha rendah (bercak sisa latar) dibuang & tepi dipertegas, lalu bercak kecil dihapus. */
export function cleanAlpha(px: Uint8ClampedArray, w: number, h: number) {
  for (let i = 3; i < px.length; i += 4) px[i] = Math.round(255 * Math.min(1, Math.max(0, (px[i] - 110) / 110)));
  removeIslands(px, w, h);
}
