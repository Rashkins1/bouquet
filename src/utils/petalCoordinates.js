// Invisible positioning guides for a bouquet of flowers, wrapped in pink paper.
// Nothing here is ever rendered: every surface below only tells sentences where to stand.
import * as THREE from 'three'
import { v3, COMP, rng32, Picker, lerpColor, layLine, pushWord, pack } from './typographyPlacement'

const DEG = Math.PI / 180
const GOLDEN = 137.50776 * DEG
const clamp = THREE.MathUtils.clamp
const smooth = THREE.MathUtils.smoothstep

// A central reference stem used by the camera.
export const STEM = {
  P0: v3(0, 0, 0),
  P1: v3(0.1, 2.0, 0.0),
  P2: v3(-0.05, 4.2, 0.1),
  P3: v3(0, 6.2, 0),
}

const PAL = {
  stem: [[0, '#0d3524'], [0.5, '#1d6a45'], [1, '#4f9d6e']],
  leaf: [[0, '#13492f'], [0.45, '#2f8f5c'], [1, '#a8d8b0']],
  sepal: [[0, '#164a31'], [1, '#86c196']],
  // soft pastel pink wrapping paper, deeper in the folds
  wrap: [[0, '#a83a68'], [0.25, '#cf6692'], [0.5, '#e98db4'], [0.75, '#f7b4cf'], [1, '#ffdbe8']],
  ribbon: [[0, '#d95c8e'], [0.35, '#f08ab2'], [0.65, '#ffb9d4'], [1, '#ffe3ef']],
  euc: [[0, '#3a5a4a'], [0.45, '#6c9478'], [1, '#b9d2b4']],
  eucStem: [[0, '#4a3f32'], [0.5, '#6a5a44'], [1, '#8a7a5e']],
  baby: [[0, '#efe6e2'], [0.5, '#fff7fb'], [1, '#ffffff']],
}

// ---- flower type palettes / shapes ----
const TYPES = {
  rose: {
    petal: [[0, '#6a0f34'], [0.25, '#a81c54'], [0.5, '#d8407a'], [0.75, '#f28ab0'], [1, '#ffd0e0']],
    innerPetal: [[0, '#5a0b2c'], [0.35, '#941448'], [0.75, '#cc3470'], [1, '#f080a8']],
    edge: [[0, '#f8a8c3'], [0.55, '#fbc9d3'], [1, '#ffe2ea']],
    centre: [[0, '#fbedc8'], [0.5, '#ecc58a'], [1, '#c9607f']],
    tints: ['#c82864', '#e85890', '#ffb0cc', '#f078a4'],
    count: 40, layers: 'spiral', shape: 'rose', hasSepals: true, centreKind: 'spiral',
  },
  carnation: {
    petal: [[0, '#8a1840'], [0.25, '#c83868'], [0.5, '#ec6a94'], [0.75, '#f8a0bc'], [1, '#ffd8e4']],
    innerPetal: [[0, '#9a1e48'], [0.4, '#d84a7a'], [0.8, '#f78cac'], [1, '#ffc8da']],
    edge: [[0, '#ffb8cc'], [0.5, '#ffd8e6'], [1, '#fff0f4']],
    centre: [[0, '#f7d6c8'], [0.5, '#f0b8c8'], [1, '#d86a8a']],
    tints: ['#d4336a', '#f06a96', '#ffbfd4', '#e85a88'],
    count: 34, layers: 'ruffle', shape: 'ruffle', hasSepals: true, centreKind: 'tuft',
  },
  lily: {
    petal: [[0, '#f2dce6'], [0.18, '#fff5f8'], [0.45, '#ffffff'], [0.75, '#ffffff'], [1, '#ffffff']],
    innerPetal: [[0, '#f5e2ea'], [0.25, '#fff8fa'], [0.6, '#ffffff'], [1, '#ffffff']],
    edge: [[0, '#ffffff'], [0.6, '#ffffff'], [1, '#fff7fa']],
    centre: [[0, '#8a5a1a'], [0.5, '#d4a030'], [1, '#f2d060']],
    tints: ['#ffffff', '#fffafb', '#fff5f8', '#ffffff'],
    count: 6, layers: 'lily', shape: 'lily', hasSepals: false, centreKind: 'stamen',
    stripe: '#f0c8d6', freckle: '#e3b8c8',
  },
  lilybud: {
    petal: [[0, '#4f6a34'], [0.3, '#7f9850'], [0.58, '#c99a96'], [0.8, '#f08fb4'], [1, '#ffc8dc']],
    innerPetal: [[0, '#5a743c'], [0.4, '#93a860'], [0.7, '#e09aae'], [1, '#ffd0e0']],
    edge: [[0, '#c8d6a0'], [0.5, '#f0c0cc'], [1, '#ffe0ea']],
    centre: [[0, '#4a3a20'], [1, '#8a7a40']],
    tints: ['#f08fb4', '#ffc0d6', '#e07aa6', '#c8d6a0'],
    count: 3, layers: 'bud', shape: 'lily', hasSepals: false, centreKind: 'none',
  },
  tulip: {
    petal: [[0, '#7a1040'], [0.3, '#b82258'], [0.6, '#e84880'], [0.85, '#ff8fb2'], [1, '#ffc6d8']],
    innerPetal: [[0, '#8a1848'], [0.4, '#cf3068'], [0.8, '#f86898'], [1, '#ffb4cc']],
    edge: [[0, '#f7a0be'], [0.6, '#ffd0de'], [1, '#ffe8f0']],
    centre: [[0, '#2a0a14'], [0.5, '#5a1a30'], [1, '#8a2a48']],
    tints: ['#d02c62', '#ee5c8a', '#ff96b4', '#c02056'],
    count: 6, layers: 'cup', shape: 'tulip', hasSepals: false, centreKind: 'cupDark',
  },
  gerbera: {
    petal: [[0, '#a8183a'], [0.25, '#dc3458'], [0.55, '#ff5e7c'], [0.82, '#ff92a2'], [1, '#ffc8cc']],
    innerPetal: [[0, '#b81c40'], [0.4, '#e84064'], [0.8, '#ff748c'], [1, '#ffc0c8']],
    edge: [[0, '#ffb0be'], [0.6, '#ffd0d8'], [1, '#ffe8ec']],
    centre: [[0, '#2a1010'], [0.4, '#4a1c1c'], [0.75, '#6a2828'], [1, '#341212']],
    tints: ['#f0486a', '#ff6a84', '#ff9cac', '#e03c5e'],
    count: 30, layers: 'ring', shape: 'daisy', hasSepals: true, centreKind: 'disk',
  },
  sunflower: {
    petal: [[0, '#c98a12'], [0.25, '#f2c23a'], [0.5, '#ffe066'], [0.78, '#fff08a'], [1, '#fff9c9']],
    innerPetal: [[0, '#d49718'], [0.35, '#f5cc4a'], [0.7, '#ffe57a'], [1, '#fff6b8']],
    edge: [[0, '#fff3a3'], [0.6, '#fff9c4'], [1, '#fffde6']],
    centre: [[0, '#221004'], [0.45, '#3c2210'], [0.8, '#5e3e1c'], [1, '#7a5226']],
    tints: ['#ffe35a', '#fff07a', '#fff6a8', '#f7d45a'],
    count: 22, layers: 'ring', shape: 'long', hasSepals: true, centreKind: 'disk',
  },
  orchid: {
    petal: [[0, '#4a0d62'], [0.25, '#7a1e9a'], [0.5, '#b23cc8'], [0.75, '#dc7ae8'], [1, '#f6c6ff']],
    innerPetal: [[0, '#5a1078'], [0.4, '#9024b0'], [0.8, '#cc58e0'], [1, '#f0a8fa']],
    edge: [[0, '#e8a8f4'], [0.6, '#f4c8fb'], [1, '#fde8ff']],
    centre: [[0, '#f5d040'], [0.45, '#e8a020'], [1, '#b048a0']],
    lip: [[0, '#6a0a58'], [0.35, '#a81a88'], [0.7, '#d848b8'], [1, '#f8a8e8']],
    tints: ['#c050c0', '#da78dc', '#f0b0f0', '#a840b8'],
    count: 6, layers: 'orchid', shape: 'orchid', hasSepals: false, centreKind: 'orchidLip',
  },
}

function makeStemCurve(base, top, axis, side) {
  const v1 = base.clone().lerp(top, 0.42).addScaledVector(side, 0.45)
  const v2 = top.clone().addScaledVector(axis, -0.55).addScaledVector(side, 0.06)
  return new THREE.CubicBezierCurve3(base.clone(), v1, v2, top.clone())
}

function tubeFrames(curve, N) {
  const normals = [], binormals = []
  let n = v3(0, 0, 1)
  const t0 = curve.getTangent(0).normalize()
  n.addScaledVector(t0, -n.dot(t0))
  if (n.lengthSq() < 1e-5) n = v3(1, 0, 0).addScaledVector(t0, -t0.x)
  n.normalize()
  for (let i = 0; i <= N; i++) {
    const T = curve.getTangent(i / N).normalize()
    n = n.clone().addScaledVector(T, -n.dot(T))
    if (n.lengthSq() < 1e-6) n = v3(1, 0, 0).addScaledVector(T, -T.x)
    n.normalize()
    normals.push(n)
    binormals.push(T.clone().cross(n).normalize())
  }
  return { normals, binormals }
}

