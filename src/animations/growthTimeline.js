import gsap from 'gsap'

/**
 * One master timeline (~30 s) drives the bouquet AND the camera, so they stay in step.
 *
 *  0-5    wrapping paper and stems begin to appear
 *  5-10   stems rise, leaves form, buds grow
 *  10-16  outer petals unfold across the bouquet
 *  16-23  inner petals and centres bloom
 *  23-27  full bouquet settles
 *  27-30  cinematic reveal with the mirror reflection, then free orbit
 */
export const DURATION = 30

export function createGrowthTimeline(u, cam, { onComplete } = {}) {
  const set = {
    uGrow: 0.06, uAssemble: 0, uBudScale: 0.16, uBloom: 0, uLeaf: 0, uLeafOpen: 0, uSway: 0, uDust: 0,
  }
  for (const [k, v] of Object.entries(set)) u[k].value = v
  // Start facing the front of the bouquet (+z) so the bow/wrap read immediately.
  Object.assign(cam, { radius: 9.5, az: 18, el: 10, follow: 1, ty: 2.8 })

  const tl = gsap.timeline({ defaults: { lazy: false }, onComplete })
  tl.to(u.uDust, { value: 1, duration: 4, ease: 'sine.out' }, 0)
    .to(u.uAssemble, { value: 1, duration: 22, ease: 'none' }, 0.4)
    .to(u.uBudScale, { value: 1, duration: 10, ease: 'power1.inOut' }, 0.4)
    .to(u.uGrow, { value: 1, duration: 13.5, ease: 'sine.inOut' }, 1.0)
    .to(u.uLeaf, { value: 1, duration: 8.5, ease: 'sine.inOut' }, 3.5)
    .to(u.uLeafOpen, { value: 1, duration: 7.5, ease: 'sine.inOut' }, 7.5)
    .to(u.uBloom, { value: 1, duration: 13, ease: 'sine.inOut' }, 10)
    .to(u.uSway, { value: 1, duration: 4, ease: 'sine.inOut' }, 22)
    // camera: orbit the whole dome bouquet (y ~0..9, radius ~3.2) and end near the front.
    .to(cam, { radius: 12.0, az: 70, el: 12, duration: 10, ease: 'sine.inOut' }, 0)
    .to(cam, { radius: 15.0, az: 130, el: 20, duration: 6, ease: 'sine.inOut' }, 10)
    .to(cam, { radius: 17.5, az: 220, el: 32, follow: 0.5, ty: 4.8, duration: 7, ease: 'sine.inOut' }, 16)
    .to(cam, { radius: 23, az: 300, el: 9, follow: 0, ty: 4.0, duration: 4, ease: 'sine.inOut' }, 23)
    .to(cam, { radius: 17.5, az: 365, el: 7, ty: 4.2, duration: 3, ease: 'sine.inOut' }, 27)
  return tl
}
