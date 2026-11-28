/* Wiggle Buddy: TripoSR (Stability AI + Tripo AI, MIT) running inside the browser, no server.
   in:  {img: Float32Array 3x512x512 (RGB 0..1, subject on mid grey, 0.85 fill)}
   out: {pos: Float32Array, idx: Uint32Array, col: Float32Array (rgb per vertex)} in model space:
        x right, y up, z towards the viewer (front of the face). */
importScripts('ort/ort.wasm.min.js');
ort.env.wasm.wasmPaths = new URL('ort/', self.location.href).href;
ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(8, navigator.hardwareConcurrency || 4) : 1;
const NPARTS = 13, R = 128, RAD = 0.87, ISO = 25, CHUNK = 131072;
let enc = null, dec = null;
const say = (stage, p) => postMessage({ type: 'progress', stage, p });

// the model is downloaded once from Hugging Face (TripoSR ONNX export, int8) and kept in the browser cache
const HF = 'https://huggingface.co/fernandotonon/QtMeshEditor-triposr-onnx/resolve/main/';
async function getBig(url, stage) {
  let c = null; try { c = await caches.open('wb-tsr-hf-1'); const hit = await c.match(url); if (hit) { say(stage, 1); return new Uint8Array(await hit.arrayBuffer()) } } catch (e) { c = null }
  const r = await fetch(url); if (!r.ok) throw new Error('could not download the 3D brain (' + r.status + ')');
  const total = +r.headers.get('content-length') || 0, rd = r.body.getReader(), parts = []; let got = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; if (total) say(stage, got / total) }
  const all = new Uint8Array(got); let o = 0; for (const p of parts) { all.set(p, o); o += p.length }
  if (c) { try { await c.put(url, new Response(all)) } catch (e) { } }
  return all;
}

async function ensure() {
  if (enc && dec) return;
  say('download', 0);
  const model = await getBig(HF + 'triposr_encoder_int8.onnx', 'download');
  say('load', 0);
  enc = await ort.InferenceSession.create(model, { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
  const d = await getBig(HF + 'triposr_decoder.onnx', 'load');
  dec = await ort.InferenceSession.create(d, { executionProviders: ['wasm'] });
}

async function decode(codes, pts, want) {
  const n = pts.length / 3, dens = want === 'd' ? new Float32Array(n) : null, cols = want === 'c' ? new Float32Array(n * 3) : null;
  for (let i = 0; i < n; i += CHUNK) {
    const m = Math.min(CHUNK, n - i);
    const out = await dec.run({ scene_codes: codes, points: new ort.Tensor('float32', pts.subarray(i * 3, (i + m) * 3), [1, m, 3]) });
    if (dens) dens.set(out.density.data, i); else cols.set(out.color.data, i * 3);
    if (want === 'd') say('shape', (i + m) / n);
  }
  return dens || cols;
}

// surface nets: one vertex per surface cell, quads across every sign-changing grid edge
function nets(D) {
  const RR = R * R, at = (x, y, z) => D[x * RR + y * R + z], vid = new Int32Array(RR * R).fill(-1), P = [];
  for (let x = 0; x < R - 1; x++) for (let y = 0; y < R - 1; y++) for (let z = 0; z < R - 1; z++) {
    const v = []; let m = 0;
    for (let c = 0; c < 8; c++) { const s = at(x + (c & 1), y + (c >> 1 & 1), z + (c >> 2 & 1)); v.push(s); if (s > 0) m |= 1 << c }
    if (m === 0 || m === 255) continue;
    let sx = 0, sy = 0, sz = 0, k = 0;
    for (let a = 0; a < 8; a++) for (const b of [a | 1, a | 2, a | 4]) {
      if (b === a) continue; if ((v[a] > 0) === (v[b] > 0)) continue;
      const t = v[a] / (v[a] - v[b]);
      sx += (a & 1) + ((b & 1) - (a & 1)) * t; sy += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; sz += (a >> 2 & 1) + ((b >> 2 & 1) - (a >> 2 & 1)) * t; k++;
    }
    vid[x * RR + y * R + z] = P.length / 3; P.push(x + sx / k, y + sy / k, z + sz / k);
  }
  const I = [], cell = (x, y, z) => vid[x * RR + y * R + z];
  for (let x = 0; x < R - 1; x++) for (let y = 0; y < R - 1; y++) for (let z = 0; z < R - 1; z++) {
    const s0 = at(x, y, z) > 0;
    // edge along x (needs y,z >= 1), along y (x,z >= 1), along z (x,y >= 1)
    const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) I.push(a, c, b, a, d, c); else I.push(a, b, c, a, c, d) };
    if (y > 0 && z > 0 && s0 !== (at(x + 1, y, z) > 0)) quad(cell(x, y - 1, z - 1), cell(x, y, z - 1), cell(x, y, z), cell(x, y - 1, z), s0);
    if (x > 0 && z > 0 && s0 !== (at(x, y + 1, z) > 0)) quad(cell(x - 1, y, z - 1), cell(x - 1, y, z), cell(x, y, z), cell(x, y, z - 1), s0);
    if (x > 0 && y > 0 && s0 !== (at(x, y, z + 1) > 0)) quad(cell(x - 1, y - 1, z), cell(x, y - 1, z), cell(x, y, z), cell(x - 1, y, z), s0);
  }
  return { P: Float32Array.from(P), I: Uint32Array.from(I) };
}