function buildStemAndLeaves(ctx, spec, sp) {
  const { rnd } = ctx
  const { curve, stemInfo = {}, leaves = [], tint } = spec
  const headBase = curve.getPoint(1).clone()
  const axis = (spec.axis ? spec.axis.clone().normalize()
    : headBase.clone().sub(curve.getPoint(0.9)).normalize().lerp(v3(0, 1, 0), 0.35).normalize())
  const headQ = new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), axis)
  const headM = new THREE.Matrix4().compose(headBase, headQ, v3(1, 1, 1))
  const toWorld = (p) => p.applyMatrix4(headM)
  const sway = (P) => clamp(P.y / Math.max(headBase.y, 0.001), 0, 1.3)

  const SEG = 180
  const frames = tubeFrames(curve, SEG)
  const stemR = (t) => (0.042 + 0.03 * Math.pow(1 - t, 1.4) + 0.035 * Math.pow(1 - smooth(t, 0, 0.05), 2)) * (stemInfo.scale || 1)
  const stemS = (rScale) => (t, ang) => {
    const tt = clamp(t, 0, 1)
    const C = curve.getPoint(tt)
    const i = Math.round(tt * SEG)
    const r = stemR(tt) * rScale
    return C.addScaledVector(frames.normals[i], Math.cos(ang) * r).addScaledVector(frames.binormals[i], Math.sin(ang) * r)
  }
  for (const L of [{ n: 5, r: 1, tw: 1.3, c: 1 }, { n: 3, r: 0.68, tw: -1.0, c: 0.6 }]) {
    const S = stemS(L.r)
    for (let s = 0; s < L.n; s++) {
      const a0 = (s / L.n) * Math.PI * 2 + rnd() * 0.25
      layLine(ctx, {
        S, line: (t) => [t, a0 + L.tw * Math.PI * 2 * t],
        next: (t) => [t, a0 + (Math.PI * 2) / L.n + L.tw * Math.PI * 2 * t],
        t0: 0.01, t1: 0.99, fill: 1.25, maxH: 0.09,
        decorate: (w) => {
          const c = lerpColor(PAL.stem, w.tc + (rnd() - 0.5) * 0.18).multiplyScalar(L.c * (1 - 0.45 * smooth(w.tc, 0.85, 1)))
          Object.assign(w, { comp: COMP.STEM, color: c, delay: w.tc * 0.9, hinge: w.pose[1].P.clone(), sway: sway(w.pose[1].P) })
        },
      })
    }
  }

  for (let li = 0; li < leaves.length; li++) {
    const lf = leaves[li]
    const base = curve.getPoint(lf.t)
    const tan = curve.getTangent(lf.t).normalize()
    const D = v3(Math.cos(lf.az * DEG), 0, Math.sin(lf.az * DEG))
    D.addScaledVector(tan, -D.dot(tan) * 0.3).normalize()
    base.addScaledVector(D, stemR(lf.t) * 0.8)
    const up = v3(0, 1, 0).lerp(tan, 0.25).normalize()
    const Lt = D.clone().cross(up).normalize()
    const N = 56
    const mid = [0, 1].map((pose) => {
      const arr = []
      let x = 0, y = 0
      for (let i = 0; i <= N; i++) {
        const e = (lf.elev[pose] - lf.droop[pose] * Math.pow(i / N, 1.4)) * DEG
        arr.push([x, y, e])
        x += (Math.cos(e) * lf.L) / N
        y += (Math.sin(e) * lf.L) / N
      }
      return arr
    })
    const shape = (u) => Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(clamp(u, 0, 1), 0.62))), 0.85)
    const S = (u, v, pose) => {
      const f = clamp(u, 0, 1) * N, i = Math.min(N - 1, Math.floor(f)), k = f - i
      const A = mid[pose][i], B = mid[pose][i + 1]
      const x = A[0] + (B[0] - A[0]) * k, y = A[1] + (B[1] - A[1]) * k, e = A[2] + (B[2] - A[2]) * k
      const nUp = D.clone().multiplyScalar(-Math.sin(e)).addScaledVector(up, Math.cos(e))
      const tw = lf.twist * u
      const lat = Lt.clone().multiplyScalar(Math.cos(tw)).addScaledVector(nUp, Math.sin(tw))
      const nn = Lt.clone().multiplyScalar(-Math.sin(tw)).addScaledVector(nUp, Math.cos(tw))
      const w = lf.W * shape(u) * (pose === 0 ? 0.4 : 1)
      return base.clone().addScaledVector(D, x).addScaledVector(up, y).addScaledVector(lat, v * w)
        .addScaledVector(nn, lf.fold[pose] * Math.abs(v) * w * 0.8 + 0.03 * lf.W * Math.sin(u * 11 + v * 3) * v * v)
    }
    const hinge = S(0, 0, 1)
    const deco = (kind) => (w) => {
      const [u, v] = w.ab
      const tone = kind === 'rib' ? 0.92 : kind === 'edge' ? 0.85 : 0.38 + 0.5 * Math.abs(v)
      const c = lerpColor(PAL.leaf, tone + (rnd() - 0.5) * 0.1)
      if (kind === 'rib') c.multiplyScalar(1.1)
      c.lerp(new THREE.Color(tint || '#4f9d6e'), 0.06)
      Object.assign(w, {
        comp: COMP.LEAF, color: c, hinge, sway: sway(hinge),
        delay: clamp(li * 0.12 + u * 0.45 + Math.abs(v) * 0.16 + rnd() * 0.08, 0, 1), open: li * 0.18,
      })
    }
    layLine(ctx, { S, line: (t) => [t, 0], t0: 0.02, t1: 0.97, hScale: (t) => 0.028 + 0.03 * Math.sin(Math.PI * Math.min(1, t * 1.2)), decorate: deco('rib') })
    const veins = 12, kk = 0.38, du = 0.98 / veins
    for (const side of [-1, 1]) {
      for (let j = 0; j < veins; j++) {
        const u0 = j * du + 0.02
        layLine(ctx, {
          S, line: (t) => [u0 + kk * t, side * t], next: (t) => [u0 + du + kk * t, side * t],
          t0: 0.08, t1: Math.min(0.92, (0.995 - u0) / kk), fill: 1.6, minH: 0.014, maxH: 0.09, decorate: deco('vein'),
        })
      }
      layLine(ctx, { S, line: (t) => [t, side * 0.985], t0: 0.03, t1: 0.985, hScale: () => 0.034, gap: 0.12, decorate: deco('edge') })
    }
  }

  return { headBase, axis, headQ, headM, toWorld, sway }
}

function petalShapeFn(kind) {
  if (kind === 'rose') return (u) => { const x = 2 * Math.pow(clamp(u, 0, 1), 1.3) - 1; return Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(x), 2.4))) }
  if (kind === 'long') return (u) => { const t = clamp(u, 0, 1); return Math.pow(Math.sin(Math.PI * Math.pow(t, 0.75)), 0.55) * (1 - 0.15 * t) }
  if (kind === 'daisy') return (u) => { const t = clamp(u, 0, 1); return Math.pow(Math.sin(Math.PI * Math.pow(t, 0.85)), 0.7) * (0.85 + 0.15 * (1 - t)) }
  if (kind === 'lily') return (u) => { const t = clamp(u, 0, 1); return Math.pow(Math.sin(Math.PI * Math.pow(t, 0.78)), 0.62) * (0.7 + 0.32 * Math.sin(Math.PI * t)) }
  if (kind === 'tulip') return (u) => { const t = clamp(u, 0, 1); return Math.pow(Math.sin(Math.PI * Math.pow(t, 0.9)), 0.55) * 0.95 }
  if (kind === 'ruffle') return (u) => { const t = clamp(u, 0, 1); const x = 2 * Math.pow(t, 1.1) - 1; return Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(x), 2.0))) * (0.9 + 0.1 * Math.sin(t * 18)) }
  if (kind === 'orchid') return (u) => { const t = clamp(u, 0, 1); return Math.pow(Math.sin(Math.PI * Math.pow(t, 0.82)), 0.62) * (0.78 + 0.3 * Math.sin(Math.PI * t)) }
  return (u) => Math.pow(Math.max(0, Math.sin(Math.PI * clamp(u, 0, 1))), 0.8)
}
const sepalShape = (u) => Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(clamp(u, 0, 1), 0.55))), 1.1)

