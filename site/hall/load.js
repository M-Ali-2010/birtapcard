/* Загрузка: сжатая геометрия, картинки, ход загрузки */
/** Распаковка gzip для старых браузеров без DecompressionStream */
function gunzip(src) {
  let p = 10, bit = 0, buf = 0
  const f = src[3]
  if (f & 4) p += 2 + src[p] + (src[p + 1] << 8)
  if (f & 8) while (src[p++]);
  if (f & 16) while (src[p++]);
  if (f & 2) p += 2
  const out = new Uint8Array(new DataView(src.buffer, src.byteOffset).getUint32(src.length - 4, true))
  let o = 0
  const bits = (n) => { while (bit < n) { buf |= src[p++] << bit; bit += 8 } const v = buf & ((1 << n) - 1); buf >>>= n; bit -= n; return v }
  const tree = (l) => { const c = new Uint16Array(16), s = new Uint16Array(l.length), at = new Uint16Array(16); for (const x of l) c[x]++; c[0] = 0; for (let i = 1; i < 16; i++) at[i] = at[i - 1] + c[i - 1]; l.forEach((x, i) => { if (x) s[at[x]++] = i }); return { c, s } }
  const sym = ({ c, s }) => { let code = 0, first = 0, ix = 0; for (let l = 1; l < 16; l++) { code |= bits(1); const n = c[l]; if (code - n < first) return s[ix + (code - first)]; ix += n; first = (first + n) << 1; code <<= 1 } throw new Error('gzip') }
  const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LE = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0]
  const DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], DE = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13]
  for (let last = 0; !last;) {
    last = bits(1)
    const type = bits(2)
    if (!type) { buf = bit = 0; const n = src[p] | (src[p + 1] << 8); p += 4; out.set(src.subarray(p, p + n), o); p += n; o += n; continue }
    let L, D
    if (type === 1) { const l = Array.from({ length: 288 }, (_, i) => i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8); L = tree(l); D = tree(Array(30).fill(5)) } else {
      const hl = bits(5) + 257, hd = bits(5) + 1, hc = bits(4) + 4, cl = Array(19).fill(0), ord = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]
      for (let i = 0; i < hc; i++) cl[ord[i]] = bits(3)
      const c = tree(cl), l = []
      while (l.length < hl + hd) { const s = sym(c); if (s < 16) l.push(s); else { const v = s === 16 ? l[l.length - 1] : 0; let n = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); while (n--) l.push(v) } }
      L = tree(l.slice(0, hl)); D = tree(l.slice(hl))
    }
    for (;;) { const s = sym(L); if (s < 256) out[o++] = s; else if (s === 256) break; else { const n = LB[s - 257] + bits(LE[s - 257]), d = sym(D), q = DB[d] + bits(DE[d]); for (let i = 0; i < n; i++, o++) out[o] = out[o - q] } }
  }
  return out
}
async function fetchBytes(url, tick) {
  const r = await fetch(url)
  if (!r.ok) throw new Error(url + ' ' + r.status)
  if (!r.body?.getReader) { const b = new Uint8Array(await r.arrayBuffer()); tick?.(b.length); return b }
  const rd = r.body.getReader(), got = []
  let n = 0
  for (;;) { const { done, value } = await rd.read(); if (done) break; got.push(value); n += value.length; tick?.(n) }
  const all = new Uint8Array(n)
  n = 0
  for (const g of got) { all.set(g, n); n += g.length }
  return all
}
async function unzip(u8) {
  if (u8[0] !== 31 || u8[1] !== 139) return u8.slice()
  if (typeof DecompressionStream === 'function') try { return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()) } catch {}
  return gunzip(u8)
}
const loadImage = (url) => new Promise((ok, no) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => ok(i)); i.onerror = () => no(new Error('картинка ' + url.slice(0, 60))); i.src = url })