// keep only the biggest connected piece (drops floating crumbs)
function biggest(P, I) {
  const n = P.length / 3, par = Int32Array.from({ length: n }, (_, i) => i), f = i => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i] } return i };
  for (let t = 0; t < I.length; t += 3) { const a = f(I[t]), b = f(I[t + 1]), c = f(I[t + 2]); par[b] = a; par[f(c)] = a }
  const cnt = new Map(); for (let i = 0; i < n; i++) { const r = f(i); cnt.set(r, (cnt.get(r) || 0) + 1) }
  let best = -1, bc = 0; for (const [r, c] of cnt) if (c > bc) { bc = c; best = r }
  const map = new Int32Array(n).fill(-1), NP = []; for (let i = 0; i < n; i++) if (f(i) === best) { map[i] = NP.length / 3; NP.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]) }
  const NI = []; for (let t = 0; t < I.length; t += 3) { const a = map[I[t]]; if (a >= 0) NI.push(a, map[I[t + 1]], map[I[t + 2]]) }
  return { P: Float32Array.from(NP), I: Uint32Array.from(NI) };
}

onmessage = async e => {
  try {
    await ensure();
    say('think', 0);
    const t0 = Date.now();
    const out = await enc.run({ image: new ort.Tensor('float32', e.data.img, [1, 3, 512, 512]) });
    const codes = out[enc.outputNames[0]];
    say('shape', 0);
    const g = i => -RAD + i * 2 * RAD / (R - 1), pts = new Float32Array(R * R * R * 3);
    let q = 0; for (let x = 0; x < R; x++) for (let y = 0; y < R; y++) for (let z = 0; z < R; z++) { pts[q++] = g(x); pts[q++] = g(y); pts[q++] = g(z) }
    const D = await decode(codes, pts, 'd'); for (let i = 0; i < D.length; i++) D[i] -= ISO;
    say('paint', 0);
    let { P, I } = nets(D); ({ P, I } = biggest(P, I));
    for (let i = 0; i < P.length; i++) P[i] = g(P[i]);           // grid -> model units
    const col = await decode(codes, P, 'c');
    // stand it up, face towards +z: (x,y,z) -> (y, z, x)
    const pos = new Float32Array(P.length);
    for (let i = 0; i < P.length; i += 3) { pos[i] = P[i + 1]; pos[i + 1] = P[i + 2]; pos[i + 2] = P[i] }
    postMessage({ type: 'done', pos, idx: I, col, ms: Date.now() - t0 }, [pos.buffer, I.buffer, col.buffer]);
  } catch (err) { postMessage({ type: 'error', message: String(err && err.message || err) }) }
};