function buildHead(ctx, spec, env, sp) {
  const { rnd } = ctx
  const { toWorld, sway } = env
  const T = TYPES[spec.type]
  const sc = spec.scale || 1
  const tintColors = T.tints.map((c) => new THREE.Color(c))
  const shapeFn = petalShapeFn(T.shape)

  function petalGuide(P) {
    const N = 52
    const er = v3(Math.cos(P.theta), 0, Math.sin(P.theta))
    const cl = [0, 1].map((pose) => {
      const phi = P.phi[pose] * DEG, bend = P.bend[pose] * DEG
      const arr = []
      let rho = 0, y = 0
      for (let k = 0; k <= N; k++) {
        const a = phi + bend * Math.pow(k / N, P.bendPow || 1.5)
        arr.push([rho, y, a])
        rho += (Math.sin(a) * P.L) / N
        y += (Math.cos(a) * P.L) / N
      }
      return arr
    })
    const up = v3(0, 1, 0)
    return (u, v, pose) => {
      const f = clamp(u, 0, 1) * N, k = Math.min(N - 1, Math.floor(f)), q = f - k
      const A = cl[pose][k], B = cl[pose][k + 1]
      const rho = P.r0 + A[0] + (B[0] - A[0]) * q, y = A[1] + (B[1] - A[1]) * q, a = A[2] + (B[2] - A[2]) * q
      const w = P.W * P.shape(u)
      const s = v * w
      const Rw = Math.max(rho, 0.1) / Math.max(P.wrap[pose], 0.05)
      const al = clamp(s / Rw, -2.6, 2.6)
      const c = er.clone().multiplyScalar(rho - Rw)
      const ea = v3(Math.cos(P.theta + al), 0, Math.sin(P.theta + al))
      const nin = ea.clone().multiplyScalar(-Math.cos(a)).addScaledVector(up, Math.sin(a))
      const cup = P.cup[pose] * w * v * v * (0.4 + 0.6 * u)
      const roll = P.roll[pose] * w * (smooth(u, 0.45, 1) * Math.pow(Math.abs(v), 2.5) + 0.45 * smooth(u, 0.8, 1))
      const ruffle = (P.ruffle || 0.05) * P.W * Math.sin(u * (P.ruffleFreq || 11) + v * 4 + P.seed) * v * v * u
      return toWorld(c.addScaledVector(ea, Rw).addScaledVector(up, y + P.lift).addScaledVector(nin, cup - roll + ruffle))
    }
  }

  function drawPetal(P, comp, palette, k, dBase, openDelay) {
    const S = petalGuide(P)
    const tint = tintColors[Math.floor(rnd() * tintColors.length)]
    const tintAmt = comp === COMP.PETAL ? (P.tintAmt ?? (0.1 + rnd() * 0.18)) : 0
    const hinge = S(0, 0, 1)
    const K = Math.round(clamp((2 * P.W) / sp(0.082), 4, 24))
    const sheets = k > 0.35 || comp === COMP.SEPAL ? [0, 1] : [0]
    for (const sheet of sheets) {
      const off = -0.022 * P.W
      const Ss = sheet
        ? (u, v, pose) => {
            const p = S(u, v, pose)
            const n = S(u + 1e-3, v, pose).sub(S(u - 1e-3, v, pose)).cross(S(u, v + 1e-3, pose).sub(S(u, v - 1e-3, pose))).normalize()
            return p.addScaledVector(n, off)
          }
        : S
      for (let j = 0; j < K; j++) {
        const v0 = -1 + ((j + 0.5 + sheet * 0.5) * 2) / K
        if (v0 >= 0.999) continue
        layLine(ctx, {
          S: Ss, line: (t) => [t, v0], next: (t) => [t, v0 + 2 / K], t0: 0.03, t1: 0.985,
          fill: 1.42, minH: 0.012, maxH: 0.115,
          decorate: (w) => {
            const u = w.tc
            const tone = 0.06 + u * 0.78 + Math.abs(v0) * 0.08 + (rnd() - 0.5) * 0.12
            const c = lerpColor(palette, tone)
            c.lerp(tint, tintAmt).multiplyScalar((0.55 + 0.45 * smooth(u, 0, 0.55)) * (sheet ? 0.55 : 1))
            if (P.stripe && Math.abs(v0) < 0.32) c.lerp(new THREE.Color(P.stripe), 0.45 * (1 - Math.abs(v0) / 0.32))
            if (P.freckle && u > 0.2 && u < 0.8 && Math.abs(v0) < 0.42 && rnd() < 0.12) c.lerp(new THREE.Color(P.freckle), 0.5)
            Object.assign(w, { comp, color: c, hinge, delay: clamp(dBase + u * 0.06 + rnd() * 0.04, 0, 1), open: openDelay, sway: 1, aux: k })
          },
        })
      }
    }
    for (const side of [-1, 1]) {
      layLine(ctx, {
        S, line: (t) => [t, side * 0.975], t0: 0.04, t1: 0.995, hScale: () => (comp === COMP.SEPAL ? 0.034 : 0.026 + 0.024 * k), gap: 0.1,
        decorate: (w) => {
          const c = comp === COMP.SEPAL ? lerpColor(PAL.sepal, 0.9) : lerpColor(P.edgePal || T.edge, rnd() * 0.7 + 0.3 * w.tc).lerp(tint, tintAmt * 0.5).multiplyScalar(0.62 + 0.18 * k)
          Object.assign(w, { comp, color: c, hinge, delay: clamp(dBase + 0.03 + w.tc * 0.05, 0, 1), open: openDelay, sway: 1, aux: k })
        },
      })
    }
  }

  // sepals
  if (T.hasSepals) {
    const sepN = spec.type === 'sunflower' || spec.type === 'gerbera' ? 10 : 5
    for (let i = 0; i < sepN; i++) {
      drawPetal({
        theta: (i / sepN) * Math.PI * 2 + 0.3, r0: 0.24 * sc, L: (0.72 + rnd() * 0.2) * sc, W: 0.2 * sc, lift: -0.1 * sc, seed: rnd() * 6, shape: sepalShape,
        phi: [12, 108 + rnd() * 10], bend: [-14, 22], wrap: [0.9, 0.25], cup: [0.5, 0.25], roll: [0, 0],
      }, COMP.SEPAL, PAL.sepal, 0.5, 0.16 + rnd() * 0.06, rnd() * 0.04)
    }
  }

  // petals
  const j = () => (rnd() - 0.5)
  if (T.layers === 'spiral') { // rose
    const NP = Math.round(T.count * 0.85)
    for (let i = 0; i < NP; i++) {
      const k = i / Math.max(NP - 1, 1)
      drawPetal({
        theta: i * GOLDEN + j() * 0.15, r0: (0.2 + 0.28 * k) * sc, L: (0.42 + 1.5 * Math.pow(k, 0.75)) * sc * (0.92 + rnd() * 0.16),
        W: (0.28 + 0.8 * Math.pow(k, 0.62)) * sc * (0.9 + rnd() * 0.2), lift: (0.14 * (1 - k) - 0.04) * sc, seed: rnd() * 6, shape: shapeFn,
        phi: [3 + 16 * k, 5 + 100 * Math.pow(k, 1.3) + j() * 10], bend: [-(8 + 58 * Math.pow(k, 1.2)), -14 + 52 * k + j() * 8],
        wrap: [1.0, Math.max(0.12, 0.95 - 0.8 * k)], cup: [1.0, 0.95 - 0.5 * k], roll: [0, 0.4 * k],
      }, COMP.PETAL, k < 0.3 ? T.innerPetal : T.petal, k, (1 - k) * 0.66, clamp((1 - k) * 0.72 + rnd() * 0.05, 0, 1))
    }
  } else if (T.layers === 'ring') { // sunflower / gerbera
    const NP = T.count
    for (let ring = 0; ring < 2; ring++) {
      const n = Math.round(NP * (ring === 0 ? 0.55 : 0.45))
      for (let i = 0; i < n; i++) {
        const k = ring === 0 ? 0.85 : 0.65
        const theta = (i / n) * Math.PI * 2 + ring * (Math.PI / n) + j() * 0.05
        drawPetal({
          theta, r0: (ring === 0 ? 0.3 : 0.25) * sc, L: (ring === 0 ? 1.3 : 1.08) * sc * (0.92 + rnd() * 0.12),
          W: (ring === 0 ? 0.24 : 0.22) * sc * (0.9 + rnd() * 0.15), lift: (ring === 0 ? 0.02 : 0.05) * sc, seed: rnd() * 6, shape: shapeFn,
          phi: [16 + j() * 5, 52 + j() * 8], bend: [-10 + j() * 5, 18 + j() * 6], wrap: [0.9, 0.75], cup: [0.25, 0.15], roll: [0, 0.05],
          bendPow: 1.2, ruffle: 0.01,
        }, COMP.PETAL, ring === 0 ? T.petal : T.innerPetal, k, 0.25 + ring * 0.08 + rnd() * 0.08, 0.2 + ring * 0.1)
      }
    }
  } else if (T.layers === 'ruffle') { // carnation
    const NP = Math.round(T.count * 0.85)
    for (let i = 0; i < NP; i++) {
      const k = i / Math.max(NP - 1, 1)
      drawPetal({
        theta: i * GOLDEN + j() * 0.2, r0: (0.18 + 0.22 * k) * sc, L: (0.45 + 1.0 * Math.pow(k, 0.8)) * sc * (0.9 + rnd() * 0.18),
        W: (0.32 + 0.55 * Math.pow(k, 0.7)) * sc * (0.9 + rnd() * 0.2), lift: (0.12 * (1 - k)) * sc, seed: rnd() * 6, shape: shapeFn,
        phi: [8 + 12 * k, 20 + 85 * Math.pow(k, 1.2) + j() * 10], bend: [-(10 + 35 * Math.pow(k, 1.1)), -5 + 35 * k + j() * 8],
        wrap: [1.0, Math.max(0.18, 0.9 - 0.65 * k)], cup: [0.8, 0.7 - 0.3 * k], roll: [0, 0.25 * k], ruffle: 0.12, ruffleFreq: 18,
      }, COMP.PETAL, k < 0.35 ? T.innerPetal : T.petal, k, (1 - k) * 0.6, clamp((1 - k) * 0.68 + rnd() * 0.05, 0, 1))
    }
  } else if (T.layers === 'lily') {
    for (let ring = 0; ring < 2; ring++) {
      for (let i = 0; i < 3; i++) {
        const theta = (i / 3) * Math.PI * 2 + ring * (Math.PI / 3) + j() * 0.04
        const outer = ring === 0
        drawPetal({
          theta, r0: (outer ? 0.17 : 0.13) * sc, L: (outer ? 1.75 : 1.6) * sc * (0.95 + rnd() * 0.08),
          W: (outer ? 0.56 : 0.5) * sc * (0.94 + rnd() * 0.1), lift: 0.02 * sc, seed: rnd() * 6, shape: shapeFn,
          phi: [18, 52 + j() * 6], bend: [-14, 26 + j() * 6], wrap: [0.75, 0.4], cup: [0.38, 0.18], roll: [0, 0.16],
          stripe: T.stripe, freckle: T.freckle, tintAmt: 0.05,
        }, COMP.PETAL, outer ? T.petal : T.innerPetal, outer ? 0.8 : 0.6, 0.2 + ring * 0.1, 0.15 + ring * 0.12)
      }
    }
  } else if (T.layers === 'bud') {
    for (let i = 0; i < 3; i++) {
      const theta = (i / 3) * Math.PI * 2 + j() * 0.04
      drawPetal({
        theta, r0: 0.08 * sc, L: 1.35 * sc * (0.95 + rnd() * 0.08), W: 0.48 * sc * (0.95 + rnd() * 0.08),
        lift: 0, seed: rnd() * 6, shape: shapeFn, phi: [3, 8 + j() * 3], bend: [-4, -1 + j() * 2],
        wrap: [0.42, 0.3], cup: [1.25, 1.15], roll: [0, 0.02], bendPow: 1.2, tintAmt: 0.05,
      }, COMP.PETAL, T.petal, 0.65, 0.2, 0.18)
    }
  } else if (T.layers === 'cup') { // tulip
    for (let i = 0; i < 6; i++) {
      const k = i / 6
      const theta = (i / 6) * Math.PI * 2 + j() * 0.04
      const outer = i % 2 === 0
      drawPetal({
        theta, r0: 0.15 * sc, L: (1.38 + (outer ? 0.1 : 0)) * sc * (0.95 + rnd() * 0.08),
        W: (0.56 + (outer ? 0.05 : 0)) * sc * (0.94 + rnd() * 0.08), lift: 0.02 * sc, seed: rnd() * 6, shape: shapeFn,
        phi: [6, 14 + j() * 4], bend: [-4, 0 + j() * 3], wrap: [0.5, 0.3], cup: [1.25, 1.15], roll: [0, 0.02], bendPow: 1.2,
      }, COMP.PETAL, outer ? T.petal : T.innerPetal, 0.6 + k * 0.2, 0.2 + i * 0.03, 0.2 + i * 0.04)
    }
  } else if (T.layers === 'orchid') {
    const parts = [
      { theta: 0, r0: 0.14, L: 1.08, W: 0.48, phi: [14, 40], bend: [-8, 14], wrap: [0.75, 0.45], cup: [0.3, 0.15], roll: [0, 0.06], pal: T.petal, k: 0.8 },
      { theta: Math.PI * 2 / 3, r0: 0.14, L: 1.0, W: 0.44, phi: [18, 46], bend: [-6, 18], wrap: [0.75, 0.45], cup: [0.3, 0.2], roll: [0, 0.06], pal: T.petal, k: 0.7 },
      { theta: -Math.PI * 2 / 3, r0: 0.14, L: 1.0, W: 0.44, phi: [18, 46], bend: [-6, 18], wrap: [0.75, 0.45], cup: [0.3, 0.2], roll: [0, 0.06], pal: T.petal, k: 0.7 },
      { theta: 0.62, r0: 0.12, L: 1.12, W: 0.64, phi: [20, 52], bend: [-4, 22], wrap: [0.7, 0.4], cup: [0.42, 0.22], roll: [0, 0.1], pal: T.innerPetal, k: 0.6 },
      { theta: -0.62, r0: 0.12, L: 1.12, W: 0.64, phi: [20, 52], bend: [-4, 22], wrap: [0.7, 0.4], cup: [0.42, 0.22], roll: [0, 0.1], pal: T.innerPetal, k: 0.6 },
      { theta: Math.PI, r0: 0.1, L: 0.78, W: 0.48, phi: [30, 68], bend: [8, 36], wrap: [0.55, 0.3], cup: [0.55, 0.4], roll: [0, 0.12], pal: T.lip, k: 0.85 },
    ]
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i]
      drawPetal({
        theta: p.theta + j() * 0.05, r0: p.r0 * sc, L: p.L * sc * (0.95 + rnd() * 0.08), W: p.W * sc * (0.94 + rnd() * 0.1),
        lift: 0.02 * sc, seed: rnd() * 6, shape: shapeFn, phi: p.phi, bend: p.bend, wrap: p.wrap, cup: p.cup, roll: p.roll, tintAmt: 0.06,
      }, COMP.PETAL, p.pal, p.k, 0.22 + i * 0.04, 0.18 + i * 0.05)
    }
  }

  // centre
  if (T.centreKind === 'spiral') {
    const domes = [
      { R: 0.22 * sc, hgt: 0.13 * sc, lift: 0.06 * sc, arms: 4, turns: 3.2, dir: 1 },
      { R: 0.14 * sc, hgt: 0.1 * sc, lift: 0.14 * sc, arms: 3, turns: 2.4, dir: -1 },
    ]
    domes.forEach((d, di) => {
      const dome = (r) => d.hgt * Math.pow(Math.max(0, 1 - (r / d.R) ** 2), 0.7)
      const S = (r, ang) => toWorld(v3(r * Math.cos(ang), d.lift + dome(r), r * Math.sin(ang)))
      for (let a = 0; a < d.arms; a++) {
        const a0 = (a / d.arms) * Math.PI * 2 + di
        layLine(ctx, {
          S, line: (t) => [d.R * t, a0 + d.dir * d.turns * Math.PI * 2 * t],
          next: (t) => [d.R * t, a0 + (d.dir * Math.PI * 2) / d.arms + d.dir * d.turns * Math.PI * 2 * t],
          t0: 0.06, t1: 0.99, fill: 1.4, minH: 0.006, maxH: 0.045, hScale: (t) => 0.55 + 0.45 * t,
          decorate: (w) => {
            const t = w.ab[0] / d.R
            const c = lerpColor(T.centre, t * 0.9 + (rnd() - 0.5) * 0.12).multiplyScalar(0.8 + 0.2 * t)
            Object.assign(w, { comp: COMP.CENTRE, color: c, hinge: w.pose[1].P.clone(), delay: clamp(0.92 - t * 0.14 - di * 0.02 + rnd() * 0.02, 0, 1), sway: 1 })
          },
        })
      }
    })
  } else if (T.centreKind === 'disk') {
    const R = 0.34 * sc, hgt = 0.12 * sc
    const dome = (r) => hgt * Math.pow(Math.max(0, 1 - (r / R) ** 2), 0.5)
    const S = (r, ang) => toWorld(v3(r * Math.cos(ang), 0.04 * sc + dome(r), r * Math.sin(ang)))
    const rings = 9
    for (let ri = 0; ri < rings; ri++) {
      const r = ((ri + 0.5) / rings) * R
      const n = Math.max(6, Math.floor(r * 40))
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * Math.PI * 2 + ri * 0.3
        const a1 = a0 + (Math.PI * 2 / n) * 0.85
        layLine(ctx, {
          S, line: (t) => [r, a0 + (a1 - a0) * t], t0: 0, t1: 1, hScale: () => 0.028 * sc, gap: 0.05,
          decorate: (w) => {
            const t = r / R
            const c = lerpColor(T.centre, t * 0.8 + (rnd() - 0.5) * 0.2).multiplyScalar(0.75 + 0.25 * (1 - t))
            Object.assign(w, { comp: COMP.CENTRE, color: c, hinge: w.pose[1].P.clone(), delay: clamp(0.82 - t * 0.2 + rnd() * 0.04, 0, 1), sway: 1 })
          },
        })
      }
    }
  } else if (T.centreKind === 'tuft') {
    const R = 0.18 * sc
    const S = (r, ang) => toWorld(v3(r * Math.cos(ang), 0.08 * sc + r * 0.15, r * Math.sin(ang)))
    for (let a = 0; a < 6; a++) {
      const a0 = (a / 6) * Math.PI * 2
      layLine(ctx, {
        S, line: (t) => [R * t, a0 + 2.5 * Math.PI * t], next: (t) => [R * t, a0 + Math.PI / 3 + 2.5 * Math.PI * t],
        t0: 0.05, t1: 0.98, fill: 1.3, minH: 0.006, maxH: 0.04,
        decorate: (w) => {
          const t = w.ab[0] / R
          const c = lerpColor(T.centre, t + (rnd() - 0.5) * 0.15)
          Object.assign(w, { comp: COMP.CENTRE, color: c, hinge: w.pose[1].P.clone(), delay: clamp(0.85 - t * 0.12 + rnd() * 0.03, 0, 1), sway: 1 })
        },
      })
    }
  } else if (T.centreKind === 'stamen') {
    const tipR = 0.2 * sc, tipY = 0.62 * sc
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + 0.2
      const base = toWorld(v3(Math.cos(ang) * 0.05 * sc, 0.05 * sc, Math.sin(ang) * 0.05 * sc))
      const tip = toWorld(v3(Math.cos(ang) * tipR, tipY * (0.9 + (i % 2) * 0.12), Math.sin(ang) * tipR))
      const S = (t) => base.clone().lerp(tip, t).add(v3(0, Math.sin(t * Math.PI) * 0.05 * sc, 0))
      layLine(ctx, {
        S, line: (t) => [t, 0], t0: 0, t1: 1, hScale: () => 0.026 * sc, gap: 0.05,
        decorate: (w) => {
          const c = lerpColor(T.centre, w.tc)
          Object.assign(w, { comp: COMP.CENTRE, color: c, hinge: base.clone(), delay: clamp(0.8 + w.tc * 0.08, 0, 1), sway: 1 })
        },
      })
      const aS = (u, v) => tip.clone().add(v3(v * 0.045 * sc, (u - 0.5) * 0.15 * sc, 0))
      layLine(ctx, { S: aS, line: (t) => [t, 0], t0: 0, t1: 1, hScale: () => 0.032 * sc, gap: 0.05,
        decorate: (w) => { Object.assign(w, { comp: COMP.CENTRE, color: new THREE.Color('#8a4a18'), hinge: tip.clone(), delay: 0.9, sway: 1 }) } })
    }
  } else if (T.centreKind === 'cupDark') {
    const R = 0.18 * sc
    const S = (r, ang) => toWorld(v3(r * Math.cos(ang), 0.06 * sc + (1 - r / R) * 0.05 * sc, r * Math.sin(ang)))
    for (let a = 0; a < 5; a++) {
      const a0 = (a / 5) * Math.PI * 2
      layLine(ctx, {
        S, line: (t) => [R * t, a0 + 2.2 * Math.PI * t], next: (t) => [R * t, a0 + Math.PI * 2 / 5 + 2.2 * Math.PI * t],
        t0: 0.05, t1: 0.98, fill: 1.3, minH: 0.006, maxH: 0.035,
        decorate: (w) => {
          const t = w.ab[0] / R
          const c = lerpColor(T.centre, t)
          Object.assign(w, { comp: COMP.CENTRE, color: c, hinge: w.pose[1].P.clone(), delay: clamp(0.86 - t * 0.1, 0, 1), sway: 1 })
        },
      })
    }
  } else if (T.centreKind === 'orchidLip') {
    const base = toWorld(v3(0, 0.04 * sc, 0))
    const tip = toWorld(v3(0, 0.3 * sc, 0.08 * sc))
    const S = (t, v) => base.clone().lerp(tip, t).add(v3(v * 0.055 * sc, 0, 0))
    layLine(ctx, { S, line: (t) => [t, 0], t0: 0, t1: 1, hScale: () => 0.032 * sc, gap: 0.05,
      decorate: (w) => { Object.assign(w, { comp: COMP.CENTRE, color: lerpColor(T.centre, w.tc), hinge: base.clone(), delay: 0.85, sway: 1 }) } })
  }
}

/* ------------------------------------------------ greenery: eucalyptus sprigs ---- */
function buildSprig(ctx, { base, tip, bend, scale = 1, leafCount = 8, colorBias = 0 }) {
  const { rnd } = ctx
  const c1 = base.clone().lerp(tip, 0.33).add(bend)
  const c2 = base.clone().lerp(tip, 0.68).addScaledVector(bend, 0.45)
  const curve = new THREE.CubicBezierCurve3(base.clone(), c1, c2, tip.clone())
  const SEG = 40
  const frames = tubeFrames(curve, SEG)
  const sr = 0.016 * scale
  const Sstem = (rScale) => (t, ang) => {
    const tt = clamp(t, 0, 1), C = curve.getPoint(tt), i = Math.round(tt * SEG), r = sr * rScale
    return C.addScaledVector(frames.normals[i], Math.cos(ang) * r).addScaledVector(frames.binormals[i], Math.sin(ang) * r)
  }
  for (const L of [{ n: 3, r: 1, c: 1 }, { n: 2, r: 0.6, c: 0.7 }]) {
    const S = Sstem(L.r)
    for (let s = 0; s < L.n; s++) {
      const a0 = (s / L.n) * Math.PI * 2 + rnd() * 0.3
      layLine(ctx, {
        S, line: (t) => [t, a0 + L.n * 1.1 * Math.PI * t], next: (t) => [t, a0 + (Math.PI * 2) / L.n + L.n * 1.1 * Math.PI * t],
        t0: 0.02, t1: 0.99, fill: 1.4, minH: 0.01, maxH: 0.045,
        decorate: (w) => {
          const c = lerpColor(PAL.eucStem, w.tc + (rnd() - 0.5) * 0.15).multiplyScalar(L.c)
          Object.assign(w, { comp: COMP.STEM, color: c, delay: w.tc * 0.92, hinge: w.pose[1].P.clone(), sway: 0.5 })
        },
      })
    }
  }
  for (let i = 0; i < leafCount; i++) {
    const t = 0.16 + ((i + 0.4) / leafCount) * 0.8
    const P = curve.getPoint(t), Tn = curve.getTangent(t).normalize()
    let side = Tn.clone().cross(v3(0, 1, 0))
    if (side.lengthSq() < 0.05) side = v3(1, 0, 0)
    side.normalize()
    for (const sgn of [-1, 1]) {
      if (t > 0.9 && sgn === 1) continue
      const D = side.clone().multiplyScalar(sgn * 0.8).addScaledVector(Tn, 0.45).add(v3(0, 0.18, 0)).normalize()
      const L = (0.27 * (1 - 0.32 * t) + rnd() * 0.04) * scale * (0.9 + rnd() * 0.2)
      const W = L * 0.74
      const across = Tn.clone().cross(D)
      if (across.lengthSq() < 1e-4) across.copy(side)
      across.normalize()
      const nrm = D.clone().cross(across).normalize()
      const A = P.clone().addScaledVector(D, 0.015 * scale)
      const shape = (u) => Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(clamp(u, 0, 1), 0.72))), 0.6)
      const S = (u, v, pose) => {
        const uu = clamp(u, 0, 1)
        const pf = pose === 0 ? 0.32 : 1, lf = pose === 0 ? 0.55 : 1
        const w = W * shape(uu) * pf
        return A.clone().addScaledVector(D, uu * L * lf).addScaledVector(across, v * w).addScaledVector(nrm, 0.06 * W * (1 - Math.abs(v)) * shape(uu))
      }
      const hinge = A.clone()
      const K = 3
      for (let k = 0; k < K; k++) {
        const v0 = -0.68 + (k / (K - 1)) * 1.36
        layLine(ctx, {
          S, line: (u) => [u, v0], next: (u) => [u, v0 + 0.64],
          t0: 0.06, t1: 0.96, fill: 1.35, minH: 0.011, maxH: 0.07 * scale, gap: 0.12,
          decorate: (w) => {
            const c = lerpColor(PAL.euc, clamp(0.3 + colorBias + w.tc * 0.3 + (rnd() - 0.5) * 0.22, 0, 1))
            Object.assign(w, { comp: COMP.LEAF, color: c, hinge, delay: clamp(0.18 + t * 0.55 + rnd() * 0.05, 0, 1), open: clamp(0.1 + t * 0.3, 0, 1), sway: 0.5 })
          },
        })
      }
      for (const s2 of [-1, 1]) {
        layLine(ctx, { S, line: (u) => [u, s2 * 0.97], t0: 0.05, t1: 0.97, hScale: () => 0.04 * scale, gap: 0.14,
          decorate: (w) => { Object.assign(w, { comp: COMP.LEAF, color: lerpColor(PAL.euc, 0.85 + rnd() * 0.15), hinge, delay: clamp(0.2 + t * 0.55, 0, 1), open: 0.2, sway: 0.5 }) } })
      }
    }
  }
}

/* ------------------------------------------------ butterfly (sentences only) ---- */
function buildButterfly(ctx, { center, size = 0.42, yaw = 0, pitch = -0.25, roll = 0 } = {}) {
  const { rnd } = ctx
  const cy = Math.cos(yaw), sy = Math.sin(yaw)
  const cp = Math.cos(pitch), sp = Math.sin(pitch)
  const cr = Math.cos(roll), sr = Math.sin(roll)
  const orient = (p) => {
    // local -> world: roll around z, pitch around x, yaw around y, then translate
    let x = p.x, y = p.y, z = p.z
    let x1 = x * cr - y * sr, y1 = x * sr + y * cr, z1 = z
    let y2 = y1 * cp - z1 * sp, z2 = y1 * sp + z1 * cp, x2 = x1
    let x3 = x2 * cy + z2 * sy, z3 = -x2 * sy + z2 * cy, y3 = y2
    return v3(center.x + x3, center.y + y3, center.z + z3)
  }

  const wingPal = [[0, '#2e78c9'], [0.35, '#5aaeea'], [0.7, '#8fd0f6'], [1, '#c9ebff']]
  const edgePal = [[0, '#2468b8'], [0.5, '#4f9edd'], [1, '#a9d9f8']]
  const bodyPal = [[0, '#3a2f2a'], [0.5, '#6a5a52'], [1, '#3a2f2a']]

  const makeWing = (side, upper) => {
    const W = size * (upper ? 1.0 : 0.72)
    const H = size * (upper ? 0.78 : 0.58)
    const lift = upper ? 0.18 * size : -0.05 * size
    const back = upper ? -0.05 * size : -0.22 * size
    const S = (u, v, pose) => {
      const uu = clamp(u, 0, 1)
      const vv = clamp(v, -1, 1)
      // wing outline: rounded near body, broad mid, tapered tip
      const span = Math.pow(Math.sin(Math.PI * uu), 0.72)
      const chord = (1 - Math.pow(Math.abs(vv), 1.7)) * span
      const x = side * (0.04 * size + uu * W)
      const y = lift + vv * H * (0.35 + 0.65 * span) + 0.06 * size * Math.sin(uu * Math.PI)
      const z = back + uu * 0.12 * size + chord * 0.1 * size * (pose === 0 ? 0.4 : 1)
      return orient(v3(x, y, z))
    }
    const hinge = orient(v3(side * 0.03 * size, lift, back))
    const rows = upper ? 6 : 4
    for (let r = 0; r < rows; r++) {
      const v0 = -0.85 + (r / Math.max(1, rows - 1)) * 1.7
      layLine(ctx, {
        S, line: (t) => [t, v0], next: (t) => [t, v0 + 1.7 / Math.max(1, rows - 1)],
        t0: 0.06, t1: 0.96, fill: 1.25, minH: 0.01, maxH: 0.075,
        decorate: (w) => {
          const u = w.tc, vv = Math.abs(v0)
          const c = lerpColor(wingPal, clamp(0.2 + u * 0.45 + vv * 0.2 + (rnd() - 0.5) * 0.08, 0, 1))
          if (upper && u > 0.55 && vv < 0.35) c.lerp(new THREE.Color('#4fa3e3'), 0.2)
          Object.assign(w, { comp: COMP.PETAL, color: c, hinge, delay: clamp(0.72 + u * 0.08 + rnd() * 0.03, 0, 1), open: 0.85, sway: 0.15, aux: 0.2 })
        },
      })
    }
    // wing edge
    for (const sgn of [-1, 1]) {
      layLine(ctx, {
        S, line: (t) => [t, sgn * 0.95], t0: 0.05, t1: 0.97, hScale: () => 0.022 * size / 0.42, gap: 0.12,
        decorate: (w) => {
          const c = lerpColor(edgePal, w.tc * 0.6 + rnd() * 0.2)
          Object.assign(w, { comp: COMP.PETAL, color: c, hinge, delay: 0.8, open: 0.85, sway: 0.15, aux: 0.2 })
        },
      })
    }
  }

  makeWing(-1, true)
  makeWing(1, true)
  makeWing(-1, false)
  makeWing(1, false)

  // body
  const bodyN = 5
  for (let i = 0; i < bodyN; i++) {
    const a = (i / bodyN) * Math.PI * 2
    const r = 0.018 * size
    const S = (t) => {
      const yy = (t - 0.5) * 0.55 * size
      const xx = Math.cos(a) * r * (1 - Math.abs(t - 0.5) * 0.5)
      const zz = Math.sin(a) * r * (1 - Math.abs(t - 0.5) * 0.5)
      return orient(v3(xx, yy, zz - 0.02 * size))
    }
    layLine(ctx, {
      S, line: (t) => [t, 0], t0: 0.02, t1: 0.98, hScale: () => 0.018 * size / 0.42, gap: 0.1,
      decorate: (w) => {
        const c = lerpColor(bodyPal, w.tc + (rnd() - 0.5) * 0.1)
        Object.assign(w, { comp: COMP.PETAL, color: c, hinge: orient(v3(0, 0, 0)), delay: 0.78 + w.tc * 0.04, open: 0.9, sway: 0.1, aux: 0.1 })
      },
    })
  }

  // antennae
  for (const side of [-1, 1]) {
    const S = (t) => {
      const yy = 0.28 * size + t * 0.16 * size
      const xx = side * (0.015 + t * 0.07) * size
      const zz = -0.02 * size + Math.sin(t * Math.PI) * 0.03 * size
      return orient(v3(xx, yy, zz))
    }
    layLine(ctx, {
      S, line: (t) => [t, 0], t0: 0, t1: 1, hScale: () => 0.012 * size / 0.42, gap: 0.1,
      decorate: (w) => {
        Object.assign(w, { comp: COMP.PETAL, color: new THREE.Color('#5a4a44'), hinge: orient(v3(0, 0.25 * size, 0)), delay: 0.84, open: 0.9, sway: 0.1, aux: 0.1 })
      },
    })
  }
}

/* ------------------------------------------------ greenery: baby's breath ---- */
function drawBlossom(ctx, P, R, outward, rnd) {
  const q = new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), outward)
  const m = new THREE.Matrix4().compose(P, q, v3(1, 1, 1))
  const S = (r, ang, pose) => {
    const rr = R * r * (1 + 0.22 * Math.cos(ang * 5)) * (pose === 0 ? 0.3 : 1)
    const yy = R * 0.32 * Math.pow(Math.max(0, 1 - r), 0.75) * (pose === 0 ? 0.5 : 1)
    return v3(rr * Math.cos(ang), yy, rr * Math.sin(ang)).applyMatrix4(m)
  }
  for (let a = 0; a < 2; a++) {
    const a0 = (a / 2) * Math.PI * 2 + rnd() * 2
    layLine(ctx, {
      S, line: (t) => [t, a0 + 1.6 * Math.PI * 2 * t],
      t0: 0.22, t1: 0.99, hScale: (t) => R * (0.34 + 0.3 * t), gap: 0.3, minH: 0.006, maxH: 0.045,
      decorate: (w) => {
        const c = lerpColor(PAL.baby, 0.35 + w.tc * 0.5 + (rnd() - 0.5) * 0.2)
        Object.assign(w, { comp: COMP.LEAF, color: c, hinge: P.clone(), delay: clamp(0.42 + rnd() * 0.16, 0, 1), open: 0.3 + rnd() * 0.1, sway: 0.45 })
      },
    })
  }
}

function buildBabysBreath(ctx, { base, dir, len = 0.75, spread = 0.4, branches = 3, blossoms = 6, scale = 1 }) {
  const { rnd } = ctx
  for (let b = 0; b < branches; b++) {
    const ang = (b / branches) * Math.PI * 2 + rnd() * 0.8
    const tilt = 0.3 + rnd() * 0.65
    const b1 = base.clone().addScaledVector(dir, len * (0.65 + rnd() * 0.35))
    b1.x += Math.cos(ang) * spread * tilt
    b1.y += (rnd() - 0.2) * spread * 0.7
    b1.z += Math.sin(ang) * spread * tilt
    const mid = base.clone().lerp(b1, 0.5).add(v3(Math.cos(ang) * spread * 0.12, 0.07, Math.sin(ang) * spread * 0.12))
    const curve = new THREE.QuadraticBezierCurve3(base.clone(), mid, b1)
    const S = (t) => curve.getPoint(clamp(t, 0, 1))
    layLine(ctx, { S, line: (t) => [t, 0], t0: 0.02, t1: 0.99, hScale: () => 0.022 * scale, gap: 0.08,
      decorate: (w) => { Object.assign(w, { comp: COMP.STEM, color: lerpColor([[0, '#4a6a3a'], [1, '#8aa870']], w.tc), delay: 0.25 + w.tc * 0.35, hinge: base.clone(), sway: 0.4 }) } })
    for (let k = 0; k < blossoms; k++) {
      const a = rnd() * Math.PI * 2, rr = spread * (0.2 + rnd() * 0.75)
      const P = b1.clone().add(v3(Math.cos(a) * rr, (rnd() - 0.3) * rr * 0.8, Math.sin(a) * rr))
      drawBlossom(ctx, P, (0.07 + rnd() * 0.035) * scale, v3(Math.cos(a), 0.35 + rnd() * 0.5, Math.sin(a)).normalize(), rnd)
    }
  }
}

/* ------------------------------------------------ pink wrapping paper ---- */
function buildWrappingPaper(ctx, rnd) {
  const yNeck = 2.0, rNeck = 0.9
  const yBottom = 0.05, rBottom = 1.85
  const wrapItem = (w, color, delay, hinge, sway = 0.1) => Object.assign(w, { comp: COMP.WRAP, color, delay, open: 0, sway, hinge })

  /* ---- flared collar around the lower flowers ---- */
  const topY = (ang) => 5.0 + 0.7 * Math.pow(0.5 + 0.5 * Math.cos(3 * ang + 0.9), 1.5) + 0.22 * Math.pow(0.5 + 0.5 * Math.cos(5 * ang + 2.2), 2)
  const topR = (ang) => 3.15 + 0.34 * Math.cos(3 * ang + 0.9) + 0.14 * Math.cos(5 * ang + 2.2)
  const collarPleat = (ang) => 1 + 0.055 * Math.sin(ang * 11 + 0.6)
  const Sc = (t, ang) => {
    const tt = clamp(t, 0, 1)
    const y = yNeck + (topY(ang) - yNeck) * tt
    const r = (rNeck + (topR(ang) - rNeck) * Math.pow(tt, 0.82)) * collarPleat(ang)
    return v3(Math.cos(ang) * r, y, Math.sin(ang) * r)
  }
  const strips = 48
  for (let i = 0; i < strips; i++) {
    const a0 = (i / strips) * Math.PI * 2, a1 = ((i + 1) / strips) * Math.PI * 2
    layLine(ctx, {
      S: Sc, line: (t) => [t, a0], next: (t) => [t, a1],
      t0: 0, t1: 0.98, fill: 1.85, minH: 0.016, maxH: 0.18, gap: 0.08,
      decorate: (w) => {
        const t = w.tc, ang = w.ab[1]
        const pleat = Math.sin(ang * 11 + 0.6)
        const c = lerpColor(PAL.wrap, 0.18 + 0.64 * t + 0.1 * pleat + (rnd() - 0.5) * 0.1)
        if (pleat < -0.45) c.multiplyScalar(0.84)
        if (pleat > 0.55) c.multiplyScalar(1.06)
        wrapItem(w, c, clamp(0.02 + t * 0.2 + rnd() * 0.04, 0, 1), Sc(t, ang), 0.12)
      },
    })
  }
  // inner collar layer (paper overlap so it feels properly wrapped)
  const ScIn = (t, ang) => {
    const tt = clamp(t, 0, 1)
    const y = yNeck + (topY(ang) - 0.15 - yNeck) * tt
    const r = (rNeck * 0.96 + (topR(ang) * 0.9 - rNeck * 0.96) * Math.pow(tt, 0.84)) * (1 + 0.04 * Math.sin(ang * 11 + 1.8))
    return v3(Math.cos(ang) * r, y, Math.sin(ang) * r)
  }
  for (let i = 0; i < strips; i++) {
    const a0 = (i / strips) * Math.PI * 2, a1 = ((i + 1) / strips) * Math.PI * 2
    layLine(ctx, {
      S: ScIn, line: (t) => [t, a0], next: (t) => [t, a1],
      t0: 0.02, t1: 0.96, fill: 1.25, minH: 0.016, maxH: 0.16, gap: 0.12,
      decorate: (w) => {
        const t = w.tc, ang = w.ab[1]
        const c = lerpColor(PAL.wrap, 0.14 + 0.5 * t + (rnd() - 0.5) * 0.1).multiplyScalar(0.94)
        wrapItem(w, c, clamp(0.03 + t * 0.18 + rnd() * 0.04, 0, 1), ScIn(t, ang), 0.1)
      },
    })
  }

  // collar rim
  const rimSegs = 56
  for (let i = 0; i < rimSegs; i++) {
    const a0 = (i / rimSegs) * Math.PI * 2, a1 = ((i + 1) / rimSegs) * Math.PI * 2
    const Sr = (s) => { const P = Sc(1, a0 + (a1 - a0) * s); P.y += 0.045; return P }
    layLine(ctx, {
      S: Sr, line: (t) => [t, 0], t0: 0, t1: 1, hScale: () => 0.058, gap: 0.15,
      decorate: (w) => { wrapItem(w, lerpColor(PAL.wrap, 0.86 + rnd() * 0.14).multiplyScalar(1.03), 0.23 + rnd() * 0.03, Sr(w.tc), 0.12) },
    })
  }

  /* ---- pointed paper corners rising behind the flowers ---- */
  const buildFlap = (angC, flapTopY, flapTopR, width, baseY) => {
    const dirR = v3(Math.cos(angC), 0, Math.sin(angC))
    const dirS = v3(-Math.sin(angC), 0, Math.cos(angC))
    const baseC = dirR.clone().multiplyScalar(1.15); baseC.y = baseY
    const tipC = dirR.clone().multiplyScalar(flapTopR); tipC.y = flapTopY
    const Sf = (u, v) => {
      const uu = clamp(u, 0, 1)
      const w = width * (1 - 0.88 * Math.pow(uu, 1.45))
      const C = baseC.clone().lerp(tipC, uu)
      C.addScaledVector(dirR, 0.3 * Math.sin(Math.PI * uu) + 0.06 * (1 - Math.abs(v)) * uu)
      return C.addScaledVector(dirS, v * w)
    }
    const K = 5
    for (let k = 0; k < K; k++) {
      const v0 = -1 + ((k + 0.5) / K) * 2
      layLine(ctx, {
        S: Sf, line: (t) => [t, v0], next: (t) => [t, v0 + 2 / K],
        t0: 0.04, t1: 0.98, fill: 1.15, minH: 0.016, maxH: 0.16, gap: 0.12,
        decorate: (w) => {
          const uu = w.tc
          const c = lerpColor(PAL.wrap, clamp(0.5 + uu * 0.42 + (rnd() - 0.5) * 0.1 + (Math.abs(v0) > 0.6 ? 0.05 : 0), 0, 1))
          wrapItem(w, c, clamp(0.08 + uu * 0.16 + rnd() * 0.04, 0, 1), Sf(uu, v0), 0.12)
        },
      })
    }
    for (const sgn of [-1, 1]) {
      layLine(ctx, { S: Sf, line: (t) => [t, sgn * 0.96], t0: 0.03, t1: 0.98, hScale: () => 0.055, gap: 0.12,
        decorate: (w) => { wrapItem(w, lerpColor(PAL.wrap, 0.85 + rnd() * 0.15), 0.18 + rnd() * 0.03, Sf(w.tc, sgn), 0.12) } })
    }
  }
  buildFlap(Math.PI - 0.12, 6.15, 3.35, 0.95, 3.5)  // left
  buildFlap(0.12, 6.3, 3.35, 0.95, 3.5)              // right
  buildFlap(3.8, 6.75, 3.55, 1.0, 3.7)               // back-left
  buildFlap(5.55, 6.85, 3.55, 1.0, 3.7)              // back-right

  /* ---- pleated skirt below the ribbon ---- */
  const skirtR = (t, ang) => (rNeck + (rBottom - rNeck) * Math.pow(clamp(t, 0, 1), 0.92)) * (1 + 0.1 * clamp(t, 0, 1) * Math.cos(ang * 10 + 0.35))
  const Ss = (t, ang) => {
    const tt = clamp(t, 0, 1)
    const r = skirtR(tt, ang)
    return v3(Math.cos(ang) * r, yNeck + (yBottom - yNeck) * tt, Math.sin(ang) * r)
  }
  const skStrips = 52
  for (let i = 0; i < skStrips; i++) {
    const a0 = (i / skStrips) * Math.PI * 2, a1 = ((i + 1) / skStrips) * Math.PI * 2
    layLine(ctx, {
      S: Ss, line: (t) => [t, a0], next: (t) => [t, a1],
      t0: 0.02, t1: 0.985, fill: 1.75, minH: 0.016, maxH: 0.17, gap: 0.08,
      decorate: (w) => {
        const t = w.tc, ang = w.ab[1]
        const pleat = Math.cos(ang * 10 + 0.35)
        const c = lerpColor(PAL.wrap, 0.28 + 0.28 * (1 - t) + 0.1 * pleat + (rnd() - 0.5) * 0.08)
        if (pleat < -0.35) c.multiplyScalar(0.86)
        else if (pleat > 0.5) c.multiplyScalar(1.04)
        wrapItem(w, c, clamp(0.06 + (1 - t) * 0.12 + rnd() * 0.03, 0, 1), Ss(t, ang), 0.07)
      },
    })
  }
  // skirt hem
  const hemSegs = 48
  for (let i = 0; i < hemSegs; i++) {
    const a0 = (i / hemSegs) * Math.PI * 2, a1 = ((i + 1) / hemSegs) * Math.PI * 2
    const Sr = (s) => { const P = Ss(1, a0 + (a1 - a0) * s); P.y += 0.03; return P }
    layLine(ctx, { S: Sr, line: (t) => [t, 0], t0: 0, t1: 1, hScale: () => 0.055, gap: 0.15,
      decorate: (w) => { wrapItem(w, lerpColor(PAL.wrap, 0.72 + rnd() * 0.18), 0.2 + rnd() * 0.03, Sr(w.tc), 0.07) } })
  }

  /* ---- satin ribbon band around the neck ---- */
  const bandRows = 3
  for (let row = 0; row < bandRows; row++) {
    const yy = yNeck + (row - 1) * 0.085
    const rB = rNeck + 0.095 + (row === 1 ? 0.015 : 0)
    const segs = 40
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2, a1 = ((i + 1) / segs) * Math.PI * 2
      const Sr = (s) => { const ang = a0 + (a1 - a0) * s; return v3(Math.cos(ang) * rB, yy, Math.sin(ang) * rB) }
      layLine(ctx, { S: Sr, line: (t) => [t, 0], t0: 0, t1: 1, hScale: () => 0.06, gap: 0.12, fill: 1.2,
        decorate: (w) => { wrapItem(w, lerpColor(PAL.ribbon, 0.3 + row * 0.16 + rnd() * 0.12), 0.16 + rnd() * 0.02, Sr(w.tc), 0.08) } })
    }
  }

  /* ---- bow: loops, knot and hanging tails at the front ---- */
  const zF = rNeck + 0.11
  const bowLoop = (side, loopScale, yOff, zOff) => {
    const Sbow = (t, v) => {
      const ang = t * Math.PI * 2
      const out = 0.5 - 0.5 * Math.cos(ang)
      const x = side * (0.09 + 0.62 * loopScale * out)
      const y = yNeck + yOff + 0.32 * loopScale * Math.sin(ang) * (0.55 + 0.45 * out)
      const z = zF + zOff + 0.17 * loopScale * out
      const w = 0.08 * loopScale
      return v3(x, y + v * w, z)
    }
    const deco = (w, edge) => {
      const t = w.tc
      const out = 0.5 - 0.5 * Math.cos(t * Math.PI * 2)
      const c = lerpColor(PAL.ribbon, clamp((edge ? 0.7 : 0.34) + 0.36 * out + (rnd() - 0.5) * 0.1, 0, 1))
      wrapItem(w, c, clamp(0.18 + rnd() * 0.03, 0, 1), Sbow(t, 0), 0.08)
    }
    for (const v0 of [-0.6, 0.6]) {
      layLine(ctx, {
        S: Sbow, line: (t) => [t, v0], next: (t) => [t, v0 + 0.6], t0: 0, t1: 0.985,
        fill: 1.2, minH: 0.012, maxH: 0.085, gap: 0.1,
        decorate: (w) => deco(w, false),
      })
    }
    for (const sgn of [-1, 1]) {
      layLine(ctx, { S: Sbow, line: (t) => [t, sgn * 0.97], t0: 0, t1: 0.985, hScale: () => 0.05, gap: 0.12,
        decorate: (w) => deco(w, true) })
    }
  }
  for (const side of [-1, 1]) {
    bowLoop(side, 1.02, 0.03, 0.1)
    bowLoop(side, 0.68, -0.02, 0.22)
  }
  // knot
  for (let i = 0; i < 3; i++) {
    const x0 = (i - 1) * 0.08
    const Sk = (t) => v3(x0 + Math.sin(t * 2.4) * 0.015, yNeck - 0.1 + t * 0.2, zF + 0.27 + 0.03 * Math.cos((t - 0.5) * 3))
    layLine(ctx, { S: Sk, line: (t) => [t, 0], t0: 0, t1: 1, hScale: () => 0.06, gap: 0.08,
      decorate: (w) => { wrapItem(w, lerpColor(PAL.ribbon, 0.45 + w.tc * 0.35 + rnd() * 0.1), 0.21, Sk(w.tc), 0.08) } })
  }
  // hanging tails
  for (const side of [-1, 1]) {
    const tailS = (t, v) => {
      const tt = clamp(t, 0, 1)
      const y = yNeck - 0.08 - tt * 1.5
      const ts = clamp((yNeck - y) / (yNeck - yBottom), 0, 1)
      const xC = side * (0.09 + 0.2 * tt + 0.05 * Math.sin(tt * 4 + side))
      const rSurf = skirtR(ts, Math.PI / 2) * 1.02
      const zC = Math.sqrt(Math.max(rSurf * rSurf - xC * xC, 0.05)) + 0.07
      const width = 0.105 * (0.78 + 0.3 * (1 - tt))
      return v3(xC + v * width, y, zC)
    }
    const decoT = (w, edge) => {
      const c = lerpColor(PAL.ribbon, clamp((edge ? 0.7 : 0.36) + 0.26 * (1 - w.tc) + (rnd() - 0.5) * 0.1, 0, 1))
      wrapItem(w, c, clamp(0.2 + (1 - w.tc) * 0.05 + rnd() * 0.02, 0, 1), tailS(w.tc, 0), 0.06)
    }
    for (let k = 0; k < 3; k++) {
      const v0 = -0.62 + k * 0.62
      layLine(ctx, {
        S: tailS, line: (t) => [t, v0], next: (t) => [t, v0 + 0.58], t0: 0.02, t1: 0.97,
        fill: 1.2, minH: 0.012, maxH: 0.09, gap: 0.1,
        decorate: (w) => decoT(w, false),
      })
    }
    for (const sgn of [-1, 1]) {
      layLine(ctx, { S: tailS, line: (t) => [t, sgn * 0.97], t0: 0.02, t1: 0.97, hScale: () => 0.05, gap: 0.12,
        decorate: (w) => decoT(w, true) })
    }
  }
}

export function buildFlower(entries, { seed = 11, density = 1 } = {}) {
  const rnd = rng32(seed)
  const picker = new Picker(entries, rnd)
  const d = density * 0.36
  const sp = (x) => x / Math.sqrt(d)
  const groups = []
  const langs = new Set()
  let total = 0
  const pushGroup = (ctx, stem, extra = {}) => {
    for (const w of ctx.out) langs.add(w.ph.lang)
    groups.push({ attributes: pack(ctx.out, rnd), count: ctx.out.length, stem, ...extra })
    total += ctx.out.length
  }
  const N = (x, y, z) => v3(x, y, z).normalize()

  /* ---- flower heads: a dome like the reference bouquet ---- */
  // front is +z. sunflowers left, pink lilies top/front, coral gerberas front, purple orchids right,
  // pink roses top-left, carnations, pink tulips back-right, lily buds top.
  const specs = [
    { type: 'sunflower', x: -1.55, h: 6.0, z: 1.15, axis: [-0.3, 0.55, 0.78], scale: 0.98, leaf: true },
    { type: 'sunflower', x: -1.9, h: 6.5, z: 0.1, axis: [-0.72, 0.5, 0.28], scale: 0.84, leaf: true },
    { type: 'sunflower', x: -1.2, h: 5.5, z: 0.85, axis: [-0.45, 0.45, 0.75], scale: 0.78 },
    { type: 'lily', x: 0.2, h: 6.75, z: 1.35, axis: [0.05, 0.6, 0.8], scale: 0.95, leaf: true },
    { type: 'lily', x: -0.35, h: 6.2, z: 1.0, axis: [-0.15, 0.55, 0.8], scale: 0.82 },
    { type: 'gerbera', x: -0.6, h: 5.35, z: 2.05, axis: [-0.25, 0.35, 0.9], scale: 0.62 },
    { type: 'gerbera', x: 0.3, h: 5.25, z: 2.15, axis: [0.15, 0.3, 0.94], scale: 0.6 },
    { type: 'gerbera', x: 1.0, h: 5.1, z: 1.85, axis: [0.35, 0.25, 0.9], scale: 0.56 },
    { type: 'orchid', x: 1.45, h: 5.55, z: 1.85, axis: [0.45, 0.3, 0.85], scale: 0.56 },
    { type: 'orchid', x: 2.05, h: 6.1, z: 1.3, axis: [0.75, 0.35, 0.55], scale: 0.54 },
    { type: 'orchid', x: 1.25, h: 5.0, z: 2.05, axis: [0.4, 0.2, 0.9], scale: 0.52 },
    { type: 'orchid', x: 1.8, h: 5.7, z: 0.7, axis: [0.7, 0.45, 0.45], scale: 0.5 },
    { type: 'orchid', x: 1.65, h: 6.45, z: 0.95, axis: [0.6, 0.55, 0.5], scale: 0.52 },
    { type: 'orchid', x: 0.95, h: 5.65, z: 1.55, axis: [0.35, 0.35, 0.85], scale: 0.5 },
    { type: 'orchid', x: 2.1, h: 5.2, z: 1.55, axis: [0.7, 0.25, 0.65], scale: 0.48 },
    { type: 'orchid', x: 1.75, h: 5.4, z: 1.55, axis: [0.58, 0.3, 0.75], scale: 0.5 },
    { type: 'orchid', x: 2.25, h: 5.75, z: 0.95, axis: [0.82, 0.35, 0.42], scale: 0.5 },
    { type: 'orchid', x: 1.15, h: 5.35, z: 1.6, axis: [0.38, 0.3, 0.86], scale: 0.52 },
    { type: 'orchid', x: 0.75, h: 5.6, z: 1.35, axis: [0.25, 0.4, 0.86], scale: 0.5 },
    { type: 'orchid', x: 1.55, h: 5.95, z: 1.45, axis: [0.5, 0.42, 0.74], scale: 0.5 },
    { type: 'rose', x: -0.65, h: 6.95, z: 0.55, axis: [-0.3, 0.6, 0.72], scale: 0.6, leaf: true },
    { type: 'rose', x: 0.4, h: 7.35, z: 0.2, axis: [0.1, 0.8, 0.5], scale: 0.58 },
    { type: 'rose', x: -1.5, h: 6.8, z: 0.35, axis: [-0.75, 0.45, 0.4], scale: 0.55 },
    { type: 'rose', x: -0.2, h: 7.1, z: 0.25, axis: [-0.1, 0.75, 0.55], scale: 0.56 },
    { type: 'rose', x: -1.0, h: 6.2, z: 0.75, axis: [-0.45, 0.55, 0.65], scale: 0.54 },
    { type: 'carnation', x: 0.5, h: 5.95, z: 1.6, axis: [0.1, 0.45, 0.86], scale: 0.56 },
    { type: 'carnation', x: 0.95, h: 5.05, z: 1.95, axis: [0.35, 0.25, 0.9], scale: 0.52 },
    { type: 'carnation', x: -0.05, h: 6.5, z: -0.5, axis: [0.0, 0.85, 0.2], scale: 0.52 },
    { type: 'carnation', x: -0.9, h: 5.7, z: 1.55, axis: [-0.35, 0.4, 0.85], scale: 0.52 },
    { type: 'carnation', x: 0.85, h: 6.55, z: 0.55, axis: [0.25, 0.65, 0.65], scale: 0.5 },
    { type: 'tulip', x: 1.15, h: 7.15, z: -0.35, axis: [0.25, 0.85, 0.15], scale: 0.62, leaf: true },
    { type: 'tulip', x: 1.75, h: 6.85, z: -0.15, axis: [0.55, 0.7, 0.1], scale: 0.6 },
    { type: 'tulip', x: 0.55, h: 7.45, z: -0.6, axis: [0.1, 0.9, -0.1], scale: 0.6 },
    { type: 'tulip', x: -0.15, h: 7.65, z: -0.45, axis: [-0.1, 0.95, 0.0], scale: 0.58 },
    { type: 'tulip', x: 1.45, h: 7.35, z: -0.55, axis: [0.35, 0.88, -0.05], scale: 0.56 },
    { type: 'tulip', x: 0.15, h: 7.15, z: -0.85, axis: [0.0, 0.92, -0.2], scale: 0.56 },
    { type: 'lilybud', x: -0.45, h: 7.85, z: -0.4, axis: [-0.2, 0.9, 0.05], scale: 0.5 },
    { type: 'lilybud', x: 0.75, h: 7.85, z: -0.35, axis: [0.2, 0.9, 0.0], scale: 0.48 },
    { type: 'lilybud', x: 0.1, h: 8.0, z: -0.55, axis: [0.0, 0.95, -0.1], scale: 0.46 },
    // back fill (negative z) so the bouquet reads full from behind too
    { type: 'rose', x: -0.55, h: 6.6, z: -1.05, axis: [-0.25, 0.55, -0.78], scale: 0.58, leaf: true },
    { type: 'rose', x: 0.65, h: 6.5, z: -1.0, axis: [0.3, 0.55, -0.78], scale: 0.56 },
    { type: 'carnation', x: 0.0, h: 6.0, z: -1.35, axis: [0.0, 0.45, -0.88], scale: 0.56 },
    { type: 'carnation', x: -1.1, h: 5.8, z: -0.95, axis: [-0.45, 0.45, -0.75], scale: 0.52 },
    { type: 'carnation', x: 1.15, h: 5.9, z: -0.9, axis: [0.5, 0.45, -0.72], scale: 0.52 },
    { type: 'gerbera', x: -0.25, h: 5.4, z: -1.7, axis: [-0.1, 0.35, -0.93], scale: 0.58 },
    { type: 'gerbera', x: 0.75, h: 5.3, z: -1.55, axis: [0.3, 0.3, -0.9], scale: 0.56 },
    { type: 'orchid', x: -1.45, h: 5.7, z: -1.2, axis: [-0.55, 0.35, -0.75], scale: 0.52 },
    { type: 'tulip', x: -0.85, h: 7.0, z: -0.8, axis: [-0.25, 0.85, -0.35], scale: 0.58 },
    { type: 'lily', x: 0.35, h: 7.25, z: -1.0, axis: [0.15, 0.72, -0.68], scale: 0.92, leaf: true },
    { type: 'sunflower', x: -1.0, h: 6.35, z: -1.1, axis: [-0.35, 0.55, -0.75], scale: 0.9, leaf: true },
    { type: 'sunflower', x: 1.1, h: 6.15, z: -1.2, axis: [0.35, 0.5, -0.78], scale: 0.86 },
  ]

  for (let i = 0; i < specs.length; i++) {
    const s = specs[i]
    const ctx = { rnd, picker, out: [] }
    const axis = N(...s.axis)
    const top = v3(s.x, s.h, s.z)
    const base = v3(s.x * 0.04, 0.9, s.z * 0.04)
    const side = v3(s.x * 0.35, 0, s.z * 0.35)
    const curve = makeStemCurve(base, top, axis, side)
    const leaves = []
    if (s.leaf) {
      const az = Math.atan2(s.z, s.x) / DEG + (i % 2 ? 40 : -40)
      leaves.push({ t: 0.8, az, L: 1.0, W: 0.34, elev: [78, 32], droop: [6, 34], fold: [1.0, 0.26], twist: 0.3 })
    }
    const env = buildStemAndLeaves(ctx, { curve, axis, stemInfo: { scale: 0.85 }, leaves, tint: '#3f8a5e' }, sp)
    buildHead(ctx, { type: s.type, scale: s.scale }, env, sp)
    pushGroup(ctx, { b0: curve.v0, b1: curve.v1, b2: curve.v2, b3: curve.v3, head: env.headBase })
  }

  /* ---- wrapping paper, eucalyptus and baby's breath in one shared group ---- */
  const decoCtx = { rnd, picker, out: [] }
  buildWrappingPaper(decoCtx, rnd)

  const sprigs = [
    { base: v3(-0.9, 6.35, 0.0), tip: v3(-2.55, 7.8, 0.05), bend: v3(-0.35, 0.45, 0.05), scale: 1.05, leafCount: 9 },
    { base: v3(0.95, 6.5, -0.05), tip: v3(2.55, 8.05, -0.05), bend: v3(0.35, 0.45, 0.05), scale: 1.05, leafCount: 9 },
    { base: v3(0.05, 7.0, -0.5), tip: v3(0.25, 8.85, -0.7), bend: v3(0.1, 0.4, -0.15), scale: 0.98, leafCount: 8 },
    { base: v3(1.95, 5.65, 0.75), tip: v3(3.05, 6.65, 0.95), bend: v3(0.32, 0.3, 0.1), scale: 0.92, leafCount: 7 },
    { base: v3(-1.9, 5.55, 0.7), tip: v3(-3.05, 6.45, 0.9), bend: v3(-0.32, 0.3, 0.1), scale: 0.92, leafCount: 7 },
    { base: v3(1.4, 6.4, -0.3), tip: v3(2.85, 7.3, -0.5), bend: v3(0.3, 0.35, -0.05), scale: 0.92, leafCount: 7 },
    { base: v3(-0.4, 7.25, -0.35), tip: v3(-0.95, 8.9, -0.55), bend: v3(-0.2, 0.4, -0.1), scale: 0.9, leafCount: 7 },
    { base: v3(0.6, 7.2, -0.45), tip: v3(1.25, 8.75, -0.7), bend: v3(0.2, 0.4, -0.1), scale: 0.9, leafCount: 7 },
    { base: v3(-2.1, 5.9, 0.2), tip: v3(-3.25, 6.9, 0.25), bend: v3(-0.35, 0.35, 0.05), scale: 0.88, leafCount: 7 },
    { base: v3(2.1, 6.0, 0.2), tip: v3(3.2, 7.0, 0.25), bend: v3(0.35, 0.35, 0.05), scale: 0.88, leafCount: 7 },
    { base: v3(-0.6, 6.0, -0.8), tip: v3(-1.8, 7.1, -1.6), bend: v3(-0.25, 0.35, -0.25), scale: 0.92, leafCount: 7 },
    { base: v3(0.7, 6.0, -0.8), tip: v3(1.9, 7.0, -1.55), bend: v3(0.25, 0.35, -0.25), scale: 0.92, leafCount: 7 },
  ]
  for (const s of sprigs) buildSprig(decoCtx, s)

  const baby = [
    { base: v3(-1.15, 5.0, 1.6), dir: v3(-0.35, 0.2, 0.55).normalize(), len: 0.55, spread: 0.33 },
    { base: v3(0.8, 5.05, 1.95), dir: v3(0.2, 0.25, 0.5).normalize(), len: 0.55, spread: 0.33 },
    { base: v3(-1.95, 5.7, 1.1), dir: v3(-0.5, 0.35, 0.4).normalize(), len: 0.55, spread: 0.3 },
    { base: v3(1.55, 5.15, 1.7), dir: v3(0.45, 0.2, 0.45).normalize(), len: 0.5, spread: 0.3 },
    { base: v3(-0.75, 6.5, 0.8), dir: v3(-0.3, 0.5, 0.4).normalize(), len: 0.5, spread: 0.3 },
    { base: v3(0.1, 5.6, 1.9), dir: v3(0.0, 0.35, 0.5).normalize(), len: 0.42, spread: 0.26 },
    { base: v3(-0.2, 4.9, 2.0), dir: v3(-0.1, 0.2, 0.6).normalize(), len: 0.5, spread: 0.3 },
    { base: v3(1.2, 6.0, 1.2), dir: v3(0.35, 0.4, 0.45).normalize(), len: 0.48, spread: 0.28 },
    { base: v3(-1.6, 6.2, 0.6), dir: v3(-0.55, 0.4, 0.35).normalize(), len: 0.48, spread: 0.28 },
    { base: v3(0.45, 6.8, 0.9), dir: v3(0.15, 0.55, 0.45).normalize(), len: 0.45, spread: 0.26 },
    { base: v3(-0.5, 5.8, 1.7), dir: v3(-0.2, 0.3, 0.55).normalize(), len: 0.45, spread: 0.26 },
    { base: v3(-0.4, 5.4, -1.6), dir: v3(-0.15, 0.25, -0.55).normalize(), len: 0.5, spread: 0.3 },
    { base: v3(0.6, 5.3, -1.5), dir: v3(0.2, 0.25, -0.55).normalize(), len: 0.5, spread: 0.3 },
    { base: v3(-1.4, 5.8, -0.9), dir: v3(-0.45, 0.3, -0.45).normalize(), len: 0.45, spread: 0.26 },
  ]
  for (const b of baby) buildBabysBreath(decoCtx, b)

  pushGroup(decoCtx, null)

  // white/blue butterfly: flies in from the left after bouquet is built and lands on front white lily
  const bCtx = { rnd, picker, out: [] }
  const land = v3(0.18, 7.35, 1.85)
  buildButterfly(bCtx, { center: land, size: 0.72, yaw: 0.18, pitch: -0.35, roll: 0.08 })
  pushGroup(bCtx, null, { butterfly: { land, from: v3(-9.5, 9.5, 3.5) } })

  return { groups, count: total, languages: langs.size, headBase: v3(0, 5.8, 0) }
}
